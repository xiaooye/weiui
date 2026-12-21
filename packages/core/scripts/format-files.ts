// Formats generated files the way the repository's Biome formats them, many files per Biome
// process: the generators (packages/*/scripts/generate.ts) and `pnpm spec:update` use it. One
// process per file cost about 0.15 s each, for 909 files (docs/design/pipeline.md).
//
// The files are written into a temporary directory at the same repository-relative paths, beside
// a copy of the repository's biome.json, and Biome runs once over that directory per pass: the
// paths, so every override that matches by path or extension, and the configuration are the ones a
// file in the repository gets. Only the VCS integration is off (the directory is no Git checkout;
// it decides which files are ignored, not how a file is formatted).

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";

// Only the interactive watcher may reuse formatted bodies. The release
// generators and --check always use the full independent formatter.
export const generatorMode = process.argv.includes("--check")
  ? "check"
  : process.argv.includes("--collect")
    ? "collect"
    : "write";

export function collectOutput(path: string, current: string | undefined, text: string) {
  if (generatorMode !== "collect") return false;
  if (!process.send) throw new Error("--collect requires the blueprint watcher");
  process.send({ path, current, text });
  return true;
}

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function formatQueued(repo: string, sources: Map<string, string>, options: FormatOptions) {
  if (generatorMode !== "collect" || !process.send) return formatFiles(repo, sources, options);
  const version = readFileSync(join(repo, "node_modules/@biomejs/biome/package.json"), "utf8");
  const salt = digest(
    JSON.stringify([
      1,
      process.platform,
      process.version,
      version,
      options.command,
      options.passes,
      readFileSync(join(repo, "biome.json"), "utf8"),
    ]),
  );
  const dir = join(repo, ".turbo", "blueprints");
  const file = join(dir, digest(process.argv[1] ?? "") + ".json");
  type Entry = [string, string, string];
  let old: Map<string, Entry>;
  try {
    old = new Map(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    old = new Map();
  }
  const fresh = new Map<string, Entry>();
  const missing = new Map<string, string>();
  for (const [path, source] of sources) {
    const key = digest(JSON.stringify([salt, options.at?.(path) ?? path, source]));
    const entry = old.get(path);
    if (entry?.[0] === key && typeof entry[1] === "string" && digest(entry[1]) === entry[2])
      fresh.set(path, entry);
    else {
      missing.set(path, source);
      fresh.set(path, [key, "", ""]);
    }
  }
  const outputs = formatFiles(repo, missing, options);
  for (const [path, body] of outputs)
    fresh.set(path, [(fresh.get(path) as Entry)[0], body, digest(body)]);
  if (missing.size || fresh.size !== old.size) {
    mkdirSync(dir, { recursive: true });
    const temp = file + "." + process.pid + ".tmp";
    try {
      writeFileSync(temp, JSON.stringify([...fresh]));
      renameSync(temp, file);
    } finally {
      rmSync(temp, { force: true });
    }
  }
  process.send({ formatted: missing.size, total: sources.size });
  return new Map([...fresh].map(([path, entry]) => [path, entry[1]]));
}

export interface FormatOptions {
  /** `check --write` (format, safe fixes, import order; the default) or `format --write`. */
  readonly command?: "check" | "format";
  /** How many times Biome runs over the files: a second pass joins what the first one broke. */
  readonly passes?: number;
  /** The repository-relative path a file is formatted as (default: where it is). */
  readonly at?: (path: string) => string;
}

/** Each source formatted, by the same key; throws, naming the files, when Biome fails. */
export function formatFiles(
  repo: string,
  sources: ReadonlyMap<string, string>,
  { command = "check", passes = 1, at }: FormatOptions = {},
): Map<string, string> {
  const where = new Map<string, string>();
  for (const path of sources.keys()) {
    const shown = (at?.(path) ?? relative(repo, path)).replace(/\\/g, "/");
    if (shown.startsWith("..") || shown.startsWith("/") || /^[a-z]:/i.test(shown))
      throw new Error(`${path} is outside the repository: give \`at\` a path inside it`);
    where.set(path, shown);
  }
  if (new Set(where.values()).size !== where.size)
    throw new Error("two files are formatted as the same path");
  const out = new Map<string, string>();
  if (sources.size === 0) return out;
  const root = mkdtempSync(join(tmpdir(), "wui-format-"));
  try {
    const config = JSON.parse(readFileSync(join(repo, "biome.json"), "utf8"));
    writeFileSync(
      join(root, "biome.json"),
      JSON.stringify({ ...config, vcs: { ...config.vcs, enabled: false } }),
    );
    for (const [path, source] of sources) {
      const file = join(root, where.get(path) as string);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, source);
    }
    const biome = join(repo, "node_modules", "@biomejs", "biome", "bin", "biome");
    // The top directories, not the files: a list of 373 paths nears Windows' command-line limit.
    const tops = [...new Set([...where.values()].map((shown) => shown.split("/", 1)[0] ?? shown))];
    for (let pass = 0; pass < passes; pass++) {
      const result = spawnSync(
        process.execPath,
        [biome, command, "--write", "--max-diagnostics=50", "--colors=off", ...tops],
        { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
      );
      if (result.status !== 0)
        throw new Error(
          `Biome could not ${command} the generated files:\n${`${result.stdout}\n${result.stderr}`.split(root).join("")}`,
        );
    }
    for (const [path, shown] of where) {
      const text = readFileSync(join(root, shown), "utf8");
      if (text.trim() === "") throw new Error(`Biome left ${shown} empty`);
      out.set(path, text);
    }
    return out;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/**
 * Files whose text waits for Biome: `set` puts a placeholder in `files` (keeping its order) and
 * `flush` formats everything queued in one go, then stores `finish(formatted)` (a header, say).
 */
export class FormatQueue {
  readonly #queued = new Map<
    string,
    { files: Map<string, string>; source: string; finish: (body: string) => string }
  >();

  constructor(
    readonly repo: string,
    readonly options: FormatOptions = {},
  ) {}

  set(
    files: Map<string, string>,
    path: string,
    source: string,
    finish: (body: string) => string = (body) => body,
  ): void {
    files.set(path, "");
    this.#queued.set(path, { files, source, finish });
  }

  flush(): void {
    const formatted = formatQueued(
      this.repo,
      new Map([...this.#queued].map(([path, { source }]) => [path, source])),
      this.options,
    );
    for (const [path, { files, finish }] of this.#queued)
      files.set(path, finish(formatted.get(path) as string));
    this.#queued.clear();
  }
}
