#!/usr/bin/env node
// Runs Playwright under a clock that sits outside the test run, and leaves no process behind.
//
// Playwright's own timeouts end a test that takes too long, but nothing ends a run whose web
// server never answers, whose hook, teardown or report never finishes, or whose runner was killed
// from outside: the runner, its workers, the web server (`serve.mjs`, `next dev`) and the browsers
// then stay on the machine, and on Windows nothing ends them when the shell that started them
// goes. This guard watches the run from outside and ends the whole process tree when
//   - nothing has moved for --stall seconds (default 300): no test began or finished, the run did
//     not begin or end; or
//   - the run has lasted --limit seconds (default 18000).
// It then prints one line of JSON naming the projects, the tests that were running, how many had
// finished and why it stopped the run, and exits 124. Otherwise it exits with Playwright's code.
// The line goes to stderr, as vitest-guard's does: standard output stays Playwright's own, so
// `--list --reporter=json` (scripts/browser-affected.mjs) still parses.
//
//   node scripts/playwright-guard.mjs [--limit=18000] [--stall=300] [--log=<file>] [playwright test args…]
//
// Run from the package directory (as the packages' scripts do); a leading `test` is dropped.
// `--log=<file>` appends a JSON line per step — the guard's, the runner's and the sentinel's PIDs,
// every PID recorded and every PID ended — for checking afterwards, by PID, that nothing is left.
//
// THE DEFAULTS never stop a run that works. The stall: the web server may take 120 s to answer
// (both configs' `webServer.timeout`), a test 60 s (browser-tests' `timeout`; the docs' 30 s), and
// between two finished tests of a working run there are seconds — 300 s is that worst case with
// room. The limit: the full browser tests take 55–58 minutes here (ten projects, 12 workers); CI
// runs eight of them on 4 workers, about three times slower. Five hours is above both and below
// GitHub Actions' six-hour job limit, so on CI too the run ends with this line, not silently.
//
// `--list`, `--ui` and `--debug` finish no test (a list, a person at the controls): there is no
// stall, only the limit — 600 s for `--list` (a list of all 14,600 tests takes well under a
// minute), the default otherwise — unless --limit is given.
//
// PROGRESS comes from `lib/playwright-progress-reporter.mjs`, which writes one line per event to a
// scratch file; a module written next to that file extends it with the file's path (no variable
// of ours reaches the workers or the web server). It is loaded through PW_TEST_REPORTER: Playwright adds that reporter to whatever
// reporter list is in force, so the three cases need nothing each — no `--reporter` (the config's
// reporters stay), `--reporter=dot`, `--reporter=json` (the list given replaces the config's, as
// always, and ours is added to it). Ours prints nothing. Rewriting `--reporter=` instead would
// lose the config's reporter options (`html` with `open: "never"`), and adding it to the configs
// would not survive a `--reporter=`. If a Playwright version dropped PW_TEST_REPORTER, every run
// would stop at the stall with `"reporter": "never loaded"`: that is what the field is for.
//
// NO PROCESS IS LEFT BEHIND, by PID only (`lib/process-tree.mjs`): every few seconds the runner's
// descendants are recorded with their creation times; when the run ends, however it ends, every
// recorded process still alive with the same creation time is ended, orphans included. A server
// that `reuseExistingServer` found already running was not started by this run, is not in the
// tree and is left alone. A detached sentinel holds the same record and does the same when this
// guard is killed outright (`taskkill /F`, SIGKILL); SIGINT, SIGTERM and SIGHUP are handled here.
// On Linux and macOS the runner gets its own process group, ended as a whole first; the record
// still covers what left the group (Playwright starts each browser in a group of its own).
import { spawn } from "node:child_process";
import {
  closeSync,
  fstatSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fullRunGate } from "./full-run-gate.mjs";
import { log, watchTree } from "./lib/process-tree.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const windows = process.platform === "win32";

// The full browser run (the browser-tests package with nothing narrowing it) is a milestone gate:
// in an agent session outside CI it is refused by scripts/full-run-gate.mjs. Any narrowing
// argument, `--list`, `--ui` or `--debug` makes the call not a full run. Options that take a value
// as a separate word are skipped so that value is not mistaken for a file.
const NARROWING =
  /^(?:--project|-g|--grep|--grep-invert|--last-failed|--only-changed|--shard|--tag|--test-list|--test-list-invert|--list|--ui|--ui-host|--ui-port|--debug)(?:=|$)/;
const TAKES_VALUE =
  /^(?:--workers|-j|--reporter|--timeout|--retries|--config|-c|--output|--repeat-each|--max-failures|--trace|--global-timeout|--tsconfig)$/;
function isFullBrowserRun(args) {
  let name;
  try {
    name = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).name;
  } catch {
    return false;
  }
  if (name !== "@weiui/browser-tests") return false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (NARROWING.test(arg)) return false;
    if (TAKES_VALUE.test(arg)) i++;
    else if (!arg.startsWith("-")) return false;
  }
  return true;
}

