// The result cache of `pnpm check:changed`'s script steps (docs/design/pipeline.md, "The cache of
// the checks"): a step that passed on exactly these inputs is not run again.
//
// THE INPUTS come from the table in scripts/lib/checks.mjs and nowhere else: for a step, every
// repository file (tracked or untracked, not ignored) its `reads` globs match, its scripts and the
// files they import (`scriptFiles`), the GLOBAL files (dependencies, workspace, task graph,
// TypeScript base), and for each package in `builtFrom` its build — the content of the build's
// outputs when turbo never caches that build (`@wx-dev/ui`: its tarballs are rebuilt every time),
// else turbo's hash of the build task (the build step has just built or restored exactly those
// outputs). Plus the step's own entry in the table, the Node version and platform, and the
// environment variables `CI` and `WUI_*`. The key is a hash of all of it; any input that changes
// changes the key. A miss names the inputs that differ from the last pass.
//
// Only a pass is recorded, and only when the inputs hashed after the run are the ones hashed
// before it (a file edited while the step ran is not credited). `pnpm verify` does not use this.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { GLOBAL, matchGlob, OUTPUT, ROOT } from "./checks.mjs";

/** Bump when what goes into a key changes: every recorded pass is then a miss. */
export const CACHE_VERSION = 1;
export const CACHE_DIR = join(ROOT, "node_modules", ".cache", "weiui-checks");
/** How many passes are kept per step (a few trees to switch between). */
const KEEP = 8;

/** Steps whose result is cached: the script steps, not the cheap ones run on any change. */
export const cacheable = (check) => !check.turbo && !check.always && check.cache !== false;

/** The repository's files, tracked and untracked but not ignored: repository paths. */
export function repositoryFiles(root = ROOT) {
  const out = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: root, maxBuffer: 256 * 1024 * 1024 },
  );
  return [...new Set(out.toString("utf8").split("\0").filter(Boolean))].sort();
}

/** A file's content hash; `missing` when it does not exist (a deleted tracked file). */
export function hashFile(path, root = ROOT) {
  try {
    return createHash("sha256")
      .update(readFileSync(join(root, path)))
      .digest("hex")
      .slice(0, 24);
  } catch {
    return "missing";
  }
}

/** Every file under `dir` (a repository path), recursively, as repository paths. */
function walk(dir, root = ROOT) {
  const out = [];
  const visit = (rel) => {
    for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
      const path = `${rel}/${entry.name}`;
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) out.push(path);
    }
  };
  if (existsSync(join(root, dir))) visit(dir);
  return out.sort();
}

/** The files a turbo task's `outputs` globs name in `pkg.dir`, as repository paths. */
export function outputFiles(pkg, outputs, root = ROOT) {
  const include = outputs.filter((glob) => !glob.startsWith("!"));
  const exclude = outputs.filter((glob) => glob.startsWith("!")).map((glob) => glob.slice(1));
  const files = new Set();
  for (const glob of include) {
    const top = glob.split("/")[0];
    if (/[*?]/.test(top))
      throw new Error(`outputs glob ${glob}: a fixed first directory is needed`);
    for (const file of walk(`${pkg.dir}/${top}`, root)) {
      const local = file.slice(pkg.dir.length + 1);
      if (matchGlob(local, glob) && !exclude.some((each) => matchGlob(local, each)))
        files.add(file);
    }
  }
  return [...files].sort();
}

/**
 * How each package in `names` counts as an input: `{ kind: "files" }` when turbo never caches
 * its build (`cache: false`: nothing ties the files on disk to a hash), else `{ kind: "turbo" }`.
 */
export function buildKinds(names, context) {
  return Object.fromEntries(
    names.map((name) => {
      const definition = context.turbo.tasks[`${name}#build`] ?? context.turbo.tasks.build;
      return [
        name,
        definition.cache === false
          ? { kind: "files", outputs: definition.outputs ?? [] }
          : { kind: "turbo" },
      ];
    }),
  );
}

