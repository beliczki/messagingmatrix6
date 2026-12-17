import { NextRequest, NextResponse } from "next/server";

// Request-body size limit (tasks/todo.md, "2026-11-23 — Terv: kérés-törzs
// méretkorlát", v3). Before this, every route read its whole body into memory
// before checking anything, and nginx's server-wide limit was the only bound.
// The limits are Robi's decision of 2026-11-23.
//
// Order, everywhere: the declared Content-Length (a header, nothing read) →
// auth (headers only) → the bounded read → the handler. Over the limit the
// answer is 413 and the handler does not run, so it cannot write.

const MiB = 1024 * 1024;

export type BodyLimit = {
  maxBytes: number;
  /**
   * "buffer": the body is read up to the limit before the handler runs, and
   * the handler gets a request holding those bytes.
   * "stream": the handler gets a request whose body is a counted stream; over
   * the limit the stream fails and the answer is 413, whatever the handler
   * made of the failure. Only for handlers that write nothing before their
   * body is fully parsed: the four upload routes, so a 50 MB file is not held
   * in memory twice.
   */
  mode: "buffer" | "stream";
};

export const BODY_LIMITS = {
  json: { maxBytes: 1 * MiB, mode: "buffer" },
  template: { maxBytes: 5 * MiB, mode: "buffer" },
  upload: { maxBytes: 60 * MiB, mode: "stream" },
} as const satisfies Record<string, BodyLimit>;

export type BodyLimitName = keyof typeof BODY_LIMITS;

/**
 * Array limits in the input schemas (S3; Robi 2026-11-23). On zod 4.6.7 a
 * `.max(n)` refuses an over-long array before any element is validated, and
 * MCP's tools/list advertises it as `maxItems`.
 * - sizes: one entry per banner size (the templates have 3–4).
 * - variants: one letter a–z (the mc_create contract).
 * - batch: no batch-size contract exists; the largest batch in audit_log was
 *   154 (bulk_update, 2026-11-23), so 500 leaves about 3× headroom.
 */
export const ARRAY_LIMITS = { sizes: 50, variants: 26, batch: 500 } as const;

/**
 * The MCP transport's own bounded read (SDK `readRequestBody`): it already
 * counts bytes after our bearer check, so `/mcp` pins its limit instead of
 * reading the body a second time.
 */
export const MCP_BODY_LIMIT = 4 * MiB;

/**
 * Most array elements plus object members one tools/call may carry. The SDK
 * counts them before the zod validation runs, so a deep or wide payload under
 * 4 MiB is refused without being walked. A full mc_update_batch row is about
 * 39, so a 500-row batch is about 20 000.
 */
export const MCP_MAX_TOOL_INPUT_ELEMENTS = 50_000;

/**
 * The 413 answer. Every app-side 413 is logged with its route and byte count:
 * the first week after the deploy shows whether a legitimate request hits a
 * limit (the CA's condition in the plan review).
 */
export function payloadTooLarge(req: Request, maxBytes: number, bytes: number): NextResponse {
  console.warn(
    `[body-limit] 413 ${req.method} ${new URL(req.url).pathname} bytes=${bytes} maxBytes=${maxBytes}`,
  );
  return NextResponse.json({ error: "payload_too_large", maxBytes }, { status: 413 });
}

/** 413 when the declared Content-Length is over the limit. Reads nothing. */
export function declaredTooLarge(req: Request, maxBytes: number): NextResponse | null {
  const declared = Number(req.headers.get("content-length"));
  return declared > maxBytes ? payloadTooLarge(req, maxBytes, declared) : null;
}

export type LimitedBody =
  | { ok: true; req: NextRequest }
  | { ok: false; response: NextResponse };

/**
 * Reads the body up to `maxBytes`, counting bytes, and stops at the first chunk
 * past the limit. Under the limit: a new request holding the bytes, with the
 * original method, headers (Content-Length set to the real count), URL and
 * signal. Over it: 413. A client that goes away mid-body ends the read: the
 * signal cancels it, and the answer is 400 with no handler run.
 */
