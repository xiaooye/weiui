#!/usr/bin/env node
// "I changed these files: what do I run before the commit?" — answered and run.
//
//   pnpm check:changed                  plan, then run what the change can affect
//   pnpm check:changed --plan [--json]  only the plan (`plan` works too); --json: one line
//   options: --base <ref>   changes since <ref> (default HEAD), plus uncommitted and untracked
//            --files a,b    these files instead of asking git
//            --bail         stop at the first failure (default: finish the unrelated steps)
//            --no-browser   leave the browser tests out of the run
//            --browser-grep <re>   when the browser plan is the whole suite: run only the
//                           chromium, webkit and chromium-touch projects, `-g <re>`
//
// The plan is `verify`'s 20 steps, each judged against the changed files with the table in
// scripts/lib/checks.mjs: what each step reads, and for build / typecheck / test which packages
// (turbo.json's inputs and the workspace dependency graph). It says for every step why it runs —
// which changed files reach it — or why not. It is not a full run: it never goes through
// scripts/full-run-gate.mjs, and the full browser run is never started from here.
//
// Running: the steps that need no build run first, three at a time; then `turbo run build` for
// the affected packages and what the planned checks read; `typecheck`; `test` (two packages at a
// time, as the root `test` script); then the checks that read build output, one at a time (the
// tarball checks share packages/ui's dist and scratch projects). Then the browser plan from
// scripts/browser-affected.mjs, when it is bounded. Every step prints one line with its time; a
// table at the end says what ran (passed, failed, how much came from turbo's cache), what did not
// and why. Exit 1 when a step failed, 2 on a usage error.
import { spawn } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { changedFiles, fileList } from "./lib/changed-files.mjs";
import { loadContext, planChecks, ROOT } from "./lib/checks.mjs";
import { watchTree } from "./lib/process-tree.mjs";

/** The bounded stand-in for a full browser run: three engines / environments, one pattern. */
const BOUNDED_PROJECTS = ["chromium", "webkit", "chromium-touch"];
const PARALLEL = 3;
/** A browser plan above this share of the suite is not run without a scope (`--browser-grep`). */
const WHOLE_SHARE = 0.5;

function parseArgs(argv) {
  const options = { mode: "run", base: "HEAD" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
      if (next === undefined) throw new Error(`${arg} takes a value`);
      return next;
    };
    if (arg === "plan" || arg === "--plan") options.mode = "plan";
    else if (arg === "run") options.mode = "run";
    else if (arg === "--json") options.json = true;
    else if (arg === "--bail") options.bail = true;
    else if (arg === "--no-browser") options.noBrowser = true;
    else if (arg.startsWith("--browser-grep")) options.browserGrep = value();
    else if (arg.startsWith("--base")) options.base = value();
    else if (arg.startsWith("--files")) options.files = fileList(value());
    else throw new Error(`unknown argument ${arg}`);
  }
  return options;
}

// ───────────────────────────── running a command ─────────────────────────────

/** pnpm as it started this script (`npx pnpm@… check:changed` leaves no pnpm on PATH). */
const pnpmEntry = { ...process.env }.npm_execpath ?? "";
const PNPM = /pnpm/i.test(pnpmEntry)
  ? { command: process.execPath, prefix: [pnpmEntry], shell: false }
  : { command: "pnpm", prefix: [], shell: process.platform === "win32" };

/** Runs `command args`; resolves to `{ code, output }` (the last lines of both streams). */
function execute(command, args, { inherit = false, shell = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env: process.env,
      shell,
      stdio: inherit ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    // Ended by PID with everything it started, even when this script is killed.
    const tree = watchTree(child.pid, { label: "check-changed" });
    let output = "";
    const keep = (chunk) => {
      output = (output + chunk).slice(-200_000);
    };
    child.stdout?.on("data", keep);
    child.stderr?.on("data", keep);
    child.on("error", (error) => {
      tree.close();
      resolve({ code: 1, output: String(error) });
    });
    child.on("close", (code) => {
      tree.close();
      resolve({ code: code ?? 1, output });
    });
  });
}

