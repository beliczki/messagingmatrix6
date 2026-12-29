// Array limits in the input schemas (tasks/todo.md, "2026-11-23 — Terv:
// kérés-törzs méretkorlát", S3). The limits are Robi's decision of 2026-11-23,
// written out here rather than imported: sizes 50, variants 26, every batch
// 500, mc_labels stays 20.
//
// Over a limit the array is refused before its elements are validated: the
// elements below are of the wrong type, so a per-element validation would show
// up as "expected string" issues. MCP goes through a real SDK client, because
// calling the handlers directly would skip the SDK's own input validation.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { db } from "@/db";
import { auditLog, clients, messages, topics, users } from "@/db/schema";
import { signSession } from "@/lib/auth";
import { buildMcpServer, _resetMcpRateLimitForTests } from "@/lib/mcp";
import { createTestDb, withActiveClientKey, type TestDb } from "../../helpers/test-db";

const SIZES = 50;
const VARIANTS = 26;
const BATCH = 500;
const MAX_TOOL_INPUT_ELEMENTS = 50_000;

const { POST: bulkCopy } = await import("@/app/api/messages/bulk-copy/route");
const { POST: bulkMove } = await import("@/app/api/messages/bulk-move/route");
const { POST: bulkDelete } = await import("@/app/api/messages/bulk-delete/route");

let h: TestDb;
let erste: { id: number };
let token: string;

beforeEach(async () => {
  h = await createTestDb();
  _resetMcpRateLimitForTests();
  process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
  withActiveClientKey("erste");
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  const [u] = await db
    .insert(users)
    .values({ id: "u-editor", clientId: erste.id, email: "e@erste.test", password: "x", role: "editor" })
    .returning();
  token = await signSession(u);
});

afterEach(async () => {
  await h.cleanup();
});

async function connect() {
  const server = buildMcpServer({ clientId: erste.id, userId: "u-editor", scope: "full", origin: "https://erste.test" });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await server.connect(serverT);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientT);
  return client;
}

type JsonSchema = {
  type?: string;
  items?: JsonSchema;
  minItems?: number;
  maxItems?: number;
  properties?: Record<string, JsonSchema>;
};

const textOf = (r: Awaited<ReturnType<Client["callTool"]>>) =>
  (r.content as Array<{ type: string; text: string }>).map((c) => c.text).join("\n");

describe("MCP tools/list advertises the array limits", () => {
  const expected: Array<[tool: string, field: string, max: number]> = [
    ["get_mc_preview_files", "sizes", SIZES],
    ["show_mc_previews", "sizes", SIZES],
    ["show_mc_previews", "variants", VARIANTS],
    ["show_draft_previews", "sizes", SIZES],
    ["generate_test_creative", "sizes", SIZES],
    ["draft_update", "sizes", SIZES],
    ["prodlist_upsert", "rows", BATCH],
    ["audience_create_batch", "audiences", BATCH],
    ["topic_create_batch", "topics", BATCH],
    ["mc_create_batch", "messages", BATCH],
    ["mc_update_batch", "updates", BATCH],
    ["mc_copy_batch", "source_mc_labels", BATCH],
    ["mc_copy_batch", "target_audience_keys", BATCH],
    ["mc_move_batch", "moves", BATCH],
    ["preview_generate", "mc_labels", 20],
  ];

  it("every input array has its maxItems and keeps its type and element schema", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    const byName = new Map(tools.map((t) => [t.name, t]));
    for (const [tool, field, max] of expected) {
      const schema = (byName.get(tool)?.inputSchema as JsonSchema | undefined)?.properties?.[field];
      expect(schema, `${tool}.${field}`).toBeDefined();
      expect(schema!.type, `${tool}.${field}`).toBe("array");
      expect(schema!.items, `${tool}.${field}`).toBeDefined();
      expect(schema!.maxItems, `${tool}.${field}`).toBe(max);
    }
    const mcLabels = (byName.get("preview_generate")!.inputSchema as JsonSchema).properties!.mc_labels;
    expect(mcLabels.minItems).toBe(1);
  });

  it("no input array is left without a limit", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    const unbounded: string[] = [];
    const walk = (s: JsonSchema | undefined, path: string) => {
      if (!s) return;
      if (s.type === "array" && s.maxItems === undefined) unbounded.push(path);
      walk(s.items, `${path}[]`);
      for (const [k, v] of Object.entries(s.properties ?? {})) walk(v, `${path}.${k}`);
    };
    for (const t of tools) walk(t.inputSchema as JsonSchema, t.name);
    expect(unbounded).toEqual([]);
  });
});

describe("MCP refuses an over-long array before its elements, and the tool does not run", () => {
  it("mc_copy_batch with 501 source labels", async () => {
    const client = await connect();
    const r = await client.callTool({
      name: "mc_copy_batch",
      arguments: { source_mc_labels: Array(BATCH + 1).fill(7), target_audience_keys: ["A"] },
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("source_mc_labels");
    expect(textOf(r)).not.toContain("expected string");
    expect(await db.select().from(messages)).toHaveLength(0);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("show_mc_previews with 27 variants", async () => {
    const client = await connect();
    const r = await client.callTool({
      name: "show_mc_previews",
      arguments: { mc_number: 1, variants: Array(VARIANTS + 1).fill(0) },
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("variants");
    expect(textOf(r)).not.toContain("expected string");
  });
});

describe("MCP counts a tool call's elements before validating it", () => {
  it(`more than ${MAX_TOOL_INPUT_ELEMENTS} elements: refused, the tool does not run`, async () => {
    const client = await connect();
    const r = await client.callTool({
      name: "topic_create",
      arguments: { name: "T", fields: { pad: Array(MAX_TOOL_INPUT_ELEMENTS).fill(0) } },
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain(`maximum of ${MAX_TOOL_INPUT_ELEMENTS} elements`);
    expect(await db.select().from(topics)).toHaveLength(0);
  });

  it("a large call under the count still runs", async () => {
    const client = await connect();
    const r = await client.callTool({
      name: "topic_create",
      arguments: { name: "T", fields: { pad: Array(40_000).fill(0) } },
    });
    expect(r.isError).toBeFalsy();
    expect(await db.select().from(topics)).toHaveLength(1);
  });
});

describe("REST bulk routes refuse 501 items with one issue", () => {
  const send = (url: string, body: unknown) =>
    new NextRequest(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const ctx = { params: Promise.resolve({}) };
  const wrong = Array(BATCH + 1).fill(7);

  it.each([
    ["bulk-copy", () => bulkCopy(send("http://localhost/api/messages/bulk-copy", { source_mc_labels: wrong, target_audience_keys: ["A"] }), ctx)],
    ["bulk-move", () => bulkMove(send("http://localhost/api/messages/bulk-move", { moves: wrong, target_audience_key: "A" }), ctx)],
    ["bulk-delete", () => bulkDelete(send("http://localhost/api/messages/bulk-delete", { mode: "archive", items: wrong }), ctx)],
  ])("%s", async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(400);
    const json = (await res.json()) as { issues: Array<{ code: string }> };
    expect(json.issues).toHaveLength(1);
    expect(json.issues[0].code).toBe("too_big");
  });
});
