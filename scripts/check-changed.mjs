#!/usr/bin/env node
// "I changed these files: what do I run before the commit?" — answered and run.
//
//   pnpm check:changed                  plan, then run what the change can affect
//   pnpm check:changed --plan [--json]  only the plan (`plan` works too); --json: one line
//   options: --base <ref>   changes since <ref> (default HEAD), plus uncommitted and untracked
//            --files a,b    these files instead of asking git
//            --bail         stop at the first failure (default: finish the unrelated steps)
//            --no-browser   leave the browser tests out of the run (not even listed)
//            --no-cache     run every planned step, even one that passed on the same inputs
//            --browser-grep <re>   when the browser plan is the whole suite: run only the
//                           chromium, webkit and chromium-touch projects, `-g <re>`
//
// The plan is `verify`'s steps, each judged against the changed files with the table in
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
//
// The script steps are cached (scripts/lib/check-cache.mjs): a step that passed on exactly the
// inputs the table gives it — the files it reads, its scripts, the builds it reads — is not run
// again; the line says `cache hit`, and a miss names the inputs that changed. Failures are never
// recorded. `--no-cache` runs them all. `pnpm verify` never uses this cache.
import { spawn } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { changedFiles, fileList, git, licenseManifests } from "./lib/changed-files.mjs";
import {
  buildKinds,
  cacheable,
  cacheKey,
  hashFile,
  lookup,
  outputFiles,
  repositoryFiles,
  settle,
  stepInputs,
  turboBuildHashes,
} from "./lib/check-cache.mjs";
import { CHECKS, loadContext, partName, planChecks, ROOT } from "./lib/checks.mjs";
import { dependencyImpact, dependencyKeys, installedGraph } from "./lib/dependency-impact.mjs";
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
    else if (arg === "--no-cache") options.noCache = true;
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
const PNPM =
  /pnpm/i.test(pnpmEntry) && /\.[cm]?js$/i.test(pnpmEntry)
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
function browserScope(plan, options) {
  if (!plan.browserRelevant)
    return {
      planned: false,
      why: "no change reaches a browser fixture",
    };
  // Left out: not even listed (the listing is a Playwright run of its own).
  if (options.noBrowser)
    return {
      planned: false,
      why: "left out (--no-browser); `pnpm test:browser:plan --json` lists what the change reaches",
    };
  return {
    planned: true,
    deferred: true,
    why: "browser selection deferred; `pnpm test:browser:plan --json` lists the affected tests",
  };
}

async function browserPlan(plan, options) {
  const scope = browserScope(plan, options);
  if (!scope.deferred) return scope;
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
  let browser;
  try {
    browser = JSON.parse(line);
  } catch (error) {
    return {
      planned: true,
      run: false,
      error: `invalid browser plan: ${error.message}`,
      why: "the browser plan could not be made",
    };
  }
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
  if (browser.deferred) return browser.why;
  if (browser.error) return `${browser.error}; ${browser.why}`;
  const size = browser.total
    ? `${browser.total.tests} of ${browser.total.of} tests, about ${browser.total.estimatedMinutes} min`
    : "";
  if (browser.full)
    return `WHOLE SUITE (${size}) — ${browser.run ? "bounded run" : "not run"}: ${browser.why}`;
  return `${size} — ${browser.why}`;
}

// ───────────────────────────── the cache ─────────────────────────────

