import type { RegistryComponentSchema, RegistryIndex } from "../registry-types.js";
import { type LintWarning, lintFile } from "../rules.js";
import { readUsage, type UsageSyntax } from "../usage-source.js";

export type { UsageSyntax };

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
  /** Source syntax may be given explicitly for ambiguous snippets. */
  syntax?: UsageSyntax;
  path?: string;
  code: string;
}

export interface CheckUsageOutput {
  warnings: LintWarning[];
  limitations?: Array<{ line: number; message: string }>;
}

/** Check one UI source file against the WeiUI usage rules (`WUI001`…). */
export async function checkUsage(
  deps: CheckUsageDeps,
  input: CheckUsageInput,
): Promise<CheckUsageOutput> {
  const index = await deps.loadIndex?.().catch(() => undefined);
  // Resolve each exported tag to its owner once, including aliases of compound parts.
  const owners = new Map<string, string>();
  for (const entry of index?.components ?? [])
    for (const tag of entry.exports ?? [entry.name]) owners.set(tag, entry.name);
  const source = await readUsage(input.code, input.path, input.syntax);
  const used = new Set<string>();
  for (const element of source.elements) {
    const name = source.imports.find((item) => item.local === element.tag)?.imported ?? element.tag;
    // An indexed loader may fetch missing records. Never send unlisted app or
    // icon names to the registry, even when the index could not be loaded.
    const owner = deps.loadIndex ? owners.get(name) : name;
    if (owner && /^[A-Z]/.test(name)) used.add(owner);
  }
  const props: Record<string, string[]> = Object.create(null);
  const childrenIn: Record<string, readonly string[]> = Object.create(null);
  const load = deps.loadComponent;
  if (load)
    await Promise.all(
      [...used].map(async (name) => {
        const record = await load(name).catch(() => undefined);
        if (!record) return;
        props[name] = record.props.map((prop) => prop.name);
        Object.assign(childrenIn, record.childrenIn);
      }),
    );
  return {
    warnings: lintFile(input.code, source, {
      exports: [...owners.keys()],
      props: (component) => props[component],
      childrenIn: (tag) => childrenIn[tag],
    }),
    ...(source.limitations?.length ? { limitations: source.limitations } : {}),
  };
}

export interface UsageFile {
  /** Shown in the findings (`src/App.tsx`); any label will do. */
  path: string;
  syntax?: UsageSyntax;
  code: string;
}

export interface CheckUsageFilesOutput {
  files: Array<{ path: string } & CheckUsageOutput>;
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
      ...(await checkUsage(deps, file)),
    });
  return { files };
}

/**
 * The stable layout of the answer: `path:line CODE message` and, below it, `fix: …`; or one
 * `ok` line. `code` of a snippet is reported as `snippet`.
 */
export function renderUsage(output: CheckUsageFilesOutput): string {
  const lines: string[] = [];
  const limits: string[] = [];
  let total = 0;
  for (const { path, warnings, limitations } of output.files) {
    total += warnings.length;
    for (const warning of warnings) {
      lines.push(`${path}:${warning.line} ${warning.code} ${warning.message}`);
      if (warning.suggestion) lines.push(`  fix: ${warning.suggestion}`);
    }
    for (const item of limitations ?? [])
      limits.push(`${path}:${item.line} unresolved — ${item.message}`);
  }
  if (!total) {
    const count = output.files.length;
    return limits.join("\n") || `ok: no issues in ${count} file${count === 1 ? "" : "s"}`;
  }
  lines.unshift(`${total} issue${total === 1 ? "" : "s"}`);
  lines.push(
    ...limits,
    "next: get_diagnostic <code> explains a code; get_component <name> gives parts and props.",
  );
  return lines.join("\n");
}
