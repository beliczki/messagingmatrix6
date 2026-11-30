// A creative's Headline (Robi, 2026-11-30, D1): its main line as it reads on the
// picture, in its own column (migration 0020). Written through the creative's
// one write path — the dialog's PATCH and MCP creative_update — with the same
// version lock and tenant scope as every other creative field.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import postgres from "postgres";
import { db } from "@/db";
import { clients, creatives, users } from "@/db/schema";
import { signSession, hashPassword } from "@/lib/auth";
import { buildMcpServer, _resetMcpRateLimitForTests } from "@/lib/mcp";
import { getCreative, updateCreative } from "@/lib/entities/creatives";
import { PATCH as creativePATCH } from "@/app/api/creatives/[id]/route";
import { createTestDb, withActiveClientKey, type TestDb } from "../../helpers/test-db";

const HEADLINE = "Akár 15M Ft kölcsön nagyobb terveidhez is.";

let h: TestDb;
let erste: { id: number };
let telekom: { id: number };

beforeEach(async () => {
  _resetMcpRateLimitForTests();
  h = await createTestDb();
  process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
  withActiveClientKey("erste");
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  [telekom] = await db.insert(clients).values({ key: "telekom", name: "Telekom" }).returning();
  await db.insert(users).values({
    id: "u-admin",
    clientId: erste.id,
    email: "admin@erste.test",
    password: await hashPassword("password123"),
    role: "admin",
  });
});

afterEach(async () => {
  await h.cleanup();
});

async function seed(clientId: number, fileName: string) {
  const [row] = await db.insert(creatives).values({ clientId, brand: "ERSTE", fileName }).returning();
  return row!;
}

function patchReq(token: string, id: number, body: unknown): NextRequest {
  return {
    url: `http://localhost/api/creatives/${id}`,
    headers: new Headers({ authorization: `Bearer ${token}`, "content-type": "application/json" }),
    cookies: { get: () => undefined },
    json: async () => body,
  } as unknown as NextRequest;
}

async function patch(id: number, body: unknown) {
  const [u] = await db.select().from(users).where(eq(users.id, "u-admin"));
  const res = await creativePATCH(patchReq(await signSession(u!), id, body), {
    params: Promise.resolve({ id: String(id) }),
  });
  return { status: res.status, body: JSON.parse(await res.text()) };
}

type Handler = (args: Record<string, unknown>) => Promise<{ content: { text: string }[]; isError?: boolean }>;

async function mcp(clientId: number, tool: string, args: Record<string, unknown>) {
  const server = buildMcpServer({ clientId, userId: "test-user", scope: "full" });
  const registry = (server as unknown as { _registeredTools: Record<string, { handler: Handler }> })._registeredTools;
  const res = await registry[tool]!.handler(args);
  const text = res.content[0]!.text;
  return { isError: !!res.isError, text, json: res.isError ? null : JSON.parse(text) };
}

describe("migration 0020 (creatives.headline)", () => {
  it("adds an empty Headline to the creatives already there, which then takes a value", async () => {
    const sql = postgres(h.url, { max: 1, onnotice: () => {} });
    try {
      // The table as it was before 0020, with a creative in it.
      await sql.unsafe('ALTER TABLE "creatives" DROP COLUMN "headline"');
      await sql.unsafe(
        `INSERT INTO "creatives" ("client_id", "file_name") VALUES (${erste.id}, 'ERSTE_SZK_MC332_c_15M_n4_1080x1080.png')`,
      );
      const dir = path.resolve(process.cwd(), "db", "migrations");
      const file = readdirSync(dir).find((f) => f.startsWith("0020_"))!;
      for (const stmt of readFileSync(path.join(dir, file), "utf8").split(/-->\s*statement-breakpoint/)) {
        if (stmt.trim() !== "") await sql.unsafe(stmt);
      }
    } finally {
      await sql.end();
    }

    const [row] = await db.select().from(creatives);
    expect(row!.headline).toBeNull();
    expect(row!.version).toBe(1);
    const r = await updateCreative(erste.id, row!.id, 1, { headline: HEADLINE });
    expect(r.ok && r.row.headline).toBe(HEADLINE);
  });
});

describe("Headline through the creative's write path", () => {
  it("PATCH keeps the Headline and raises the version", async () => {
    const c = await seed(erste.id, "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png");
    const res = await patch(c.id, { version: c.version, headline: HEADLINE });
    expect(res.status).toBe(200);
    expect(res.body.creative).toMatchObject({ headline: HEADLINE, version: c.version + 1 });
    expect((await getCreative(erste.id, c.id))!.headline).toBe(HEADLINE);
  });

  it("PATCH on a stale version is refused and writes nothing", async () => {
    const c = await seed(erste.id, "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png");
    await patch(c.id, { version: c.version, comment: "first" });
    const res = await patch(c.id, { version: c.version, headline: HEADLINE });
    expect(res.status).toBe(409);
    expect((await getCreative(erste.id, c.id))!.headline).toBeNull();
  });

  it("MCP creative_update writes it, and list_creatives gives it back", async () => {
    const c = await seed(erste.id, "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png");
    const updated = await mcp(erste.id, "creative_update", {
      id: c.id,
      version: c.version,
      fields: { headline: HEADLINE },
    });
    expect(updated.isError).toBe(false);
    expect(updated.json).toMatchObject({ headline: HEADLINE, version: c.version + 1 });
    const listed = await mcp(erste.id, "list_creatives", {});
    expect(listed.json.map((r: { headline: string | null }) => r.headline)).toEqual([HEADLINE]);
  });

  it("another client neither sees nor writes an Erste creative's Headline", async () => {
    const c = await seed(erste.id, "ERSTE_SZK_MC332_c_15M_n4_1080x1080.png");
    await updateCreative(erste.id, c.id, c.version, { headline: HEADLINE });

    const listed = await mcp(telekom.id, "list_creatives", {});
    expect(listed.json).toEqual([]);
    const written = await mcp(telekom.id, "creative_update", {
      id: c.id,
      version: c.version + 1,
      fields: { headline: "hijack" },
    });
    expect(written.isError).toBe(true);
    expect(await updateCreative(telekom.id, c.id, c.version + 1, { headline: "hijack" })).toEqual({
      ok: false,
      current: null,
    });
    expect((await getCreative(erste.id, c.id))!.headline).toBe(HEADLINE);
  });
});
