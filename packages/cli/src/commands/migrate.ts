import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { extname, join, relative, resolve } from "node:path";
import {
  type MigrateNote,
  migrateMarkdown,
  migrateSource,
  type TypeScript,
} from "../migrate/migrate";

export interface MigrateCommandOptions {
  /** Write the rewrites; without it, only say what they would be. */
  readonly write?: boolean;
  /** Also move `@weiui/<pkg>` imports to the published package's subpaths. */
  readonly packageNames?: boolean;
  /** Where to resolve `typescript` from. @default the working directory */
  readonly cwd?: string;
}

const SOURCE = new Set([".ts", ".tsx", ".jsx", ".mts", ".cts"]);
const MARKDOWN = new Set([".mdx", ".md"]);
const SKIP = new Set(["node_modules", "dist", "build", ".next", ".turbo", ".git", "coverage"]);

function filesUnder(path: string, found: string[] = []): string[] {
  const stats = statSync(path);
  if (stats.isFile()) {
    const extension = extname(path);
    if (SOURCE.has(extension) || MARKDOWN.has(extension)) found.push(path);
    return found;
  }
  for (const entry of readdirSync(path).sort()) {
    if (SKIP.has(entry) || entry.endsWith(".d.ts")) continue;
    filesUnder(join(path, entry), found);
  }
  return found;
}

/**
 * The project's own TypeScript: the codemod parses with the compiler the project already has, and
 * brings none of its own.
 */
function loadTypeScript(cwd: string): TypeScript {
  const require = createRequire(join(cwd, "package.json"));
  try {
    return require("typescript") as TypeScript;
  } catch {
    try {
      return createRequire(import.meta.url)("typescript") as TypeScript;
    } catch {
      throw new Error(
        "weiui migrate parses with the TypeScript compiler: install `typescript` in the project.",
      );
    }
  }
}

/** Rewrites the files under `paths` by the rename table; returns the report. */
export function migrateCommand(
  paths: readonly string[],
  options: MigrateCommandOptions = {},
): string {
  const cwd = options.cwd ?? process.cwd();
  const typescript = loadTypeScript(cwd);
  const lines: string[] = [];
  const left: string[] = [];
  let changedFiles = 0;
  let changeCount = 0;
  const roots = paths.length > 0 ? paths : ["."];
  for (const root of roots)
    for (const file of filesUnder(resolve(cwd, root))) {
      const text = readFileSync(file, "utf8");
      const migrate = MARKDOWN.has(extname(file)) ? migrateMarkdown : migrateSource;
      const result = migrate(typescript, file, text, { packageNames: options.packageNames });
      const name = relative(cwd, file).replace(/\\/g, "/");
      const at = (note: MigrateNote) => `${name}:${note.line}  ${note.message}`;
      if (result.output !== text) {
        changedFiles += 1;
        changeCount += result.changes.length;
        lines.push(...result.changes.map(at));
        if (options.write) writeFileSync(file, result.output);
      }
      left.push(...result.unsafe.map(at));
    }
  const verb = options.write ? "Rewrote" : "Would rewrite";
  const report = [
    ...lines,
    "",
    `${verb} ${changeCount} name(s) in ${changedFiles} file(s).${options.write ? "" : " Run again with --write to apply."}`,
  ];
  if (left.length > 0)
    report.push(
      "",
      `Not rewritten — check by hand (${left.length}):`,
      ...left.map((line) => `  ${line}`),
    );
  return report.join("\n").trim();
}