const pnpm = (args, options) =>
  execute(PNPM.command, [...PNPM.prefix, ...args], { ...options, shell: PNPM.shell });

const seconds = (since) => Math.round((Date.now() - since) / 100) / 10;
const clock = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m${Math.floor(s % 60)}s`);

// ───────────────────────────── the browser plan ─────────────────────────────

/** scripts/browser-affected.mjs's plan for the same change, summarised for this plan. */
async function browserPlan(plan, options) {
  if (!plan.browserRelevant)
    return {
      planned: false,
      why: "no changed file is under packages/ (browser-affected.mjs, rule 1)",
    };
  const source = options.files ? ["--files", options.files.join(",")] : ["--base", options.base];
  if (!options.json) console.error("Planning the browser tests (playwright --list)…");
  const { code, output } = await execute(process.execPath, [
    join(ROOT, "scripts", "browser-affected.mjs"),
    "plan",
    "--json",
    ...source,
  ]);
  const line = output
    .split("\n")
    .reverse()
    .find((each) => each.startsWith("{"));
  if (code !== 0 || line === undefined)
    return {
      planned: true,
      run: false,
      error: `browser-affected.mjs plan failed (exit ${code}): ${output.trim().split("\n").slice(-3).join(" | ")}`,
      why: "the browser plan could not be made; run `pnpm test:browser:plan` to see why",
    };
  const browser = JSON.parse(line);
  if (browser.projects.length === 0)
    return { planned: false, why: "browser-affected.mjs: no browser test is affected" };
  // More than half the suite is a milestone run too: the same treatment as the whole of it.
  const whole = browser.full || browser.total.share > WHOLE_SHARE;
  const summary = {
    planned: true,
    full: whole,
    suiteFull: browser.full,
    projects: browser.projects.map(({ project, tests, of, full }) => ({
      project,
      tests,
      of,
      full,
    })),
    total: browser.total,
    fullReasons: browser.fullReasons,
    source,
  };
  if (!whole)
    return {
      ...summary,
      run: !options.noBrowser,
      command: `pnpm test:browser:affected ${source.join(" ")}`,
      why: options.noBrowser ? "left out (--no-browser)" : "the projects the change can affect",
    };
  const projects = BOUNDED_PROJECTS.filter((name) =>
    browser.projects.some((each) => each.project === name),
  );
  const bounded = `node scripts/browser-affected.mjs run ${source.join(" ")} --project ${projects.join(",")} -- -g "<pattern>"`;
  return {
    ...summary,
    run: Boolean(options.browserGrep) && !options.noBrowser,
    boundedProjects: projects,
    command: options.browserGrep ? bounded.replace("<pattern>", options.browserGrep) : bounded,
    why: options.browserGrep
      ? `the plan is ${browser.full ? "the whole browser suite" : "more than half of the browser suite"}; bounded to ${projects.join(", ")} with -g ${options.browserGrep} (it replaces the plan's grep)`
      : `the plan is ${browser.full ? "the whole browser suite (a shared file changed)" : "more than half of the browser suite"}, a milestone-sized run never started from here: give a scope with --browser-grep <pattern> (e.g. the component names you changed) or run one project of it yourself`,
  };
}

// ───────────────────────────── printing ─────────────────────────────

