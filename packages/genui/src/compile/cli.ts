/*
 * The compiler for a repository: `node <package>/genui/compile-cli.js views.json [--check]`. The
 * config lists the views; `source` and `output` are relative to its own folder:
 *
 *   {
 *     "blocks": { "fan": "src/parts/Fan#Fan" },
 *     "views": [{
 *       "source": "src/pages/**\/*.view.json", "output": "{dir}/{Name}.gen.tsx", "name": "{Name}View",
 *       "model": { "from": "./model", "data": "{Name}Data", "actions": "{Name}Actions" }
 *     }]
 *   }
 *
 * `{dir}` is the source's folder, `{name}` its file's name without `.view.json` or `.json`, `{Name}`
 * that name as a component's. The first entry that names a source is its own. The `blocks` at the top
 * are for every view, their files relative to the config; an entry's own are written as they are. A
 * block named in neither is another view of that name, else `{Name}` of a file `{Name}`; both, and a
 * model given as `./…`, are looked for beside the output, then in the folders above it.
 *
 * `--check` writes nothing and fails when an output is not what its source compiles to.
 */

import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, posix, relative, resolve } from "node:path";
import { type CompileOptions, compileView } from "../compile";
import type { GenDocumentInput } from "../format";
import { pascal } from "./build";

type Block = { readonly from: string; readonly export?: string };
interface ViewEntry extends Omit<CompileOptions, "catalog" | "source" | "blocks"> {
  readonly source: string;
  readonly output: string;
  readonly blocks?: Readonly<Record<string, Block | string>>;
}
interface Config {
  readonly blocks?: Readonly<Record<string, Block | string>>;
  readonly views: readonly ViewEntry[];
}

const read = (path: string): string | undefined => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
};
const slashes = (path: string) => path.replace(/\\/g, "/");

const GENERATED = /\.(?:tsx|ts|vue|svelte)$/;
const FILES = ["", ".tsx", ".ts", ".jsx", ".js", ".vue", ".svelte", "/index.ts", "/index.tsx"];
/** Whether `path`, as an import names it, is a file. */
const isModule = (path: string) =>
  FILES.some((end) => (end !== "" || /\.\w+$/.test(path)) && existsSync(`${path}${end}`));

/** `path#Export`, or the two apart. */
const blockOf = (given: Block | string): Block => {
  if (typeof given !== "string") return given;
  const [from = "", exported] = given.split("#");
  return exported === undefined ? { from } : { from, export: exported };
};

/** `from` a file in `folder`, as an import writes it. A Vue or Svelte file keeps its ending. */
const importOf = (folder: string, path: string) => {
  const way = slashes(relative(folder, path)).replace(/\.tsx?$/, "");
  return way.startsWith(".") ? way : `./${way}`;
};

interface Job {
  readonly source: string;
  readonly output: string;
  readonly stem: string;
  readonly entry: ViewEntry;
  readonly name: string;
}

