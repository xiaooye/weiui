import type { DocsFiles } from "../../../../../packages/mcp/src/docs-build";
import { handleMcpRequest } from "../../../../../packages/mcp/src/http";
import { registryLoaders } from "../../../../../packages/mcp/src/registry-sources";
import type { CreateServerOptions } from "../../../../../packages/mcp/src/server";
import type { TokenTable } from "../../../../../packages/mcp/src/tokens";
import { AGENT_PATHS } from "../../lib/agent-readiness";
import { readPublicJson } from "../../lib/public-asset";

export const dynamic = "force-dynamic";

/**
 * The remote MCP endpoint: the server of `packages/mcp` (published as the `weiui-mcp` command)
 * over stateless Streamable HTTP, with the same tools and resources. Its data are the site's own
 * build products, read through `readPublicAsset` because a Worker has no file system: the registry
 * under `/registry/`, the flat token table, the offline docs bundle.
 */
const sources: CreateServerOptions = {
  ...registryLoaders(<T>(file: string) => readPublicJson<T>(`/registry/${file}`)),
  loadTokens: () => readPublicJson<TokenTable>("/tokens.json"),
  loadDocs: async () =>
    new Map(
      Object.entries(await readPublicJson<Record<string, string>>(AGENT_PATHS.offlineDocs)),
    ) as DocsFiles,
};

const handle = (request: Request) => handleMcpRequest(request, sources);

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
export const OPTIONS = handle;
