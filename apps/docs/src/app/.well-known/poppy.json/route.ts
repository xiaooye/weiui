import documents from "../../../generated/agent-readiness.json";
import { discoveryResponse } from "../../../lib/agent-readiness";

export const dynamic = "force-dynamic";

/** The Personal Agent Protocol discovery document, as `scripts/build-agent-readiness.ts` built it. */
const handle = (request: Request) => discoveryResponse(request, documents.poppy);
export const GET = handle;
export const HEAD = handle;
export const OPTIONS = handle;