/** Every view of the config, its patterns filled in. */
function jobsOf(config: Config, root: string): { jobs: Job[]; missing: string[] } {
  const jobs: Job[] = [];
  const missing: string[] = [];
  const taken = new Set<string>();
  for (const entry of config.views) {
    const sources = /[*?[{]/.test(entry.source)
      ? globSync(entry.source, { cwd: root, exclude: (path) => /node_modules/.test(String(path)) })
          .map((path) => slashes(String(path)))
          .sort()
      : [slashes(entry.source)];
    if (sources.length === 0) missing.push(entry.source);
    for (const source of sources) {
      if (taken.has(resolve(root, source))) continue;
      taken.add(resolve(root, source));
      const stem = basename(source).replace(/(?:\.view)?\.json$/i, "");
      const fill = (text: string) =>
        text
          .replaceAll("{dir}", posix.dirname(source))
          .replaceAll("{name}", stem)
          .replaceAll("{Name}", pascal(stem));
      const filled = JSON.parse(JSON.stringify(entry), (_, value) =>
        typeof value === "string" ? fill(value) : value,
      ) as ViewEntry;
      jobs.push({ source, output: filled.output, stem, entry: filled, name: filled.name });
    }
  }
  return { jobs, missing };
}

/** `folder` and those above it, up to `root`. */
function above(folder: string, root: string): string[] {
  const out = [folder];
  for (let at = folder; at !== root && dirname(at) !== at; ) {
    at = dirname(at);
    out.push(at);
  }
  return out;
}

/** Runs the command; the exit code. */
export function run(args: readonly string[]): number {
  const check = args.includes("--check");
  const [file] = args.filter((arg) => !arg.startsWith("--"));
  if (file === undefined) {
    console.error("Usage: compile-cli <config.json> [--check]");
    return 2;
  }
  const text = read(resolve(file));
  if (text === undefined) {
    console.error(`${file}: not found`);
    return 2;
  }
  const root = dirname(resolve(file));
  const parsed = JSON.parse(text) as ViewEntry[] | Config;
  const config: Config = Array.isArray(parsed) ? { views: parsed } : (parsed as Config);
  const { jobs, missing } = jobsOf(config, root);
  let failed = missing.length > 0;
  for (const source of missing) console.error(`${source}: no view matches`);

  for (const { source, output, entry } of jobs) {
    const from = read(resolve(root, source));
    if (from === undefined) {
      console.error(`${source}: not found`);
      failed = true;
      continue;
    }
    const target = resolve(root, output);
    const folder = dirname(target);
    const around = above(folder, root);
    const document = JSON.parse(from) as GenDocumentInput;

    const blocks: Record<string, Block> = {};
    for (const node of document.nodes ?? []) {
      const name = node.component === "Block" ? node.props?.name : undefined;
      if (typeof name !== "string" || Object.hasOwn(blocks, name)) continue;
      const own = entry.blocks?.[name];
      const shared = config.blocks?.[name];
      if (own !== undefined) {
        blocks[name] = blockOf(own);
        continue;
      }
      if (shared !== undefined) {
        const block = blockOf(shared);
        // A file of the application, or a package's module.
        const path = resolve(root, block.from);
        blocks[name] = isModule(path) ? { ...block, from: importOf(folder, path) } : block;
        continue;
      }
      const named = pascal(name);
      for (const at of around) {
        if (isModule(resolve(at, named))) {
          blocks[name] = { from: importOf(folder, resolve(at, named)), export: named };
          break;
        }
        const view = jobs.find(
          (job) => job.stem === name && dirname(resolve(root, job.output)) === at,
        );
        if (view !== undefined) {
          const path = resolve(root, view.output);
          const component = /\.(?:vue|svelte)$/.test(path) ? "default" : view.name;
          blocks[name] = {
            from: importOf(
              folder,
              path.replace(GENERATED, (end) => (end.startsWith(".ts") ? "" : end)),
            ),
            export: component,
          };
          break;
        }
      }
    }

    let { model } = entry;
    if (model?.from.startsWith("./")) {
      const given = model.from;
      const at = around.find((each) => isModule(resolve(each, given)));
      if (at !== undefined) model = { ...model, from: importOf(folder, resolve(at, given)) };
    }

    const { source: _, output: __, blocks: ___, model: ____, ...options } = entry;
    const { code, issues } = compileView(document, {
      ...options,
      blocks,
      ...(model === undefined ? {} : { model }),
      source: basename(source),
    });
    for (const { severity, path: at, message, hint, code: kind } of issues)
      console.error(`${source}: ${severity} ${kind} ${at}: ${message} ${hint}`);
    if (issues.some((issue) => issue.severity === "error")) {
      failed = true;
      continue;
    }
    // A checkout may turn line ends: that is not a stale file.
    if (read(target)?.replace(/\r\n/g, "\n") === code) continue;
    if (check) {
      console.error(`${output}: stale, compile ${source} again`);
      failed = true;
    } else {
      mkdirSync(folder, { recursive: true });
      writeFileSync(target, code);
      console.log(`${output}: written`);
    }
  }
  return failed ? 1 : 0;
}