/** Computes the inputs of the cacheable steps (scripts/lib/check-cache.mjs) for one run. */
function cacheInputs(context) {
  let files;
  let turboHashes;
  const byName = new Map(context.packages.map((pkg) => [pkg.name, pkg]));
  return {
    /**
     * `null` when the step is not cached. Call after the builds it reads are done. With `part`,
     * the inputs of that part of the step (`check:generated`'s runtimes).
     */
    inputs(name, part, refresh = false) {
      const step = CHECKS.find((each) => each.name === name);
      if (!step || !cacheable(step)) return null;
      const chosen = part && step.parts.find((each) => each.name === part);
      const check = chosen ? { ...chosen, name: partName(step, chosen) } : step;
      if (!files || refresh) files = repositoryFiles();
      const kinds = buildKinds(check.builtFrom ?? [], context);
      const builds = {};
      const turboNames = Object.keys(kinds).filter((each) => kinds[each].kind === "turbo");
      if (turboNames.length > 0 && !turboHashes) {
        // One dry run for every build a step reads; the build step has run by now.
        const all = buildKinds(
          [...new Set(CHECKS.flatMap((each) => each.builtFrom ?? []))],
          context,
        );
        turboHashes = turboBuildHashes(
          Object.keys(all).filter((each) => all[each].kind === "turbo"),
        );
      }
      for (const [pkg, kind] of Object.entries(kinds))
        builds[pkg] =
          kind.kind === "turbo"
            ? { kind: "turbo", hash: turboHashes[pkg] }
            : { kind: "files", files: outputFiles(byName.get(pkg), kind.outputs) };
      for (const pkg of turboNames) {
        const def = context.turbo.tasks[`${pkg}#build`] ?? context.turbo.tasks.build;
        builds[pkg].files = outputFiles(byName.get(pkg), def.outputs);
      }
      if (name === "evals:test") {
        const registry = context.turbo.tasks["@weiui/docs#build:registry"];
        builds["@weiui/cli"].files.push(
          ...outputFiles(byName.get("@weiui/docs"), registry.outputs),
        );
      }
      const memo = new Map();
      return stepInputs(check, {
        files,
        scriptFiles: context.scriptFiles[check.name] ?? [],
        dependencies: dependencyKeys(check, context.packages),
        builds,
        hash: (file) => {
          if (!memo.has(file)) memo.set(file, hashFile(file));
          return memo.get(file);
        },
        env: { ...process.env },
        node: `${process.version} ${process.platform} ${process.arch}`,
      });
    },
  };
}

/** The cache's word for a result: the summary column and the step line. */
function cacheText(result) {
  if (result.cache === "hit") return `cache hit (passed ${result.passedAt})`;
  if (result.cache !== "miss") return "";
  const ran = result.ran ? `; ran ${result.ran.join(", ")}, the rest from the cache` : "";
  if (result.ran && result.ran.length === Object.keys(result.parts).length)
    return `cache miss (${result.changedCount ?? "no earlier pass"}${result.changedInputs ? ` changed: ${result.changedInputs.slice(0, 3).join(", ")}` : ""})`;
  if (result.ran) return `cache partly hit${ran}`;
  if (result.changedInputs === undefined) return "cache miss (no earlier pass)";
  const shown = result.changedInputs.slice(0, 3).join(", ");
  const more = result.changedCount > 3 ? ` +${result.changedCount - 3}` : "";
  return `cache miss (${result.changedCount} changed: ${shown}${more})`;
}

// ───────────────────────────── running the plan ─────────────────────────────

