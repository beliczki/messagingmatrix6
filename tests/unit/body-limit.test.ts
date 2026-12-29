// The body-limit gate's mechanics (src/lib/body-limit.ts; tasks/todo.md,
// "2026-11-23 — Terv: kérés-törzs méretkorlát", S2). The route-level contract
// (413, no write, at most one chunk read past the limit) is in
// tests/integration/api/request-body-limit.test.ts; this file covers what the
// plan's v3 review asked of the wrapper itself: the request the handler gets
// keeps everything but the body, a client that goes away ends the read, and
// the counted stream answers 413 whatever the handler does with the failure.
import { describe, it, expect, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { limitBody, runWithBodyLimit } from "@/lib/body-limit";

const KiB = 1024;

function streamOf(bytes: Uint8Array, chunk = 256) {
  let offset = 0;
  return new ReadableStream<Uint8Array>(
    {
      pull(ctl) {
        if (offset >= bytes.length) return ctl.close();
        const end = Math.min(offset + chunk, bytes.length);
        ctl.enqueue(bytes.subarray(offset, end));
        offset = end;
      },
    },
    { highWaterMark: 0 },
  );
}

function post(url: string, body: ReadableStream<Uint8Array>, headers: Record<string, string> = {}, signal?: AbortSignal) {
  return new NextRequest(url, {
    method: "POST",
    headers,
    body,
    signal,
    duplex: "half",
  } as ConstructorParameters<typeof NextRequest>[1]);
}

const bytesOf = (n: number) => new Uint8Array(n).fill(0x61);

describe("limitBody (buffer)", () => {
  it("hands on method, headers, cookies, query, the bytes and the signal", async () => {
    const ac = new AbortController();
    const text = JSON.stringify({ name: "árvíztűrő tükörfúrógép" });
    const req = post(
      "http://localhost/api/x?keep=1&page=2",
      streamOf(new TextEncoder().encode(text), 7),
      {
        "content-type": "application/json",
        cookie: "auth_token=t1; other=v",
        "if-match": "7",
      },
      ac.signal,
    );
    const r = await limitBody(req, 1 * KiB);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.req.method).toBe("POST");
    expect(r.req.headers.get("if-match")).toBe("7");
    expect(r.req.headers.get("content-type")).toBe("application/json");
    expect(r.req.headers.get("content-length")).toBe(String(Buffer.byteLength(text)));
    expect(r.req.cookies.get("auth_token")?.value).toBe("t1");
    expect(r.req.nextUrl.searchParams.get("keep")).toBe("1");
    expect(r.req.nextUrl.searchParams.get("page")).toBe("2");
    expect(await r.req.text()).toBe(text);
    expect(r.req.signal.aborted).toBe(false);
    ac.abort();
    expect(r.req.signal.aborted).toBe(true);
  });

  it("ends a pending read when the client goes away, and answers 400", async () => {
    const ac = new AbortController();
    let pulls = 0;
    // One chunk, then a body that never sends another byte.
    const body = new ReadableStream<Uint8Array>(
      {
        pull(ctl) {
          pulls += 1;
          if (pulls === 1) ctl.enqueue(bytesOf(100));
          else return new Promise<void>(() => {});
        },
      },
      { highWaterMark: 0 },
    );
    const pending = limitBody(post("http://localhost/api/x", body, {}, ac.signal), 1 * KiB);
    await new Promise((r) => setTimeout(r, 20));
    ac.abort();
    const r = await pending;
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.response.status).toBe(400);
    expect(pulls).toBe(2);
  });

  it("over the limit the handler never runs", async () => {
    const handler = vi.fn(() => NextResponse.json({ ok: true }));
    const res = await runWithBodyLimit(
      post("http://localhost/api/x", streamOf(bytesOf(2 * KiB))),
      { maxBytes: 1 * KiB, mode: "buffer" },
      handler,
    );
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "payload_too_large", maxBytes: 1 * KiB });
    expect(handler).not.toHaveBeenCalled();
  });

  it("a request without a body reaches the handler as it is", async () => {
    const req = new NextRequest("http://localhost/api/x?a=1");
    const handler = vi.fn((r: NextRequest) => NextResponse.json({ same: r === req }));
    const res = await runWithBodyLimit(req, { maxBytes: 1 * KiB, mode: "buffer" }, handler);
    expect(await res.json()).toEqual({ same: true });
  });
});

describe("runWithBodyLimit (stream, the upload routes)", () => {
  const limit = { maxBytes: 1 * KiB, mode: "stream" as const };

  it("a multipart body under the limit parses intact", async () => {
    const fd = new FormData();
    fd.append("category", "asset");
    fd.append("file", new File([bytesOf(300)], "kép.png", { type: "image/png" }));
    const src = new Request("http://localhost/api/files/upload", { method: "POST", body: fd });
    const req = post(
      "http://localhost/api/files/upload",
      src.body!,
      { "content-type": src.headers.get("content-type")! },
    );
    const res = await runWithBodyLimit(req, limit, async (r) => {
      const form = await r.formData();
      const file = form.get("file") as File;
      return NextResponse.json({ category: form.get("category"), name: file.name, size: file.size });
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ category: "asset", name: "kép.png", size: 300 });
  });

  it("answers 413 when the handler swallows the failure and answers otherwise", async () => {
    // adform-snapshots, import/xlsx and monitoring/import read the form with
    // `.catch(() => null)` and answer 400.
    const res = await runWithBodyLimit(
      post("http://localhost/api/adform-snapshots", streamOf(bytesOf(3 * KiB))),
      limit,
      async (r) => {
        const form = await r.formData().catch(() => null);
        return form ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "x" }, { status: 400 });
      },
    );
    expect(res.status).toBe(413);
  });

  it("answers 413 when the handler lets the failure throw", async () => {
    // files/upload calls `req.formData()` without a catch.
    const res = await runWithBodyLimit(
      post("http://localhost/api/files/upload", streamOf(bytesOf(3 * KiB))),
      limit,
      async (r) => {
        await r.arrayBuffer();
        return NextResponse.json({ ok: true });
      },
    );
    expect(res.status).toBe(413);
  });

  it("does not turn other failures into 413", async () => {
    await expect(
      runWithBodyLimit(post("http://localhost/api/x", streamOf(bytesOf(100))), limit, async (r) => {
        await r.arrayBuffer();
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
  });
});
