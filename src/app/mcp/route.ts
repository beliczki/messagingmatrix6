import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { resolveBearerClient, buildMcpServer } from "@/lib/mcp";
import { MCP_BODY_LIMIT } from "@/lib/body-limit";

export const dynamic = "force-dynamic";

async function handle(req: Request): Promise<Response> {
  const ctx = await resolveBearerClient(req);
  if (!ctx) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
    enableJsonResponse: true,
    // The transport reads the body itself after the bearer check above,
    // counting bytes: a declared or actual length over the limit gets 413
    // before any parsing. Pinned here so the limit is ours, not an SDK default;
    // reading the body in front of it would only hold it in memory twice.
    maxRequestBodySize: MCP_BODY_LIMIT,
  });
  const server = buildMcpServer(ctx);
  await server.connect(transport);

  const res = await transport.handleRequest(req);
  if (res.status === 413) {
    // Same watch as every app-side 413 (src/lib/body-limit.ts).
    console.warn(
      `[body-limit] 413 ${req.method} /mcp bytes=${req.headers.get("content-length") ?? "unknown"} maxBytes=${MCP_BODY_LIMIT}`,
    );
  }
  return res;
}

export async function POST(req: Request): Promise<Response> {
  return handle(req);
}

export async function GET(req: Request): Promise<Response> {
  return handle(req);
}

export async function DELETE(req: Request): Promise<Response> {
  return handle(req);
}
