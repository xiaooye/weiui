/*
 * The compiler for a repository: `node <package>/genui/compile-cli.js views.json [--check]`. The
 * config lists the views, paths relative to its own folder:
 *
 *   { "views": [{ "source": "overview.json", "output": "../src/Overview.gen.tsx", "name": "Overview",
 *       "model": { "from": "./overview-model" }, "blocks": { "weather": { "from": "./weather" } } }] }
 *
 * `--check` writes nothing and fails when an output is not what its source compiles to.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { type CompileOptions, compileView } from "../compile";
import type { GenDocumentInput } from "../format";

interface ViewEntry extends Omit<CompileOptions, "catalog" | "source"> {
  readonly source: string;
  readonly output: string;
}

const read = (path: string): string | undefined => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
};

/** Runs the command; the exit code. */
export function run(args: readonly string[]): number {
  const check = args.includes("--check");
  const [config] = args.filter((arg) => !arg.startsWith("--"));
  if (config === undefined) {
    console.error("Usage: compile-cli <config.json> [--check]");
    return 2;
  }
  const path = resolve(config);
  const text = read(path);
  if (text === undefined) {
    console.error(`${config}: not found`);
    return 2;
  }
  const parsed = JSON.parse(text) as ViewEntry[] | { readonly views: ViewEntry[] };
  const views = Array.isArray(parsed) ? parsed : parsed.views;
  let failed = false;
  for (const { source, output, ...options } of views) {
    const from = read(resolve(dirname(path), source));
    if (from === undefined) {
      console.error(`${source}: not found`);
      failed = true;
      continue;
    }
    const { code, issues } = compileView(JSON.parse(from) as GenDocumentInput, {
      ...options,
      source: basename(source),
    });
    for (const { severity, path: at, message, hint, code: kind } of issues)
      console.error(`${source}: ${severity} ${kind} ${at}: ${message} ${hint}`);
    if (issues.some((issue) => issue.severity === "error")) {
      failed = true;
      continue;
    }
    const target = resolve(dirname(path), output);
    // A checkout may turn line ends: that is not a stale file.
    if (read(target)?.replace(/\r\n/g, "\n") === code) continue;
    if (check) {
      console.error(`${output}: stale, compile ${source} again`);
      failed = true;
    } else {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, code);
      console.log(`${output}: written`);
    }
  }
  return failed ? 1 : 0;
}
