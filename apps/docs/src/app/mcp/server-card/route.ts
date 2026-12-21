import documents from "../../../generated/agent-readiness.json";
import { discoveryResponse } from "../../../lib/agent-readiness";

export const dynamic = "force-dynamic";

/** The MCP Server Card at `<streamable-http-url>/server-card`, the location SEP-2127 reserves. */
const handle = (request: Request) => discoveryResponse(request, documents.serverCard);
export const GET = handle;
export const HEAD = handle;
export const OPTIONS = handle;