function printPlan(plan, browser) {
  const lines = [];
  lines.push(
    `check:changed — ${plan.changed.length} changed file(s)${plan.base ? ` (since ${plan.base}, with uncommitted and untracked)` : " (--files)"}`,
  );
  if (plan.ignored.length > 0) lines.push(`  ${plan.ignored.length} build-output file(s) ignored`);
  if (plan.everything || plan.global.length > 0)
    lines.push(
      "",
      `!!! 全部检查 — this change affects every check: ${plan.global.join(", ") || "every step is reached"}. What follows is the affected scope, not a precaution. The browser tests still never run in full from here.`,
    );
  const run = plan.steps.filter((step) => step.run);
  const skipped = plan.steps.filter((step) => !step.run);
  lines.push("", `Run (${run.length} of ${plan.steps.length}):`);
  for (const step of run) {
    if (step.turbo) {
      const names = step.packages.map((pkg) => pkg.name);
      lines.push(
        `  ${step.name.padEnd(18)} ${step.whole ? "every package" : `${names.length}: ${names.join(", ")}`}`,
      );
      for (const pkg of step.packages.slice(0, 4)) lines.push(`      ${pkg.name} ← ${pkg.because}`);
      if (step.packages.length > 4) lines.push(`      … ${step.packages.length - 4} more`);
      continue;
    }
    const [first, ...rest] = step.reasons;
    lines.push(
      `  ${step.name.padEnd(18)} ${first.file} — ${first.why}${rest.length > 0 ? ` (+${rest.length} more)` : ""}`,
    );
  }
  lines.push("", `Not run (${skipped.length}):`);
  for (const step of skipped) lines.push(`  ${step.name.padEnd(18)} ${step.why}`);
  lines.push("", `Browser: ${browserLine(browser)}`);
  if (browser.planned && browser.projects)
    for (const each of browser.projects)
      lines.push(`  ${each.project.padEnd(24)} ${String(each.tests).padStart(5)} / ${each.of}`);
  if (browser.command) lines.push(`  command: ${browser.command}`);
  lines.push(
    `Docs end-to-end: ${plan.docsE2e.planned ? `listed, not run — ${plan.docsE2e.why}\n  command: ${plan.docsE2e.command}` : plan.docsE2e.why}`,
  );
  console.log(lines.join("\n"));
}

function browserLine(browser) {
  if (!browser.planned) return `nothing to run — ${browser.why}`;
  if (browser.error) return `${browser.error}; ${browser.why}`;
  const size = browser.total
    ? `${browser.total.tests} of ${browser.total.of} tests, about ${browser.total.estimatedMinutes} min`
    : "";
  if (browser.full)
    return `WHOLE SUITE (${size}) — ${browser.run ? "bounded run" : "not run"}: ${browser.why}`;
  return `${size} — ${browser.why}`;
}

// ───────────────────────────── running the plan ─────────────────────────────

