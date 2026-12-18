import { type LintWarning, lintCode } from "../lint.js";
import type { RegistryComponentSchema, RegistryIndex } from "../registry-types.js";

export interface CheckUsageDeps {
  /**
   * The registry index and component records. With them the rules also know every name the React
   * package exports and the React props each component declares; without them they use what
   * Core knows.
   */
  loadIndex?: () => Promise<RegistryIndex>;
  loadComponent?: (name: string) => Promise<RegistryComponentSchema>;
}

export interface CheckUsageInput {
  /** Raw TSX source to check. */
  code: string;
}

export interface CheckUsageOutput {
  warnings: LintWarning[];
}

/** Check a TSX snippet against the WeiUI usage rules (`WUI001`…). */
export async function checkUsage(
  deps: CheckUsageDeps,
  input: CheckUsageInput,
): Promise<CheckUsageOutput> {
  const index = await deps.loadIndex?.().catch(() => undefined);
  const exports = index?.components.flatMap((entry) => entry.exports ?? [entry.name]);
  // Only the components the snippet names are loaded: their records hold the declared props.
  const used = new Set(input.code.match(/<([A-Z][A-Za-z0-9]*)/g)?.map((tag) => tag.slice(1)));
  const props = new Map<string, readonly string[]>();
  const childrenIn = new Map<string, readonly string[]>();
  if (deps.loadComponent)
    await Promise.all(
      [...used].map(async (name) => {
        try {
          const record = await deps.loadComponent?.(name);
          if (!record) return;
          props.set(
            name,
            record.props.map((prop) => prop.name),
          );
          for (const [part, around] of Object.entries(record.childrenIn ?? {}))
            childrenIn.set(part, around);
        } catch {
          // No record for that name: the rules fall back to Core's specification.
        }
      }),
    );
  return {
    warnings: lintCode(input.code, {
      ...(exports ? { exports } : {}),
      props: (component) => props.get(component),
      childrenIn: (tag) => childrenIn.get(tag),
    }),
  };
}

export interface UsageFile {
  /** Shown in the findings (`src/App.tsx`); any label will do. */
  path: string;
  code: string;
}

export interface CheckUsageFilesOutput {
  files: Array<{ path: string; warnings: LintWarning[] }>;
}

/** Check several files in one call: each file's findings keep its own line numbers. */
export async function checkUsageFiles(
  deps: CheckUsageDeps,
  input: { files: readonly UsageFile[] },
): Promise<CheckUsageFilesOutput> {
  const files: CheckUsageFilesOutput["files"] = [];
  for (const file of input.files)
    files.push({
      path: file.path,
      warnings: (await checkUsage(deps, { code: file.code })).warnings,
    });
  return { files };
}

/**
 * The stable layout of the answer: `path:line CODE message` and, below it, `fix: …`; or one
 * `ok` line. `code` of a snippet is reported as `snippet`.
 */
export function renderUsage(output: CheckUsageFilesOutput): string {
  const total = output.files.reduce((sum, file) => sum + file.warnings.length, 0);
  if (total === 0)
    return `ok: no issues in ${output.files.length} file${output.files.length === 1 ? "" : "s"}`;
  const lines = [`${total} issue${total === 1 ? "" : "s"}`];
  for (const file of output.files)
    for (const warning of file.warnings) {
      lines.push(`${file.path}:${warning.line} ${warning.code} ${warning.message}`);
      if (warning.suggestion) lines.push(`  fix: ${warning.suggestion}`);
    }
  lines.push(
    "next: get_diagnostic <code> explains a code; get_component <name> shows the real parts and props.",
  );
  return lines.join("\n");
}