export async function limitBody(req: NextRequest, maxBytes: number): Promise<LimitedBody> {
  const declared = declaredTooLarge(req, maxBytes);
  if (declared) return { ok: false, response: declared };
  if (req.body === null) return { ok: true, req };

  const unreadable = () => ({
    ok: false as const,
    response: NextResponse.json({ error: "body_unreadable" }, { status: 400 }),
  });
  if (req.signal.aborted) return unreadable();

  const reader = req.body.getReader();
  // Passing the signal on does not stop a read: a pending read on a body whose
  // client went away waits for bytes that never come. Cancelling the reader
  // ends it (the read resolves done), and the check below tells the two apart.
  const onAbort = () => void reader.cancel(req.signal.reason);
  req.signal.addEventListener("abort", onAbort, { once: true });
  const chunks: Uint8Array[] = [];
  let received = 0;
  try {
    for (;;) {
      let step: ReadableStreamReadResult<Uint8Array>;
      try {
        step = await reader.read();
      } catch {
        // The body stream failed (the connection broke). There is no body to
        // hand on; the handlers answered such a read with 400 before, too.
        return unreadable();
      }
      if (req.signal.aborted) return unreadable();
      if (step.done) break;
      received += step.value.byteLength;
      if (received > maxBytes) {
        await reader.cancel();
        return { ok: false, response: payloadTooLarge(req, maxBytes, received) };
      }
      chunks.push(step.value);
    }
  } finally {
    req.signal.removeEventListener("abort", onAbort);
  }

  const body = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    body.set(c, offset);
    offset += c.byteLength;
  }
  const headers = new Headers(req.headers);
  headers.set("content-length", String(received));
  headers.delete("transfer-encoding");
  return {
    ok: true,
    req: new NextRequest(req.url, { method: req.method, headers, body, signal: req.signal }),
  };
}

/**
 * A request whose body is the original one passed through a byte counter. The
 * counter pulls one chunk per read and no further; past `maxBytes` it cancels
 * the source and fails the stream, and `overflowed()` turns true.
 */
export function countBody(req: NextRequest, maxBytes: number) {
  const source = req.body!.getReader();
  let received = 0;
  let over = false;
  const counted = new ReadableStream<Uint8Array>(
    {
      async pull(ctl) {
        const step = await source.read();
        if (step.done) return ctl.close();
        received += step.value.byteLength;
        if (received > maxBytes) {
          over = true;
          await source.cancel();
          ctl.error(new RangeError(`request body over ${maxBytes} bytes`));
          return;
        }
        ctl.enqueue(step.value);
      },
      cancel(reason) {
        return source.cancel(reason);
      },
    },
    { highWaterMark: 0 },
  );
  return {
    req: new NextRequest(req.url, {
      method: req.method,
      headers: req.headers,
      body: counted,
      signal: req.signal,
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]),
    overflowed: () => over,
    received: () => received,
  };
}

/**
 * Runs `handler` with the body bounded by `limit`. A request without a body
 * (GET, HEAD, an empty POST) goes straight through. The caller has already
 * checked the declared length and auth.
 */
export async function runWithBodyLimit(
  req: NextRequest,
  limit: BodyLimit,
  handler: (req: NextRequest) => Promise<NextResponse> | NextResponse,
): Promise<NextResponse> {
  if (req.body === null) return handler(req);
  if (limit.mode === "buffer") {
    const limited = await limitBody(req, limit.maxBytes);
    return limited.ok ? handler(limited.req) : limited.response;
  }
  const counted = countBody(req, limit.maxBytes);
  let res: NextResponse;
  try {
    res = await handler(counted.req);
  } catch (err) {
    if (counted.overflowed()) return payloadTooLarge(req, limit.maxBytes, counted.received());
    throw err;
  }
  return counted.overflowed() ? payloadTooLarge(req, limit.maxBytes, counted.received()) : res;
}