async function runPlan(plan, browser, options, context) {
  const started = Date.now();
  const cache = options.noCache ? null : cacheInputs(context);
  const results = new Map();
  const startOrder = [];
  const running = new Set();
  const labels = { passed: "PASS", failed: "FAIL", skipped: "SKIP", cached: "CACHE" };
  let failed = false;
  let firstFailure = null;
  const launch = (name) => {
    startOrder.push({ name, seconds: seconds(started) });
    running.add(name);
  };
  const markFailure = (name) => {
    if (!failed)
      firstFailure = {
        name,
        seconds: seconds(started),
        alreadyRunning: [...running].filter((each) => each !== name),
      };
    failed = true;
  };
  const report = (result) => {
    running.delete(result.name);
    if (result.status === "failed") markFailure(result.name);
    results.set(result.name, result);
    const status = labels[result.status];
    const cached = result.cached ? `  cache ${result.cached}` : "";
    const scriptCache = cacheText(result) ? `  ${cacheText(result)}` : "";
    console.log(
      `${status}  ${result.name.padEnd(18)} ${clock(result.seconds)}${cached}${scriptCache}${result.note ? `  ${result.note}` : ""}`,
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
    return result;
  };
  const skip = (step, note) => report({ name: step.name, status: "skipped", seconds: 0, note });

  async function runOne(step) {
    if (failed && options.bail) return skip(step, "not started (--bail)");
    const since = Date.now();
    const parts = CHECKS.find((each) => each.name === step.name)?.parts;
    if (parts && cache) return report(await runParts(step, parts, since));
    const inputs = step.turbo || !cache ? null : cache.inputs(step.name);
    const key = inputs && cacheKey(inputs);
    const found = inputs && lookup(step.name, key, inputs);
    if (found?.hit) {
      const result = {
        name: step.name,
        status: "cached",
        seconds: seconds(since),
        cache: "hit",
        passedAt: found.pass.at,
        cacheKey: key.slice(0, 16),
      };
      report(result);
      return result;
    }
    launch(step.name);
    const { code, output } = await pnpm(step.argv);
    if (code !== 0) markFailure(step.name);
    const result = {
      name: step.name,
      status: code === 0 ? "passed" : "failed",
      seconds: seconds(since),
    };
    if (inputs) {
      result.cache = "miss";
      result.cacheKey = key.slice(0, 16);
      if (found.of) {
        result.changedCount = found.changed.length;
        result.changedInputs = found.changed.slice(0, 8);
        result.lastPass = found.of;
      }
      if (code === 0)
        result.recorded = settle({
          name: step.name,
          key,
          inputs,
          code,
          seconds: result.seconds,
          inputsAfter: cache.inputs(step.name, undefined, true),
        });
    } else if (!step.turbo) result.cache = options.noCache ? "off" : "not cached";
    if (step.turbo) {
      const cached = /Cached:\s+(\d+) cached, (\d+) total/.exec(output);
      if (cached) {
        result.cached = `${cached[1]}/${cached[2]}${/FULL TURBO/.test(output) ? " FULL TURBO" : ""}`;
        if (code === 0 && cached[1] === cached[2] && cached[2] !== "0") result.status = "cached";
      }
    }
    if (code !== 0) {
      result.output = output;
      result.exitCode = code;
    }
    report(result);
    return result;
  }

  /** A step made of parts: each part looked up on its own, the missed ones run together. */
  async function runParts(step, parts, since) {
    const looked = parts.map((part) => {
      const inputs = cache.inputs(step.name, part.name);
      const key = cacheKey(inputs);
      return {
        part: part.name,
        inputs,
        key,
        found: lookup(`${step.name}/${part.name}`, key, inputs),
      };
    });
    const missed = looked.filter((each) => !each.found.hit);
    const result = {
      name: step.name,
      status: missed.length === 0 ? "cached" : "passed",
      cache: missed.length === 0 ? "hit" : "miss",
    };
    result.parts = Object.fromEntries(
      looked.map(({ part, found }) => [
        part,
        found.hit
          ? { cache: "hit", passedAt: found.pass.at }
          : {
              cache: "miss",
              ...(found.of
                ? { changedCount: found.changed.length, changedInputs: found.changed.slice(0, 8) }
                : {}),
            },
      ]),
    );
    if (missed.length === 0) {
      result.passedAt = looked.map(({ found }) => found.pass.at).sort()[0];
      result.seconds = seconds(since);
      return result;
    }
    const changed = [...new Set(missed.flatMap(({ found }) => found.changed ?? []))];
    if (missed.some(({ found }) => found.of)) {
      result.changedCount = changed.length;
      result.changedInputs = changed.slice(0, 8);
    }
    result.ran = missed.map(({ part }) => part);
    launch(step.name);
    const { code, output } = await execute(process.execPath, [
      join(ROOT, "scripts", "check-generated.mjs"),
      ...result.ran,
    ]);
    if (code !== 0) markFailure(step.name);
    result.seconds = seconds(since);
    // Only a finished, successful batch can seed the cache.
    const passed = new Set([...output.matchAll(/^ok\s+(\S+)/gm)].map((match) => match[1]));
    for (const each of missed)
      if (code === 0 && passed.has(each.part))
        settle({
          name: `${step.name}/${each.part}`,
          key: each.key,
          inputs: each.inputs,
          code: 0,
          seconds: result.seconds,
          inputsAfter: cache.inputs(step.name, each.part, true),
        });
    if (code !== 0) {
      result.status = "failed";
      result.output = output;
      result.exitCode = code;
    }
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
  const browserStep = { name: "browser" };
  let browserResult;
  if (browser.deferred && failed && options.bail) {
    skip({ name: "browser-plan" }, "not started (--bail)");
    browserResult = skip(browserStep, "not started (--bail)");
  } else if (browser.deferred) {
    const since = Date.now();
    launch("browser-plan");
    browser = await browserPlan(plan, options);
    report({
      name: "browser-plan",
      status: browser.error ? "failed" : "passed",
      seconds: seconds(since),
      ...(browser.error ? { output: browser.error } : {}),
    });
  }
  if (!browserResult && browser.error) {
    browserResult = skip(browserStep, "browser planning failed");
  } else if (!browserResult && browser.planned && browser.run && !(failed && options.bail)) {
    const since = Date.now();
    const args = [join(ROOT, "scripts", "browser-affected.mjs"), "run", ...browser.source];
    if (browser.full)
      args.push("--project", browser.boundedProjects.join(","), "--", "-g", options.browserGrep);
    console.log(`\nBrowser: ${browser.command}`);
    launch("browser");
    const { code } = await execute(process.execPath, args, { inherit: true });
    browserResult = {
      name: "browser",
      status: code === 0 ? "passed" : "failed",
      seconds: seconds(since),
      exitCode: code,
    };
    report(browserResult);
  }
  browserResult ??= skip(
    browserStep,
    browser.planned && failed && options.bail ? "not started (--bail)" : browser.why,
  );

  const total = seconds(started);
  console.log(`\nSummary — check:changed, ${clock(total)}:`);
  for (const step of plan.steps) {
    const result = results.get(step.name);
    if (result)
      console.log(
        `  ${labels[result.status].padEnd(5)} ${step.name.padEnd(18)} ${clock(result.seconds).padStart(7)}${result.cached ? `  cached ${result.cached}` : ""}${cacheText(result) ? `  ${cacheText(result)}` : ""}${result.note ? `  ${result.note}` : ""}`,
      );
    else
      console.log(
        `  ${"—".padEnd(5)} ${step.name.padEnd(18)} ${"".padStart(7)}  not run: ${step.why}`,
      );
  }
  const planner = results.get("browser-plan");
  if (planner)
    console.log(
      `  ${labels[planner.status].padEnd(5)} ${"browser-plan".padEnd(18)} ${clock(planner.seconds).padStart(7)}  ${planner.note ?? browserLine(browser)}`,
    );
  console.log(
    `  ${labels[browserResult.status].padEnd(5)} ${"browser".padEnd(18)} ${clock(browserResult.seconds).padStart(7)}  ${browserResult.note ?? browserLine(browser)}`,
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
        startOrder,
        firstFailure,
        timeToFirstFailure: firstFailure?.seconds ?? null,
        results: [...results.values()].map(({ output, ...rest }) => rest),
        notRun: plan.steps.filter((step) => !step.run).map(({ name, why }) => ({ name, why })),
        browser: { ...browser, result: browserResult },
        docsE2e: plan.docsE2e,
      }),
    );
  return ok ? 0 : 1;
}

