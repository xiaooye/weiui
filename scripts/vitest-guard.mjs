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
//   node scripts/vitest-guard.mjs [--limit=900] [--stall=120] [--json-out=<file>] [vitest args…]
//
// Outside CI, with no `--reporter` and no WUI_TEST_OUTPUT=human, the run prints what an agent
// reads (`lib/vitest-agent-reporter.mjs`): one line when it passes, one JSON line per failure.
//
// Run from the package directory (as the package's `test` script does).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setupFailureLine } from "./lib/vitest-agent-reporter.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repository = dirname(here);
const windows = process.platform === "win32";

let limit = 900;
let stall = 120;
let jsonOut;
const rest = [];
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--limit=")) limit = Number(arg.slice(8));
  else if (arg.startsWith("--stall=")) stall = Number(arg.slice(8));
  else if (arg.startsWith("--json-out=")) jsonOut = arg.slice(11);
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
// The agent reporter leaves its summary line here; the guard prints it once the exit code is known.
const state = join(scratch, "agent-state.json"); // beside `progress`: the reporter finds it there
const reporter = pathToFileURL(join(here, "lib", "vitest-progress-reporter.mjs")).href;
// What is printed: Vitest's own reporter in CI, when the run names a `--reporter`, or with
// WUI_TEST_OUTPUT=human; otherwise the agent's (`lib/vitest-agent-reporter.mjs`): one line for a
// run that passes, one JSON line per failure for one that fails. `--json-out=<file>` writes the
// agent's result to the file in every mode.
const agent = pathToFileURL(join(here, "lib", "vitest-agent-reporter.mjs")).href;
const named = rest.some((arg) => arg.startsWith("--reporter"));
const human = named || Boolean(process.env.CI) || process.env.WUI_TEST_OUTPUT === "human";
const reporters = [
  ...(named ? [] : human ? ["--reporter=default"] : []),
  ...(!human || jsonOut ? [`--reporter=${agent}`] : []),
];

const child = spawn(
  process.execPath,
  [vitestEntry(), "run", ...rest, ...reporters, `--reporter=${reporter}`],
  {
    // Outside human output the guard keeps the tail of stderr, for a failure before any test.
    stdio: ["inherit", "inherit", human ? "inherit" : "pipe"],
    detached: !windows,
    env: {
      ...process.env,
      WUI_VITEST_PROGRESS: progress,
      WUI_VITEST_AGENT_PRINT: human ? "0" : "1",
      ...(jsonOut ? { WUI_VITEST_JSON_OUT: resolve(jsonOut) } : {}),
    },
  },
);

let stderrTail = "";
child.stderr?.on("data", (chunk) => {
  process.stderr.write(chunk);
  stderrTail = `${stderrTail}${chunk}`.slice(-16384);
});

/**
 * What the agent's reporter left: a passing run's line is printed here, once the exit code is
 * known; a run that exits non-zero without the reporter having recorded a failure prints a
 * `"result":"failed"` line instead (a `globalSetup` that throws, a config that does not load).
 */
function reportExit(code) {
  if (human) return;
  const held = existsSync(state) ? readFileSync(state, "utf8") : undefined;
  if (code === 0) {
    if (held !== undefined) console.log(held);
    return;
  }
  // The reporter already printed its failures and its own "failed" line.
  if (held !== undefined && JSON.parse(held).result === "failed") return;
  const cwd = process.cwd();
  const packageDir = relative(repository, cwd).replaceAll("\\", "/") || ".";
  const manifest = join(cwd, "package.json");
  const line = setupFailureLine({
    packageName: existsSync(manifest)
      ? JSON.parse(readFileSync(manifest, "utf8")).name
      : packageDir,
    packageDir,
    code: code ?? 1,
    stderr: stderrTail,
    args: rest,
    reported: held,
  });
  console.error(line);
  if (jsonOut) writeFileSync(resolve(jsonOut), `${JSON.stringify(JSON.parse(line), null, 2)}\n`);
}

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

// A successful parent can exit just before its detached POSIX group drains.
// Probe only this run's group. The common case has no wait. A persistent
// group still goes through the same forced cleanup and failure path.
async function waitForGroupExit() {
  for (const ms of [10, 20, 40, 80, 150, 200, 250, 250]) {
    try {
      process.kill(-child.pid, 0);
    } catch (error) {
      if (error.code === "ESRCH") return true;
      return false;
    }
    await delay(ms);
  }
  return false;
}

/** Workers whose parent was this run and that are still alive: end them. */
function sweep() {
  if (!windows) {
    try {
      process.kill(-child.pid, "SIGKILL");
      return 1;
    } catch (error) {
      if (error.code === "ESRCH") return 0;
      console.error(JSON.stringify({ guard: "vitest", result: "cleanup-error", code: error.code }));
      return 1;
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

child.on("exit", async (code, signal) => {
  clearInterval(watch);
  const drained = !windows && !hung && code === 0 && (await waitForGroupExit());
  const left = drained ? 0 : sweep();
  if (hung) {
    rmSync(scratch, { recursive: true, force: true });
    process.exit(124);
  }
  // The last of stderr may still be on its way; a worker holding the pipe open cannot hold us.
  if (child.stderr && !child.stderr.readableEnded)
    await new Promise((done) => {
      child.stderr.once("end", done);
      setTimeout(done, 2000).unref();
    });
  reportExit(code);
  rmSync(scratch, { recursive: true, force: true });
  if (left > 0) {
    const details = windows ? { ended: left } : { processGroup: child.pid };
    console.error(JSON.stringify({ guard: "vitest", result: "leftover-workers", ...details }));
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
