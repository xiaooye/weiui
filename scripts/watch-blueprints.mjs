// Run the existing generators without writes. Publish their deltas only after
// every affected runtime has finished and the inputs have stopped changing.
import { fork } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  watch,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const runtimes = ["react", "vue", "svelte", "elements"];
const pathOf = (file) => relative(root, resolve(file)).split(sep).join("/");
const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : undefined);
const protectedPath = /(?:^|\/)(?:__tests__|tests?|node_modules|dist)(?:\/|$)|\.(?:test|spec)\./;

function affected(path) {
  if (protectedPath.test(path)) return [];
  if (
    path === "biome.json" ||
    path === "packages/core/scripts/format-files.ts" ||
    /^packages\/core\/src\/.*\.ts$/.test(path)
  )
    return runtimes;
  return runtimes.filter((name) => {
    const prefix = "packages/" + name + "/";
    if (!path.startsWith(prefix)) return false;
    const file = path.slice(prefix.length);
    return (
      file === "scripts/generate.ts" ||
      (name === "react" && /^src\/(?:ai\/)?headless\/.*\.tsx?$/.test(file)) ||
      /^src\/(?:components\/)?fragments\/.*\.tsx?$/.test(file) ||
      (name === "elements" && /^scripts\/(?:examples|markup|visual)\.ts$/.test(file))
    );
  });
}

function collect(name, stats) {
  return new Promise((accept, reject) => {
    const child = fork(join(root, "packages", name, "scripts/generate.ts"), ["--collect"], {
      cwd: root,
      execArgv: ["--import", "tsx"],
      silent: true,
    });
    const changes = [];
    let log = "";
    const append = (chunk) => {
      log = (log + chunk).slice(-4000);
    };
    child.stdout.on("data", append);
    child.stderr.on("data", append);
    child.on("message", (change) => {
      if ("formatted" in change) stats[name] = change;
      else changes.push({ ...change, name });
    });
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? accept(changes) : reject(new Error(name + " generator failed\n" + log)),
    );
  });
}

function publish(changes, dry) {
  const pending = [],
    applied = [];
  try {
    for (const change of changes) {
      const { path, current, name, text } = change;
      const file = pathOf(path);
      if (
        !file.startsWith("packages/" + name + "/") ||
        protectedPath.test(file) ||
        typeof text !== "string"
      )
        throw new Error("Unexpected output " + file);
      if (current !== undefined) {
        const [, line, ...body] = current.split("\n");
        const stamp = line?.match(/@generated ([a-f0-9]{16})/)?.[1];
        if (
          stamp &&
          stamp !== createHash("sha256").update(body.join("\n")).digest("hex").slice(0, 16)
        )
          throw new Error("Local edit in " + file);
      }
      if (dry) continue;
      mkdirSync(dirname(path), { recursive: true });
      const temp = path + "." + randomUUID() + ".tmp";
      pending.push({ ...change, temp });
      writeFileSync(temp, text, { flag: "wx" });
    }
    for (const change of pending) {
      if (read(change.path) !== change.current)
        throw new Error("Output changed during generation: " + pathOf(change.path));
      renameSync(change.temp, change.path);
      applied.push(change);
    }
  } catch (error) {
    for (const { path, current, text } of applied.reverse()) {
      if (read(path) !== text) continue;
      if (current === undefined) rmSync(path);
      else writeFileSync(path, current);
    }
    throw error;
  } finally {
    for (const { temp } of pending) rmSync(temp, { force: true });
  }
}

const args = process.argv.slice(2);
const plan = args.includes("--plan"),
  dry = args.includes("--dry-run");
const inputs = args.filter((arg) => !["--plan", "--dry-run", "--once"].includes(arg));
async function run(paths, isStale = () => false) {
  const started = Date.now();
  const selected = [...new Set(paths.flatMap(affected))];
  const summary = { inputs: paths, runtimes: selected, format: {} };
  if (plan || !selected.length) {
    console.log(JSON.stringify(summary));
    return;
  }
  const results = await Promise.allSettled(selected.map((name) => collect(name, summary.format)));
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length) throw new Error(failures.map((result) => result.reason.message).join("\n"));
  const changes = results.flatMap((result) => result.value);
  if (isStale()) return;
  publish(changes, dry);
  const files = changes.map((change) => pathOf(change.path));
  console.log(
    JSON.stringify({
      ...summary,
      dry,
      files,
      directories: [...new Set(files.map(dirname))],
      ms: Date.now() - started,
    }),
  );
}

if (plan || inputs.length || args.includes("--once")) {
  if (!inputs.length) throw new Error("Specify the changed blueprint or generator path");
  await run(inputs.map(pathOf));
} else {
  const queued = new Set();
  const failed = new Set();
  let active = false,
    timer;
  function enqueue(path) {
    if (!affected(path).length) return;
    queued.add(path);
    clearTimeout(timer);
    timer = setTimeout(flush, 180);
  }
  async function flush() {
    if (active || !queued.size) return;
    active = true;
    const paths = [...new Set([...failed, ...queued])];
    failed.clear();
    queued.clear();
    try {
      await run(paths, () => queued.size > 0);
    } catch (error) {
      for (const path of paths) failed.add(path);
      console.error(error.message);
    } finally {
      active = false;
      if (queued.size) {
        for (const path of paths) queued.add(path);
        clearTimeout(timer);
        timer = setTimeout(flush, 180);
      }
    }
  }
  for (const folder of [
    "packages/core/src",
    "packages/core/scripts",
    ...runtimes.flatMap((name) => ["packages/" + name + "/scripts", "packages/" + name + "/src"]),
  ]) {
    const dir = join(root, folder);
    watch(dir, { recursive: true }, (_, file) => {
      if (file) enqueue(pathOf(join(dir, file)));
    });
  }
  watch(root, (_, file) => {
    if (file === "biome.json") enqueue(file);
  });
  console.log("Watching Core and runtime generator inputs. Ctrl+C to stop.");
}