let limit;
let stall = 300;
let logFile = "";
const rest = [];
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--limit=")) limit = Number(arg.slice(8));
  else if (arg.startsWith("--stall=")) stall = Number(arg.slice(8));
  else if (arg.startsWith("--log=")) logFile = arg.slice(6);
  else rest.push(arg);
}
if (rest[0] === "test") rest.shift();
const listing = rest.includes("--list");
const watched = !rest.some((arg) => /^--(?:list|ui|ui-host|ui-port|debug)(?:=|$)/.test(arg));
limit ??= listing ? 600 : 18000;
if (isFullBrowserRun(rest)) fullRunGate("test:browser");
if (!(limit > 0) || !(stall > 0)) {
  console.error("playwright-guard: --limit and --stall take a number of seconds");
  process.exit(2);
}

function playwrightCli() {
  const require = createRequire(join(process.cwd(), "package.json"));
  return join(dirname(require.resolve("@playwright/test/package.json")), "cli.js");
}

const scratch = mkdtempSync(join(tmpdir(), "wui-playwright-"));
const progress = join(scratch, "progress.jsonl");
const reporter = join(scratch, "progress-reporter.mjs");
const base = pathToFileURL(join(here, "lib", "playwright-progress-reporter.mjs")).href;
writeFileSync(
  reporter,
  `import Progress from ${JSON.stringify(base)};\nexport default class extends Progress {\n  constructor() {\n    super(${JSON.stringify(progress)});\n  }\n}\n`,
);
const started = Date.now();
const child = spawn(process.execPath, [playwrightCli(), "test", ...rest], {
  stdio: "inherit",
  detached: !windows,
  env: {
    ...process.env,
    PW_TEST_REPORTER: reporter,
  },
});
const tree = watchTree(child.pid, { label: "playwright", remove: [scratch], logFile });
log(logFile, "playwright", { event: "start", child: child.pid, args: rest });

// What the reporter has said so far, read a piece at a time.
const run = { loaded: false, began: false, ended: false, total: null, projects: [], finished: 0 };
const failed = new Set(["failed", "timedOut", "interrupted"]);
let failures = 0;
const running = new Map();
let offset = 0;
let pending = Buffer.alloc(0);
let moved = started;

function apply(event) {
  if (event.event === "loaded") run.loaded = true;
  else if (event.event === "begin")
    Object.assign(run, { began: true, total: event.total, projects: event.projects });
  else if (event.event === "test-begin") running.set(event.id, event);
  else if (event.event === "test-end") {
    running.delete(event.id);
    run.finished++;
    if (failed.has(event.status)) failures++;
  } else if (event.event === "end") run.ended = true;
}

function readProgress() {
  let fd;
  try {
    fd = openSync(progress, "r");
  } catch {
    return;
  }
  try {
    const size = fstatSync(fd).size;
    if (size <= offset) return;
    const chunk = Buffer.alloc(size - offset);
    offset += readSync(fd, chunk, 0, chunk.length, offset);
    pending = Buffer.concat([pending, chunk]);
  } finally {
    closeSync(fd);
  }
  const end = pending.lastIndexOf(10);
  if (end < 0) return;
  const lines = pending.subarray(0, end).toString("utf8").split("\n");
  pending = pending.subarray(end + 1);
  for (const line of lines) if (line) apply(JSON.parse(line));
  moved = Date.now();
}

function phase() {
  if (!run.loaded) return "before Playwright loaded its reporters";
  if (!run.began) return "before the run began: the config, the web server, loading the tests";
  if (run.ended) return "after the run ended: the reports, the exit";
  if (run.finished === 0 && running.size === 0) return "before the first test began";
  return "running tests";
}

/** Ends the run's processes now: its own group on POSIX first, then everything recorded. */
function endRun() {
  if (!windows)
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  tree.sweep();
}

let hung = false;
const watch = setInterval(() => {
  readProgress();
  const now = Date.now();
  const overLimit = now - started > limit * 1000;
  const stalled = watched && now - moved > stall * 1000;
  if (!overLimit && !stalled) return;

  hung = true;
  clearInterval(watch);
  endRun();
  console.error(
    JSON.stringify({
      guard: "playwright",
      result: "hung",
      reason: overLimit ? `run exceeded ${limit}s` : `nothing moved for ${stall}s`,
      seconds: Math.round((now - started) / 1000),
      phase: phase(),
      projects: run.projects,
      finished: run.finished,
      failed: failures,
      total: run.total,
      running: [...running.values()].slice(0, 40).map((test) => ({
        project: test.project,
        file: test.file,
        title: test.title,
        seconds: Math.round((now - test.at) / 1000),
      })),
      reporter: run.loaded ? "loaded" : "never loaded",
      hint: "Playwright ends a slow test itself, so the runner, the web server, a hook or the teardown hangs: see phase and running; run only those with -g and --stall=60. Do not rerun as it was or raise the limits.",
    }),
  );
}, 1000);

function finish(code) {
  clearInterval(watch);
  const left = tree.close();
  rmSync(scratch, { recursive: true, force: true });
  if (!hung && left.length > 0)
    console.error(
      JSON.stringify({ guard: "playwright", result: "leftover-processes", ended: left }),
    );
  process.exit(hung ? 124 : code);
}

child.on("error", (error) => {
  console.error(`playwright-guard: ${error.message}`);
  finish(1);
});
child.on("exit", (code, signal) => finish(code ?? (signal ? 1 : 0)));

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    clearInterval(watch);
    endRun();
    tree.close();
    rmSync(scratch, { recursive: true, force: true });
    process.exit(130);
  });
}