/** Turbo's hash of each package's build task, from a dry run: `{ name: hash }`. */
export function turboBuildHashes(names, root = ROOT) {
  if (names.length === 0) return {};
  const turbo = join(root, "node_modules", "turbo", "bin", "turbo");
  const out = execFileSync(
    process.execPath,
    [turbo, "run", "build", "--dry=json", ...names.map((name) => `--filter=${name}`)],
    { cwd: root, maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] },
  ).toString("utf8");
  const tasks = JSON.parse(out.slice(out.indexOf("{"))).tasks;
  return Object.fromEntries(
    names.map((name) => {
      const task = tasks.find((each) => each.taskId === `${name}#build`);
      if (!task?.hash) throw new Error(`turbo's dry run has no hash for ${name}#build`);
      return [name, task.hash];
    }),
  );
}

/**
 * The inputs of a step: `{ [input]: hash }`. Pure given its arguments: `files` the repository's
 * files, `scriptFiles` the step's scripts with what they import, `builds` how each `builtFrom`
 * package counts (`{ kind: "turbo", hash }` or `{ kind: "files", files: [...] }`), `hash` the
 * file hasher, `env` the environment.
 */
export function stepInputs(check, { files, scriptFiles = [], builds = {}, hash, env, node }) {
  const inputs = {};
  const { why: _why, ...definition } = check;
  inputs["(step)"] = JSON.stringify({ version: CACHE_VERSION, definition });
  inputs["(node)"] = node;
  inputs["(env)"] = JSON.stringify(
    Object.entries(env)
      .filter(([name]) => name === "CI" || name.startsWith("WUI_"))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  for (const file of GLOBAL) inputs[file] = hash(file);
  for (const file of scriptFiles) inputs[file] = hash(file);
  const reads = check.reads ?? [];
  for (const file of files)
    if (!OUTPUT.test(file) && reads.some((glob) => matchGlob(file, glob)))
      inputs[file] = hash(file);
  for (const name of check.builtFrom ?? []) {
    const build = builds[name];
    if (!build) throw new Error(`${check.name}: no build hash for ${name}`);
    if (build.kind === "turbo") inputs[`(build ${name})`] = build.hash;
    else for (const file of build.files) inputs[file] = hash(file);
  }
  return inputs;
}

/** The cache key of a set of inputs: order-independent, any changed input changes it. */
export function cacheKey(inputs) {
  const hasher = createHash("sha256");
  for (const name of Object.keys(inputs).sort()) hasher.update(`${name}\0${inputs[name]}\0`);
  return hasher.digest("hex");
}

const entryFile = (dir, name) => join(dir, `${name.replace(/[^a-z0-9-]+/gi, "_")}.json`);
function readEntries(dir, name) {
  try {
    return JSON.parse(readFileSync(entryFile(dir, name), "utf8")).passes ?? [];
  } catch {
    return [];
  }
}

/** The inputs that differ between two input maps: added, removed or changed, sorted. */
export function changedInputs(before, after) {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...names].filter((name) => before[name] !== after[name]).sort();
}

/**
 * Looks the step up: `{ hit: true, pass }` when a pass was recorded for `key`, else
 * `{ hit: false, changed, of }` — the inputs that differ from the last recorded pass (`changed`
 * empty and `of` null when there is none).
 */
export function lookup(name, key, inputs, dir = CACHE_DIR) {
  const passes = readEntries(dir, name);
  const pass = passes.find((each) => each.key === key);
  if (pass) return { hit: true, pass };
  const last = passes[0];
  return last
    ? { hit: false, changed: changedInputs(last.inputs, inputs), of: last.at }
    : { hit: false, changed: [], of: null };
}

/**
 * Records a run of a step. Only a pass whose inputs did not change while it ran is written; a
 * failure never is. Returns whether it was written.
 */
export function settle({ name, key, inputs, code, seconds, inputsAfter }, dir = CACHE_DIR) {
  if (code !== 0) return false;
  if (inputsAfter && cacheKey(inputsAfter) !== key) return false;
  const passes = readEntries(dir, name).filter((each) => each.key !== key);
  passes.unshift({ key, at: new Date().toISOString(), seconds, inputs });
  mkdirSync(dir, { recursive: true });
  const file = entryFile(dir, name);
  writeFileSync(
    `${file}.tmp`,
    JSON.stringify({ version: CACHE_VERSION, passes: passes.slice(0, KEEP) }),
  );
  renameSync(`${file}.tmp`, file);
  return true;
}