async function runPlan(plan, browser, options) {
  const started = Date.now();
  const results = new Map();
  let failed = false;
  const report = (result) => {
    results.set(result.name, result);
    const status = { passed: "PASS", failed: "FAIL", skipped: "SKIP" }[result.status];
    const cache = result.cached ? `  cache ${result.cached}` : "";
    console.log(
      `${status}  ${result.name.padEnd(18)} ${clock(result.seconds)}${cache}${result.note ? `  ${result.note}` : ""}`,
    );
    if (result.status === "failed" && result.output)
      console.log(
        result.output
          .trimEnd()
          .split("\n")
          .slice(-40)
          .map((line) => `      │ ${line}`)
          .join("\n"),
      );
  };
  const skip = (step, note) => report({ name: step.name, status: "skipped", seconds: 0, note });

  async function runOne(step) {
    if (failed && options.bail) return skip(step, "not started (--bail)");
    const since = Date.now();
    const { code, output } = await pnpm(step.argv);
    const result = {
      name: step.name,
      status: code === 0 ? "passed" : "failed",
      seconds: seconds(since),
    };
    if (step.turbo) {
      const cached = /Cached:\s+(\d+) cached, (\d+) total/.exec(output);
      if (cached)
        result.cached = `${cached[1]}/${cached[2]}${/FULL TURBO/.test(output) ? " FULL TURBO" : ""}`;
    }
    if (code !== 0) {
      failed = true;
      result.output = output;
      result.exitCode = code;
    }
    report(result);
    return result;
  }

  const run = plan.steps.filter((step) => step.run);
  const first = run.filter((step) => !step.turbo && !step.afterBuild);
  const turbo = (task) => run.find((step) => step.turbo === task);
  const after = run.filter((step) => !step.turbo && step.afterBuild);
  console.log(`\nRunning ${run.length} step(s).`);

  // 1. What needs no build, a few at a time.
  const queue = [...first];
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
      while (queue.length > 0) await runOne(queue.shift());
    }),
  );
  // 2-4. build, typecheck, test: one turbo run each (turbo runs the builds they depend on).
  const build = turbo("build");
  const buildFailed = build ? (await runOne(build)).status === "failed" : false;
  for (const task of ["typecheck", "test"]) {
    const step = turbo(task);
    if (!step) continue;
    if (buildFailed) skip(step, "build failed");
    else await runOne(step);
  }
  // 5. What reads build output, one at a time.
  for (const step of after) {
    if (step.needsBuild && buildFailed) skip(step, "build failed");
    else await runOne(step);
  }
  // 6. The browser tests, when the plan is bounded.
  let browserResult = null;
  if (browser.planned && browser.run && !(failed && options.bail)) {
    const since = Date.now();
    const args = [join(ROOT, "scripts", "browser-affected.mjs"), "run", ...browser.source];
    if (browser.full)
      args.push("--project", browser.boundedProjects.join(","), "--", "-g", options.browserGrep);
    console.log(`\nBrowser: ${browser.command}`);
    const { code } = await execute(process.execPath, args, { inherit: true });
    browserResult = {
      name: "browser",
      status: code === 0 ? "passed" : "failed",
      seconds: seconds(since),
      exitCode: code,
    };
    if (code !== 0) failed = true;
    report(browserResult);
  }

  const total = seconds(started);
  console.log(`\nSummary — check:changed, ${clock(total)}:`);
  for (const step of plan.steps) {
    const result = results.get(step.name);
    if (result)
      console.log(
        `  ${{ passed: "PASS", failed: "FAIL", skipped: "SKIP" }[result.status].padEnd(5)} ${step.name.padEnd(18)} ${clock(result.seconds).padStart(7)}${result.cached ? `  cached ${result.cached}` : ""}${result.note ? `  ${result.note}` : ""}`,
      );
    else
      console.log(
        `  ${"—".padEnd(5)} ${step.name.padEnd(18)} ${"".padStart(7)}  not run: ${step.why}`,
      );
  }
  console.log(
    `  ${(browserResult ? { passed: "PASS", failed: "FAIL" }[browserResult.status] : "—").padEnd(5)} ${"browser".padEnd(18)} ${browserResult ? clock(browserResult.seconds).padStart(7) : "".padStart(7)}  ${browserLine(browser)}`,
  );
  console.log(
    `  ${"—".padEnd(5)} ${"docs e2e".padEnd(18)} ${"".padStart(7)}  ${plan.docsE2e.planned ? `listed, not run (needs the site running): ${plan.docsE2e.command}` : plan.docsE2e.why}`,
  );
  const ok = !failed;
  if (options.json)
    console.log(
      JSON.stringify({
        ok,
        seconds: total,
        results: [...results.values()].map(({ output, ...rest }) => rest),
        notRun: plan.steps.filter((step) => !step.run).map(({ name, why }) => ({ name, why })),
        browser: { ...browser, result: browserResult },
        docsE2e: plan.docsE2e,
      }),
    );
  return ok ? 0 : 1;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const files = options.files ?? changedFiles(options.base);
  const plan = planChecks(files, loadContext());
  plan.base = options.files ? null : options.base;
  if (plan.changed.length === 0) {
    const empty = { ...plan, browser: { planned: false, why: "nothing changed" } };
    if (options.json) console.log(JSON.stringify(empty));
    else console.log("check:changed — nothing changed: nothing to run.");
    return;
  }
  const browser = await browserPlan(plan, options);
  if (options.json && options.mode === "plan") console.log(JSON.stringify({ ...plan, browser }));
  else printPlan(plan, browser);
  if (options.mode !== "run") return;
  process.exitCode = await runPlan(plan, browser, options);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((error) => {
    console.error(`check-changed: ${error.message}`);
    process.exit(2);
  });
