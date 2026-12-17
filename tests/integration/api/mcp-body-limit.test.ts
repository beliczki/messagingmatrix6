// /mcp under the request-body limit (tasks/todo.md, "2026-11-23 — Terv:
// kérés-törzs méretkorlát", S2). The route hands the body to the SDK
// transport, which reads it itself after the bearer check, counting bytes.
// The limit is pinned in the route; the value here is written out on purpose
// (4 MiB, the SDK's own default, under nginx's 5m for /mcp), not imported.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/db";
import { auditLog, clients, mcpTokens, topics, users } from "@/db/schema";
import { _resetMcpRateLimitForTests } from "@/lib/mcp";
import { createTestDb, withActiveClientKey, type TestDb } from "../../helpers/test-db";

const MiB = 1024 * 1024;
const MCP_LIMIT = 4 * MiB;
const CHUNK = 64 * 1024;
const TOKEN = "mcp_full_body_limit";

const { POST: mcpPost } = await import("@/app/mcp/route");

let h: TestDb;

beforeEach(async () => {
  h = await createTestDb();
  _resetMcpRateLimitForTests();
  withActiveClientKey("erste");
  const [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  const [owner] = await db
    .insert(users)
    .values({ id: "u-owner", clientId: erste.id, email: "owner@erste.test", password: "x", role: "admin" })
    .returning();
  await db.insert(mcpTokens).values({ clientId: erste.id, userId: owner.id, token: TOKEN, scope: "full" });
});

afterEach(async () => {
  await h.cleanup();
});

/**
 * A tools/call topic_create message of exactly `bytes` bytes. The padding is a
 * `fields` key topic_create does not write (the JSON-RPC envelope itself
 * refuses unknown keys).
 */
function topicCreateOfSize(bytes: number): Uint8Array {
  const msg = (pad: string) =>
    JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "topic_create", arguments: { name: "Body limit", fields: { pad } } },
    });
  const padLen = bytes - Buffer.byteLength(msg(""));
  return new TextEncoder().encode(msg(" ".repeat(padLen)));
}

function mcpRequest(bytes: Uint8Array, contentLength: boolean) {
  let offset = 0;
  const body = new ReadableStream<Uint8Array>(
    {
      pull(ctl) {
        if (offset >= bytes.length) return ctl.close();
        const end = Math.min(offset + CHUNK, bytes.length);
        ctl.enqueue(bytes.subarray(offset, end));
        offset = end;
      },
    },
    { highWaterMark: 0 },
  );
  const headers = new Headers({
    authorization: `Bearer ${TOKEN}`,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  });
  if (contentLength) headers.set("content-length", String(bytes.length));
  const req = new Request("http://localhost/mcp", {
    method: "POST",
    headers,
    body,
    duplex: "half",
  } as RequestInit);
  return { req, pulled: () => offset };
}

describe("/mcp body limit", () => {
  it("a tools/call under the limit runs and answers JSON", async () => {
    const { req } = mcpRequest(topicCreateOfSize(2 * 1024), true);
    const res = await mcpPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const json = await res.json();
    expect(json.result.isError).toBeFalsy();
    expect(await db.select().from(topics)).toHaveLength(1);
  });

  it.each([
    { label: "with Content-Length", contentLength: true },
    { label: "without Content-Length", contentLength: false },
  ])("over the limit: 413, nothing written, at most one chunk read past it ($label)", async ({ contentLength }) => {
    const { req, pulled } = mcpRequest(topicCreateOfSize(MCP_LIMIT + 1), contentLength);
    const res = await mcpPost(req);
    expect(res.status).toBe(413);
    expect(pulled()).toBeLessThanOrEqual(MCP_LIMIT + CHUNK);
    expect(await db.select().from(topics)).toHaveLength(0);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("a body at exactly the limit is read and parsed", async () => {
    const { req } = mcpRequest(topicCreateOfSize(MCP_LIMIT), false);
    const res = await mcpPost(req);
    expect(res.status).toBe(200);
    expect(await db.select().from(topics)).toHaveLength(1);
  });
});
