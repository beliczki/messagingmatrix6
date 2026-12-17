// Request-body size limit (tasks/todo.md, "2026-11-23 — Terv: kérés-törzs
// méretkorlát"). The limits below are the contract Robi approved on
// 2026-11-23, written out here on purpose rather than imported from the code:
// the test must not agree with the implementation by construction.
//
// Every route here reads its whole body into memory before checking anything
// today, so a body of any size (up to nginx's 200M) is buffered and parsed.
// The contract: a body over the limit gets 413, the handler does not run (no
// write), and the server stops reading at most one chunk past the limit.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { auditLog, clients, messages, shareComments, shareGalleries, users } from "@/db/schema";
import { hashPassword, signSession } from "@/lib/auth";
import { archiveAudience, createAudience, getAudience } from "@/lib/entities/audiences";
import { createTestDb, withActiveClientKey, type TestDb } from "../../helpers/test-db";

const MiB = 1024 * 1024;
const JSON_LIMIT = 1 * MiB;
const UPLOAD_LIMIT = 60 * MiB;
const TEMPLATE_LIMIT = 5 * MiB;
const CHUNK = 64 * 1024;

const { POST: renderPublic } = await import("@/app/api/render/public/route");
const { POST: login } = await import("@/app/api/auth/login/route");
const { POST: postComment } = await import("@/app/share/[id]/comments/route");
const { POST: postDraft } = await import("@/app/api/drafts/route");
const { POST: restoreAudienceRoute } = await import("@/app/api/audiences/[id]/restore/route");
const { POST: upload } = await import("@/app/api/files/upload/route");
const { PUT: putTemplateFile } = await import("@/app/api/templates/[name]/[file]/route");

/** A JSON object of exactly `bytes` UTF-8 bytes: `fields` plus a space-filled `pad`. */
function jsonOfSize(bytes: number, fields: Record<string, unknown> = {}): Uint8Array {
  const base = JSON.stringify({ ...fields, pad: "" });
  const padLen = bytes - Buffer.byteLength(base);
  if (padLen < 0) throw new Error("fields alone exceed the requested size");
  return new TextEncoder().encode(JSON.stringify({ ...fields, pad: " ".repeat(padLen) }));
}

/**
 * A body stream that serves `bytes` in CHUNK-sized pieces and counts what was
 * pulled. highWaterMark 0: nothing is pulled until someone actually reads, so
 * `pulled()` measures the server's reads, not the stream's own prefetch.
 */
