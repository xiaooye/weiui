import documents from "../../../../generated/agent-readiness.json";
import { discoveryResponse } from "../../../../lib/agent-readiness";

export const dynamic = "force-dynamic";

/** The MCP Server Card where Cloudflare's agent-readiness check looks; the same card as `/mcp/server-card`. */
const handle = (request: Request) => discoveryResponse(request, documents.serverCard);
export const GET = handle;
export const HEAD = handle;
export const OPTIONS = handle;
