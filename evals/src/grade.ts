#!/usr/bin/env tsx
/*
 * `pnpm evals:grade <task-id> <dir>`        grades the files in <dir> as the solution of one task
 * `pnpm evals:grade --run <run-dir> [--out <dir>]`   grades <run-dir>/<condition>/<task-id>/ for every task found
 *
 * Writes one JSON file per task and prints a summary table. No model is involved: the checks are
 * deterministic (see grader.ts). Needs the packages built (`pnpm build`).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { EVALS, requireBuilt } from "./paths.js";
import { summaryTable } from "./report.js";
import { loadTasks } from "./tasks.js";
import type { TaskResult } from "./types.js";

/** Grades one directory of solutions (`<dir>/<task-id>/`) or one solution, in one Vitest run. */
function runVitest(env: Record<string, string>): void {
  const vitest = join(
    dirname(createRequire(import.meta.url).resolve("vitest/package.json")),
    "vitest.mjs",
  );
  const result = spawnSync(
    process.execPath,
    [
      vitest,
      "run",
      "--root",
      EVALS,
      "--config",
      join(EVALS, "vitest.config.ts"),
      "--reporter",
      "dot",
      "src/grade-run.entry.ts",
    ],
    { env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "inherit"] },
  );
  if (result.status !== 0) throw new Error("the grader failed to run (see above)");
}

function readResults(dir: string): TaskResult[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as TaskResult);
}

function main(argv: string[]): void {
  requireBuilt();
  const flag = (name: string) => {
    const at = argv.indexOf(name);
    return at === -1 ? undefined : argv[at + 1];
  };
  const runDir = flag("--run");
  if (runDir) {
    const root = resolve(runDir);
    const ids = new Set(loadTasks().map((task) => task.id));
    // Either <run>/<task-id>/ (one condition) or <run>/<condition>/<task-id>/.
    const conditions = readdirSync(root).some((name) => ids.has(name))
      ? ["."]
      : readdirSync(root).filter((name) => statSync(join(root, name)).isDirectory());
    for (const condition of conditions) {
      const dir = join(root, condition);
      if (!readdirSync(dir).some((name) => ids.has(name))) continue;
      const out = flag("--out")
        ? resolve(flag("--out") as string, condition)
        : join(dir, "results");
      runVitest({
        EVAL_RUN_DIR: dir,
        EVAL_OUT: out,
        ...(flag("--tasks") ? { EVAL_TASKS: flag("--tasks") as string } : {}),
      });
      const results = readResults(out);
      const table = summaryTable(results);
      writeFileSync(join(out, "summary.txt"), `${table}\n`);
      console.log(`condition: ${condition}\n${table}\n`);
    }
    return;
  }
  const [id, dir] = argv.filter(
    (arg, index) => !arg.startsWith("--") && !argv[index - 1]?.startsWith("--"),
  );
  if (!id || !dir) {
    console.error(
      "usage: evals:grade <task-id> <dir> [--out <dir>]   |   evals:grade --run <run-dir> [--out <dir>] [--tasks a,b]",
    );
    process.exitCode = 2;
    return;
  }
  if (!loadTasks().some((task) => task.id === id))
    throw new Error(`No task "${id}". Tasks: evals/tasks/*.json`);
  if (!existsSync(dir)) throw new Error(`No directory ${dir}`);
  const out = resolve(flag("--out") ?? join(EVALS, ".grade", id));
  mkdirSync(out, { recursive: true });
  runVitest({ EVAL_SOLUTION_DIR: resolve(dir), EVAL_TASKS: id, EVAL_OUT: out });
  const [result] = readResults(out);
  console.log(JSON.stringify(result, null, 2));
  if (result && result.score < 1) process.exitCode = 1;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 2;
}
