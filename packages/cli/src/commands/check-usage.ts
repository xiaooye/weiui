import { readFileSync } from "node:fs";
import { defaultLoadComponent, defaultLoadIndex } from "@weiui/mcp/registry-loader";
import { checkUsage } from "@weiui/mcp/tools/check-usage";

/** What a clean file prints. */
export const CLEAN = "✓ No issues found";

export async function checkUsageCommand(filePath: string): Promise<string> {
  const code = readFileSync(filePath, "utf-8");
  const result = await checkUsage(
    { loadIndex: defaultLoadIndex(), loadComponent: defaultLoadComponent() },
    { code },
  );
  if (result.warnings.length === 0) return CLEAN;
  return result.warnings
    .map(
      (w) =>
        `${filePath}:${w.line} ${w.code} — ${w.message}${w.suggestion ? `\n  → ${w.suggestion}` : ""}`,
    )
    .join("\n");
}
