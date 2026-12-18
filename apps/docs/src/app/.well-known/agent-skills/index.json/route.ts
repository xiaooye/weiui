import documents from "../../../../generated/agent-readiness.json";
import { discoveryResponse } from "../../../../lib/agent-readiness";

export const dynamic = "force-dynamic";

/** The Agent Skills discovery index (v0.2.0): WeiUI's skill for each runtime. */
const handle = (request: Request) => discoveryResponse(request, documents.skillsIndex);
export const GET = handle;
export const HEAD = handle;
export const OPTIONS = handle;
