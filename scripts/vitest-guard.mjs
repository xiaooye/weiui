#!/usr/bin/env node
// Runs Vitest under a clock that sits outside the test process.
//
// Vitest's own timeouts are timers inside the worker: a synchronous endless
// loop never yields, so they never fire, the worker spins forever, and on
// Windows it outlives the shell that started it. This guard watches the run
// from outside and ends the whole process tree when
//   - no test case or file has finished for --stall seconds (default 120), or
//   - the run has lasted --limit seconds (default 900).
// It then prints one line of JSON naming the files that were running, and
// exits 124. After every run, hung or not, it ends workers left behind.
//
//   node scripts/vitest-guard.mjs [--limit=900] [--stall=120] [vitest args…]
//
// Run from the package directory (as the package's `test` script does).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const windows = process.platform === "win32";

let limit = 900;
let stall = 120;
const rest = [];
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--limit=")) limit = Number(arg.slice(8));
  else if (arg.startsWith("--stall=")) stall = Number(arg.slice(8));
  else rest.push(arg);
}
if (rest[0] === "run") rest.shift();
if (!(limit > 0) || !(stall > 0)) {
  console.error("vitest-guard: --limit and --stall take a number of seconds");
  process.exit(2);
}

function vitestEntry() {
  const require = createRequire(join(process.cwd(), "package.json"));
  let dir = dirname(require.resolve("vitest"));
  while (!existsSync(join(dir, "vitest.mjs"))) {
    const up = dirname(dir);
    if (up === dir) throw new Error("vitest-guard: vitest.mjs not found");
    dir = up;
  }
  return join(dir, "vitest.mjs");
}

const scratch = mkdtempSync(join(tmpdir(), "wui-vitest-"));
const progress = join(scratch, "progress.jsonl");
const reporter = pathToFileURL(join(here, "lib", "vitest-progress-reporter.mjs")).href;
const reporters = rest.some((arg) => arg.startsWith("--reporter")) ? [] : ["--reporter=default"];

const child = spawn(
  process.execPath,
  [vitestEntry(), "run", ...rest, ...reporters, `--reporter=${reporter}`],
  {
    stdio: "inherit",
    detached: !windows,
    env: { ...process.env, WUI_VITEST_PROGRESS: progress },
  },
);

function events() {
  if (!existsSync(progress)) return [];
  return readFileSync(progress, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function killTree() {
  if (windows) {
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }
}

/** Workers whose parent was this run and that are still alive: end them. */
function sweep() {
  if (!windows) {
    try {
      process.kill(-child.pid, "SIGKILL");
      return 1;
    } catch {
      return 0;
    }
  }
  const found = spawnSync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      `Get-CimInstance Win32_Process -Filter "ParentProcessId=${child.pid}" | ForEach-Object { $_.ProcessId }`,
    ],
    { encoding: "utf8" },
  );
  const pids = (found.stdout ?? "").split(/\s+/).filter(Boolean);
  for (const pid of pids) {
    spawnSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore" });
  }
  return pids.length;
}

const started = Date.now();
let seen = 0;
let moved = started;
let hung = false;

const watch = setInterval(() => {
  const now = Date.now();
  const all = events();
  if (all.length !== seen) {
    seen = all.length;
    moved = now;
  }
  const overLimit = now - started > limit * 1000;
  const stalled = now - moved > stall * 1000;
  if (!overLimit && !stalled) return;

  hung = true;
  clearInterval(watch);
  const running = new Map();
  for (const { event, id, at } of all) {
    if (event === "start") running.set(id, at);
    if (event === "end") running.delete(id);
  }
  killTree();
  console.error(
    JSON.stringify({
      guard: "vitest",
      result: "hung",
      reason: overLimit ? `run exceeded ${limit}s` : `nothing finished for ${stall}s`,
      seconds: Math.round((now - started) / 1000),
      running: [...running].map(([id, at]) => ({
        file: relative(process.cwd(), id).replaceAll("\\", "/"),
        seconds: Math.round((now - at) / 1000),
      })),
      hint: "a file listed here most likely loops synchronously; run it alone with --stall=30",
    }),
  );
}, 1000);

child.on("exit", (code, signal) => {
  clearInterval(watch);
  const left = sweep();
  rmSync(scratch, { recursive: true, force: true });
  if (hung) process.exit(124);
  if (left > 0) {
    console.error(JSON.stringify({ guard: "vitest", result: "leftover-workers", ended: left }));
    process.exit(code === 0 ? 125 : (code ?? 1));
  }
  process.exit(code ?? (signal ? 1 : 0));
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    killTree();
    process.exit(130);
  });
}
