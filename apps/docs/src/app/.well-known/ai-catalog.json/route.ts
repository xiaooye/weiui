import documents from "../../../generated/agent-readiness.json";
import { discoveryResponse } from "../../../lib/agent-readiness";

export const dynamic = "force-dynamic";

/** The AI Catalog: the site's MCP server card and agent skills, for domain-level discovery. */
const handle = (request: Request) => discoveryResponse(request, documents.aiCatalog);
export const GET = handle;
export const HEAD = handle;
export const OPTIONS = handle;
