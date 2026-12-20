import { readFileSync } from "node:fs";
import { defaultLoadComponent, defaultLoadIndex } from "@weiui/mcp/registry-loader";
import { checkUsage } from "@weiui/mcp/tools/check-usage";

/** What a clean file prints. */
export const CLEAN = "✓ No issues found";

export async function checkUsageReport(filePath: string) {
  const code = readFileSync(filePath, "utf-8");
  const result = await checkUsage(
    { loadIndex: defaultLoadIndex(), loadComponent: defaultLoadComponent() },
    { code, path: filePath },
  );
  const lines = result.warnings.map(
    (w) =>
      `${filePath}:${w.line} ${w.code} — ${w.message}${w.suggestion ? `\n  → ${w.suggestion}` : ""}`,
  );
  for (const limit of result.limitations ?? [])
    lines.push(`${filePath}:${limit.line} unresolved — ${limit.message}`);
  return { text: lines.join("\n") || CLEAN, failed: result.warnings.length > 0 };
}

export async function checkUsageCommand(filePath: string): Promise<string> {
  return (await checkUsageReport(filePath)).text;
}
