import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { docsUrl } from "@weiui/core/distribution";
import { componentFacts, componentNames, renderSpec } from "./component-facts.js";
import { renderDiagnosticsDoc } from "./diagnostics-table.js";
import { renderMigrationDoc } from "./migration/index.js";
import { cliPackageName, publicText } from "./package-name.js";
import type { RegistryComponentSchema, RegistryIndex } from "./registry-types.js";
import { loadTokens, renderTokensDoc } from "./tokens.js";

/**
 * The offline documentation an agent can read without a browser or a network: one Markdown file
 * per component, an index, the migration table, the diagnostics table and the tokens. Built from
 * Core's specification and registry plus the docs pages' registry records (usage notes and the
 * first example), so it is the version of the library that was installed. `weiui docs <Name>`
 * prints one file, the MCP server serves the same files as resources, and `scripts/build-docs.mjs`
 * of the CLI writes them into the package.
 */

/** A component file stays under this many lines; the options give way first. */
export const MAX_COMPONENT_LINES = 150;
const MAX_EXAMPLE_LINES = 45;
const MAX_NOTES = 10;

/** Files by path under the docs root (`components/Button.md`), content as text. */
export type DocsFiles = ReadonlyMap<string, string>;

export interface BuildDocsOptions {
  /** The registry JSON directory; without records the files hold the specification alone. */
  registryDir?: string;
}

function registryCandidates(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  return [
    process.env.WEIUI_MCP_REGISTRY_DIR,
    join(here, "..", "registry"),
    join(here, "..", "..", "..", "apps", "docs", "public", "registry"),
  ]
    .filter((path): path is string => typeof path === "string")
    .map((path) => resolve(path));
}

/** The first registry directory that holds an index, or `undefined`. */
export function findRegistryDir(explicit?: string): string | undefined {
  return [explicit, ...registryCandidates()]
    .filter((path): path is string => typeof path === "string")
    .find((path) => existsSync(join(path, "index.json")));
}

const unix = (text: string) => text.replace(/\r\n?/g, "\n");

function readJson<T>(path: string): T | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined;
}

function firstParagraph(text: string): string {
  return (
    unix(text)
      .trim()
      .split(/\n\s*\n/)[0]
      ?.replace(/\s+/g, " ") ?? ""
  );
}

/** The example with the import lines of the React package left in, trimmed to a readable size. */
function exampleBlock(record: RegistryComponentSchema | undefined): string[] {
  const example = record?.examples[0];
  if (!example) return [];
  const code = unix(example.code).trim().split("\n");
  const shown = code.slice(0, MAX_EXAMPLE_LINES);
  if (code.length > shown.length) shown.push(`// … ${code.length - shown.length} more lines`);
  return ["", "## Example", "", "```tsx", ...shown, "```"];
}

function componentFile(name: string, record: RegistryComponentSchema | undefined): string {
  const facts = componentFacts(name, record);
  if (!facts) return `# ${name}\n`;
  const head = [`# ${facts.name}`];
  if (record?.description) head.push("", firstParagraph(record.description));
  const notes = (record?.accessibility ?? []).slice(0, MAX_NOTES).map((note) => `- ${unix(note)}`);
  const link = record?.docs ? ` [${facts.name} docs](${docsUrl}${record.docs})` : "";
  const tail = [
    ...(notes.length > 0 ? ["", "## Usage notes", "", ...notes] : []),
    ...exampleBlock(record),
    "",
    `More: \`npx ${cliPackageName} describe ${facts.name}\`; diagnostics: docs/diagnostics.md.${link}`,
  ];
  const lines = (spec: string[]) => [...head, "", "```text", ...spec, "```", ...tail];
  // Keep the signature and default intact. In the compact offline reference only
  // include complete explanations, never half a sentence or an unclosed code span.
  let spec = renderSpec(facts, record?.compound)
    .split("\n")
    .map((line) => (line.endsWith("…") ? line.replace(/ — .*…$/, "") : line));
  let dropped = 0;
  // Keep every component file readable: the option list (the longest part) gives way first.
  while (lines(spec).length > MAX_COMPONENT_LINES && spec.length > 4) {
    spec = spec.slice(0, -1);
    dropped++;
  }
  if (dropped > 0)
    spec.push(`… ${dropped} more lines: npx ${cliPackageName} describe ${facts.name}`);
  return `${lines(spec).join("\n")}\n`;
}