function countingStream(bytes: Uint8Array) {
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>(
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
  return { stream, pulled: () => offset };
}

type Send = { contentLength: boolean; headers?: Record<string, string>; method?: string };

/** A real NextRequest whose body is a counting stream, with or without Content-Length. */
function bodyRequest(url: string, bytes: Uint8Array, send: Send) {
  const { stream, pulled } = countingStream(bytes);
  const headers = new Headers({ "content-type": "application/json", ...send.headers });
  if (send.contentLength) headers.set("content-length", String(bytes.length));
  const req = new NextRequest(url, {
    method: send.method ?? "POST",
    headers,
    body: stream,
    duplex: "half",
  } as ConstructorParameters<typeof NextRequest>[1]);
  return { req, pulled };
}

const params = <T,>(p: T) => ({ params: Promise.resolve(p) });

let h: TestDb;
let erste: { id: number };
let adminToken: string;

beforeEach(async () => {
  h = await createTestDb();
  process.env.JWT_SECRET = "test-secret-test-secret-test-secret";
  withActiveClientKey("erste");
  [erste] = await db.insert(clients).values({ key: "erste", name: "Erste" }).returning();
  const [admin] = await db
    .insert(users)
    .values({
      id: "u-admin",
      clientId: erste.id,
      email: "admin@erste.test",
      password: await hashPassword("password123"),
      role: "admin",
    })
    .returning();
  adminToken = await signSession(admin);
});

afterEach(async () => {
  await h.cleanup();
});

describe.each([
  { label: "with Content-Length", contentLength: true },
  { label: "without Content-Length", contentLength: false },
])("public routes, $label", ({ contentLength }) => {
  it("render/public answers 413 and stops reading one chunk past the limit", async () => {
    const { req, pulled } = bodyRequest(
      "http://localhost/api/render/public",
      jsonOfSize(JSON_LIMIT + 1 * MiB, { shareId: "nope", messageId: 1, size: "300x250" }),
      { contentLength },
    );
    const res = await renderPublic(req);
    expect(res.status).toBe(413);
    // A declared Content-Length over the limit is refused before the first read.
    if (contentLength) expect(pulled()).toBe(0);
    else expect(pulled()).toBeLessThanOrEqual(JSON_LIMIT + CHUNK);
  });

  it("auth/login answers 413 over the limit", async () => {
    const { req, pulled } = bodyRequest(
      "http://localhost/api/auth/login",
      // A wrong password: today the route answers 401 after reading the whole body.
      jsonOfSize(JSON_LIMIT + 1, { email: "admin@erste.test", password: "wrong-password" }),
      { contentLength },
    );
    const res = await login(req);
    expect(res.status).toBe(413);
    if (contentLength) expect(pulled()).toBe(0);
    else expect(pulled()).toBeLessThanOrEqual(JSON_LIMIT + CHUNK);
  });

  it("share comments answer 413 and write no comment", async () => {
    await db.insert(shareGalleries).values({ id: "s1", clientId: erste.id, metadata: "{}" });
    const { req } = bodyRequest(
      "http://localhost/share/s1/comments",
      jsonOfSize(JSON_LIMIT + 1, { itemKey: "mc:1", authorName: "Anon", body: "hi" }),
      { contentLength },
    );
    const res = await postComment(req, params({ id: "s1" }));
    expect(res.status).toBe(413);
    expect(await db.select().from(shareComments)).toHaveLength(0);
  });
});

describe.each([
  { label: "with Content-Length", contentLength: true },
  { label: "without Content-Length", contentLength: false },
])("session routes, $label", ({ contentLength }) => {
  const auth = () => ({ authorization: `Bearer ${adminToken}` });

  it("POST /api/drafts answers 413 and creates no draft and no audit row", async () => {
    const { req, pulled } = bodyRequest(
      "http://localhost/api/drafts",
      jsonOfSize(JSON_LIMIT + 1, { name: "too big" }),
      { contentLength, headers: auth() },
    );
    const res = await postDraft(req, params({}));
    expect(res.status).toBe(413);
    expect(pulled()).toBeLessThanOrEqual(JSON_LIMIT + CHUNK);
    expect(await db.select().from(messages)).toHaveLength(0);
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });

  it("audience restore with a valid If-Match answers 413 and leaves the audience archived", async () => {
    const a = await createAudience(erste.id, { name: "A" });
    const archived = await archiveAudience(erste.id, a.id, a.version);
    expect(archived.ok).toBe(true);
    const current = await getAudience(erste.id, a.id);
    const { req } = bodyRequest(
      `http://localhost/api/audiences/${a.id}/restore`,
      jsonOfSize(JSON_LIMIT + 1),
      { contentLength, headers: { ...auth(), "if-match": String(current!.version) } },
    );
    const res = await restoreAudienceRoute(req, params({ id: String(a.id) }));
    expect(res.status).toBe(413);
    expect((await getAudience(erste.id, a.id))?.archivedAt).not.toBeNull();
  });

  it("an unauthenticated request is refused without its body being read", async () => {
    // The reviewed order (plan v3): the declared length, a header, comes before
    // auth (readSession), and auth before the bounded read. So a declared
    // length over the limit gets 413 before auth runs; without one, auth
    // answers 401. Neither reads a byte of the body.
    const { req, pulled } = bodyRequest(
      "http://localhost/api/drafts",
      jsonOfSize(JSON_LIMIT + 1),
      { contentLength },
    );
    const res = await postDraft(req, params({}));
    expect(res.status).toBe(contentLength ? 413 : 401);
    expect(pulled()).toBe(0);
  });

  it("a body at exactly the limit still reaches the handler", async () => {
    const { req } = bodyRequest(
      "http://localhost/api/drafts?keep=1",
      jsonOfSize(JSON_LIMIT, { name: "fits" }),
      { contentLength, headers: auth() },
    );
    const res = await postDraft(req, params({}));
    expect(res.status).toBe(201);
    // The handler saw the parsed body, not an unreadable one: the route turns an
    // unreadable body into {} and would still create a draft, without the name.
    const rows = await db.select().from(messages);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.name).toBe("fits");
  });

  it("the limit counts bytes, not characters", async () => {
    // "é" is two UTF-8 bytes: this body is under the limit in characters, over it in bytes.
    const chars = Math.floor(JSON_LIMIT / 2) + 16;
    const bytes = new TextEncoder().encode(JSON.stringify({ name: "é".repeat(chars) }));
    expect(bytes.length).toBeGreaterThan(JSON_LIMIT);
    const { req } = bodyRequest("http://localhost/api/drafts", bytes, {
      contentLength,
      headers: auth(),
    });
    const res = await postDraft(req, params({}));
    expect(res.status).toBe(413);
    expect(await db.select().from(messages)).toHaveLength(0);
  });
});

describe("routes with their own limit", () => {
  it("files/upload answers 413 over the upload limit and stops reading one chunk past it", async () => {
    const { req, pulled } = bodyRequest(
      "http://localhost/api/files/upload",
      new Uint8Array(UPLOAD_LIMIT + 1 * MiB).fill(0x20),
      {
        contentLength: false,
        headers: {
          authorization: `Bearer ${adminToken}`,
          "content-type": "multipart/form-data; boundary=----mm6test",
        },
      },
    );
    const res = await upload(req, params({}));
    expect(res.status).toBe(413);
    expect(pulled()).toBeLessThanOrEqual(UPLOAD_LIMIT + CHUNK);
  });

  it("a template write (admin) answers 413 over the template limit", async () => {
    const { req, pulled } = bodyRequest(
      "http://localhost/api/templates/no-such-template/300x250.css",
      new Uint8Array(TEMPLATE_LIMIT + 1).fill(0x20),
      {
        contentLength: true,
        method: "PUT",
        headers: { authorization: `Bearer ${adminToken}`, "content-type": "text/css" },
      },
    );
    const res = await putTemplateFile(req, params({ name: "no-such-template", file: "300x250.css" }));
    expect(res.status).toBe(413);
    expect(pulled()).toBeLessThanOrEqual(TEMPLATE_LIMIT + CHUNK);
  });
});