/**
 * For `--plan`: whether each planned script step would come from the cache. A step that reads a
 * build is decided after the build (`after build`); the others are looked up now.
 */
function predictCache(plan, context) {
  const cache = cacheInputs(context);
  for (const step of plan.steps) {
    if (!step.run || step.turbo) continue;
    const check = CHECKS.find((each) => each.name === step.name);
    if (!cacheable(check)) step.cache = "not cached";
    else if (check.builtFrom) step.cache = "after build";
    else if (check.parts) {
      step.parts = Object.fromEntries(
        check.parts.map((part) => {
          const inputs = cache.inputs(step.name, part.name);
          const found = lookup(partName(check, part), cacheKey(inputs), inputs);
          return [
            part.name,
            found.hit
              ? { cache: "hit" }
              : {
                  cache: "miss",
                  ...(found.of ? { changedInputs: found.changed.slice(0, 8) } : {}),
                },
          ];
        }),
      );
      const hits = Object.values(step.parts).filter((each) => each.cache === "hit").length;
      step.cache = hits === check.parts.length ? "hit" : hits === 0 ? "miss" : "partly hit";
    } else {
      const inputs = cache.inputs(step.name);
      const found = lookup(step.name, cacheKey(inputs), inputs);
      step.cache = found.hit ? "hit" : "miss";
      if (!found.hit && found.of) step.changedInputs = found.changed.slice(0, 8);
    }
  }
}