/** Builds every file of the bundle in memory. */
export function buildDocs(options: BuildDocsOptions = {}): Map<string, string> {
  const dir = findRegistryDir(options.registryDir);
  const index = dir ? readJson<RegistryIndex>(join(dir, "index.json")) : undefined;
  const files = new Map<string, string>();
  const rows: Array<{ name: string; category: string; line: string }> = [];
  for (const name of componentNames().sort((a, b) => a.localeCompare(b))) {
    const record = dir ? readJson<RegistryComponentSchema>(join(dir, `${name}.json`)) : undefined;
    const facts = componentFacts(name, record);
    if (!facts) continue;
    files.set(`components/${name}.md`, componentFile(name, record));
    const entry = index?.components.find((item) => item.name === name);
    const about = firstParagraph(record?.description ?? entry?.description ?? "").slice(0, 100);
    rows.push({
      name,
      category: record?.category ?? entry?.category ?? "other",
      line: `- ${name} (${facts.status}; ${facts.runtimes.join(" ")})${about ? `: ${about}` : ""}`,
    });
  }
  const byCategory = new Map<string, string[]>();
  for (const row of rows)
    byCategory.set(row.category, [...(byCategory.get(row.category) ?? []), row.line]);
  files.set(
    "index.md",
    [
      "# WeiUI documentation (offline)",
      "",
      "One file per component under `components/`, plus:",
      "",
      "- `migration.md`: old names and the new ones",
      "- `diagnostics.md`: every WUI code, its meaning and fix",
      "- `tokens.md`: the design tokens (use these, never raw values)",
      "",
      `Read a component: \`npx ${cliPackageName} docs <Name>\` or the MCP resource \`weiui://docs/components/<Name>\`.`,
      "",
      ...[...byCategory]
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([category, lines]) => [`## ${category}`, "", ...lines, ""]),
    ].join("\n"),
  );
  files.set(
    "migration.md",
    `${renderMigrationDoc()}\n\n## Exchange v1 (Preview)\n\n0.5 adds \`reviewSelection(projection, proposal, indices)\`. Use zero-based indices. On 0.4 use \`reviewProposal\`. The host still checks permissions and revision before saving.\n`,
  );
  files.set("diagnostics.md", `${renderDiagnosticsDoc()}\n`);
  try {
    files.set("tokens.md", `${renderTokensDoc(loadTokens())}\n`);
  } catch {
    // Tokens are not built here: the bundle simply has no tokens page.
  }
  // A reader installs the published packages: no file names an internal unit.
  for (const [path, text] of files) files.set(path, publicText(text));
  return files;
}

/** Writes the bundle into `outDir`, replacing what a previous build left there. */
export function writeDocs(outDir: string, files: DocsFiles): void {
  rmSync(outDir, { recursive: true, force: true });
  for (const [path, text] of files) {
    const target = join(outDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, "utf8");
  }
}

/** Reads a written bundle back. */
export function readDocsDir(dir: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md"))
        files.set(relative(dir, full).split("\\").join("/"), readFileSync(full, "utf8"));
    }
  };
  walk(dir);
  return files;
}

/**
 * Where a built bundle may be: `WEIUI_DOCS_DIR`, then the `docs/` of the CLI installed beside this package.
 * `undefined` means there is none and `buildDocs` makes one.
 */
export function findDocsDir(): string | undefined {
  const list: string[] = [];
  if (process.env.WEIUI_DOCS_DIR) list.push(process.env.WEIUI_DOCS_DIR);
  try {
    const cli = createRequire(import.meta.url).resolve(`${cliPackageName}/package.json`);
    list.push(join(dirname(cli), "docs"));
  } catch {
    // The CLI is not installed beside this package.
  }
  return list.map((path) => resolve(path)).find((path) => existsSync(join(path, "index.md")));
}

/** The bundle: a built one when there is one, else generated now (the same function builds both). */
export function loadDocs(
  options: BuildDocsOptions & { docsDir?: string } = {},
): Map<string, string> {
  const dir = options.docsDir ?? findDocsDir();
  return dir ? readDocsDir(dir) : buildDocs(options);
}

/**
 * One file by what an agent would ask for: a component name (any case), `index`, `migration`,
 * `diagnostics`, `tokens`. `undefined` when there is none.
 */
export function findDoc(
  files: DocsFiles,
  name: string,
): { path: string; text: string } | undefined {
  const wanted = name
    .trim()
    .replace(/\.md$/i, "")
    .replace(/^components\//i, "")
    .toLowerCase();
  for (const [path, text] of files) {
    const stem = path
      .replace(/\.md$/, "")
      .replace(/^components\//, "")
      .toLowerCase();
    if (stem === wanted) return { path, text };
  }
  return undefined;
}
