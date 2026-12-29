import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import type { JwtClaims } from "@/lib/auth";
import {
  BODY_LIMITS,
  declaredTooLarge,
  runWithBodyLimit,
  type BodyLimitName,
} from "@/lib/body-limit";

// Wraps an API route handler with auth + active-client assertions.
// Spec §17.6 — every API route asserts JWT.client_id === active_client_id.
// readSession() already enforces that match, so this is mainly for ergonomics.
export type ScopedHandler<T> = (
  ctx: {
    req: NextRequest;
    claims: JwtClaims;
    params: T;
  },
) => Promise<NextResponse> | NextResponse;

// The request body is bounded before the handler runs (src/lib/body-limit.ts):
// 1 MiB by default; `{ body: "upload" }` or `{ body: "template" }` for the
// routes with a larger limit. Over the limit: 413, and the handler never runs.
export type WrapperOptions = { body?: BodyLimitName };

export function withSession<T = Record<string, never>>(
  handler: ScopedHandler<T>,
  opts: WrapperOptions = {},
): (req: NextRequest, ctx: { params: Promise<T> }) => Promise<NextResponse> {
  const limit = BODY_LIMITS[opts.body ?? "json"];
  return async (req, ctx) => {
    const declared = declaredTooLarge(req, limit.maxBytes);
    if (declared) return declared;
    const claims = await readSession(req);
    if (!claims) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    const params = await ctx.params;
    return runWithBodyLimit(req, limit, (r) => handler({ req: r, claims, params }));
  };
}

export function withAdmin<T = Record<string, never>>(
  handler: ScopedHandler<T>,
  opts: WrapperOptions = {},
): (req: NextRequest, ctx: { params: Promise<T> }) => Promise<NextResponse> {
  const limit = BODY_LIMITS[opts.body ?? "json"];
  return async (req, ctx) => {
    const declared = declaredTooLarge(req, limit.maxBytes);
    if (declared) return declared;
    const claims = await readSession(req);
    if (!claims) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    if (claims.role !== "admin") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    const params = await ctx.params;
    return runWithBodyLimit(req, limit, (r) => handler({ req: r, claims, params }));
  };
}

// Demo users can read but not write. Spec §2.
export function denyDemo(claims: JwtClaims): NextResponse | null {
  if (claims.role === "demo") {
    return NextResponse.json(
      { error: "forbidden", reason: "demo users are read-only" },
      { status: 403 },
    );
  }
  return null;
}
