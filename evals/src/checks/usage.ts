import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type {
  RegistryComponentSchema,
  RegistryIndex,
} from "../../../packages/mcp/src/registry-types";
import { checkUsage } from "../../../packages/mcp/src/tools/check-usage";
import type { SourceFile } from "../files.js";
import { REGISTRY_DIR } from "../paths.js";

/**
 * The `check_usage` rules of the MCP server, run on the solution's TSX. The registry records add
 * the props React declares; without them (no docs build) the rules use what Core knows. Never
 * reaches the network.
 */
const read = <T>(path: string): T | undefined =>
  existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined;

export async function usageFindings(files: readonly SourceFile[]): Promise<string[]> {
  const index = read<RegistryIndex>(join(REGISTRY_DIR, "index.json"));
  const deps = {
    ...(index ? { loadIndex: async () => index } : {}),
    loadComponent: async (name: string): Promise<RegistryComponentSchema> => {
      const record = read<RegistryComponentSchema>(join(REGISTRY_DIR, `${name}.json`));
      if (!record) throw new Error(`no record for ${name}`);
      return record;
    },
  };
  const out: string[] = [];
  for (const file of files) {
    if (!/\.(?:tsx|jsx)$/.test(file.path)) continue;
    const { warnings } = await checkUsage(deps, { code: file.text });
    for (const warning of warnings)
      out.push(`${file.path}:${warning.line} ${warning.code} ${warning.message}`);
  }
  return out;
}
