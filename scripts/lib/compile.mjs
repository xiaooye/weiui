// TSC's build info is valid only with its matching output tree. Turbo can restore
// dist without restoring the local compiler state, and tsc does not prune deletions.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const hash = (data) => createHash("sha256").update(data).digest("hex");
function tree(dir) {
  return existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
    : [];
}
const outputs = (dir) => tree(dir).filter((file) => /\.(?:js|d\.ts)(?:\.map)?$/.test(file));
const snapshot = (dir) =>
  hash(JSON.stringify(outputs(dir).map((file) => [file, hash(readFileSync(file))])));

export async function compile(root, finish, transformKey) {
  const dist = join(root, "dist");
  const cache = join(root, "node_modules", ".cache", "weiui-tsc");
  mkdirSync(cache, { recursive: true });
  const state = join(cache, "state.json");
  const info = join(cache, "build.tsbuildinfo");
  const config = join(root, "tsconfig.build.json");
  const shape = hash(
    JSON.stringify([
      require("typescript/package.json").version,
      [config, join(root, "tsconfig.json"), join(root, "../../tsconfig.base.json")].map((path) =>
        hash(readFileSync(path)),
      ),
      tree(join(root, "src")).filter(
        (file) =>
          /\.[cm]?tsx?$/.test(file) && !file.includes("__tests__") && !/\.test\.tsx?$/.test(file),
      ),
      hash(readFileSync(new URL(import.meta.url))),
      Boolean(finish),
      transformKey,
    ]),
  );
  let reuse = false;
  if (existsSync(info) && existsSync(state)) {
    try {
      const last = JSON.parse(readFileSync(state, "utf8"));
      reuse =
        last.shape === shape &&
        last.info === hash(readFileSync(info)) &&
        last.dist === snapshot(dist);
    } catch {
      /* Incomplete state after an interrupted build. */
    }
  }
  // tsBuildInfoFile is itself a compiler option stored in the state. Moving
  // a fresh file after emit forces the next run to rewrite every module.
  if (!reuse && existsSync(info)) renameSync(info, join(cache, "previous.tsbuildinfo"));
  const args = [
    require.resolve("typescript/bin/tsc"),
    "-p",
    config,
    "--incremental",
    "--tsBuildInfoFile",
    info,
    "--noEmitOnError",
    "--listEmittedFiles",
    "--pretty",
    "false",
  ];
  let listing;
  try {
    listing = execFileSync(process.execPath, args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    });
  } catch (error) {
    if (error.stdout) process.stderr.write(error.stdout);
    throw error;
  }
  const emitted = new Set(
    [...listing.matchAll(/^TSFILE: (.+)$/gm)].map((match) => resolve(root, match[1])),
  );
  if (!reuse) {
    if (!emitted.has(join(dist, "index.js"))) throw new Error("expected a full TypeScript emit");
    for (const file of outputs(dist)) if (!emitted.has(file)) unlinkSync(file);
  }
  if (finish) await finish(emitted);
  writeFileSync(
    state,
    JSON.stringify({ shape, dist: snapshot(dist), info: hash(readFileSync(info)) }),
  );
  console.log(
    "tsc",
    relative(process.cwd(), config),
    reuse ? "incremental" : "fresh",
    emitted.size,
    "outputs",
  );
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await compile(process.cwd());

export async function buildEsm(root, transform) {
  await compile(
    root,
    async (emitted) => {
      const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}(?:\/[^"']*)?)\2/g;
      for (const file of emitted) {
        if (!/\.(js|d\.ts)$/.test(file)) continue;
        const source = await readFile(file, "utf8");
        const fixed = source.replace(SPECIFIER, (whole, lead, quote, specifier) => {
          if (/\.(?:js|json)$/.test(specifier)) return whole;
          const target = join(dirname(file), specifier);
          const suffix = existsSync(`${target}.js`) ? ".js" : "/index.js";
          return `${lead}${quote}${specifier}${suffix}${quote}`;
        });
        if (transform && file.endsWith(".js")) await transform.emit(file, fixed);
        else if (fixed !== source) await writeFile(file, fixed, "utf8");
      }
    },
    transform?.key,
  );
}