// Package-local cache declarations propagate through the build graph just
// like changes to the producer. Unknown packages, global settings, inputs,
// dependencies and missing history still require a whole-workspace plan.
function scopedBuildChanges(files, context, { base, explicit }) {
  if (explicit || !files.includes("turbo.json")) return;
  try {
    const ref = git("merge-base", base, "HEAD").trim();
    const before = JSON.parse(git("show", `${ref}:turbo.json`));
    const after = structuredClone(context.turbo);
    const changed = new Set();
    for (const pkg of context.packages) {
      const key = `${pkg.name}#build`;
      if (isDeepStrictEqual(before.tasks[key], after.tasks[key])) continue;
      const prior = before.tasks[key] ?? before.tasks.build;
      const current = after.tasks[key] ?? after.tasks.build;
      if (!prior || !current || !pkg.scripts?.build) return;
      const settings = ({ outputs, env, ...rest }) => rest;
      if (!isDeepStrictEqual(settings(prior), settings(current))) return;
      changed.add(key);
      delete before.tasks[key];
      delete after.tasks[key];
    }
    if (changed.size && isDeepStrictEqual(before, after)) return changed;
  } catch {
    // Keep the conservative global plan.
  }
}

/** Shared by the local CLI and the repository-only, read-only MCP server. */
export function filePlan(files, context = loadContext(), { base = "HEAD", explicit = true } = {}) {
  const range = { base, explicit };
  return planChecks(
    files,
    context,
    dependencyImpact(files, range),
    licenseManifests(files, range),
    scopedBuildChanges(files, context, range),
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const files = options.files ?? changedFiles(options.base);
  const context = loadContext();
  const plan = filePlan(files, context, { base: options.base, explicit: Boolean(options.files) });
  if (options.mode === "run" && plan.steps.some((step) => step.run && step.turbo)) {
    const graph = installedGraph();
    process.env.WEIUI_TOOLCHAIN = [
      process.version,
      process.platform,
      process.arch,
      process.env.npm_config_user_agent,
      graph.settings ?? graph.hash,
      graph.entries?.["."]?.hash,
    ].join("/");
    for (const pkg of context.packages) {
      const key = `WEIUI_DEPS_${pkg.dir.split("/")[1].replaceAll("-", "_").toUpperCase()}`;
      process.env[key] = cacheKey(
        dependencyKeys({ builtFrom: [pkg.name] }, context.packages, graph),
      );
    }
  }
  plan.base = options.files ? null : options.base;
  if (plan.changed.length === 0) {
    const empty = { ...plan, browser: { planned: false, why: "nothing changed" } };
    if (options.json) console.log(JSON.stringify(empty));
    else console.log("check:changed — nothing changed: nothing to run.");
    return;
  }
  const browser =
    options.mode === "plan" && plan.everything
      ? await browserPlan(plan, options)
      : browserScope(plan, options);
  if (options.mode === "plan" && !options.noCache) predictCache(plan, context);
  if (options.json && options.mode === "plan") console.log(JSON.stringify({ ...plan, browser }));
  else printPlan(plan, browser);
  if (options.mode !== "run") {
    if (browser.error) process.exitCode = 1;
    return;
  }
  process.exitCode = await runPlan(plan, browser, options, context);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((error) => {
    console.error(`check-changed: ${error.message}`);
    process.exit(2);
  });
