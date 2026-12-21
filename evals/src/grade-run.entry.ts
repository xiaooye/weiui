/*
 * Run by `grade.ts` inside Vitest (jsdom): grades every task directory of a run and writes one
 * JSON file per task. Not a test: it is only included by the config so that Vite can load the
 * solutions' TSX, Vue and Svelte files and the built packages.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { gradeAll } from "./grader.js";
import { loadTasks } from "./tasks.js";

it("grades a run", async () => {
  const runDir = process.env.EVAL_RUN_DIR;
  const single = process.env.EVAL_SOLUTION_DIR;
  const outDir = process.env.EVAL_OUT;
  if ((!runDir && !single) || !outDir)
    throw new Error("EVAL_OUT and one of EVAL_RUN_DIR, EVAL_SOLUTION_DIR are required");
  const only = process.env.EVAL_TASKS?.split(",").filter(Boolean);
  const tasks = loadTasks().filter((task) => !only || only.includes(task.id));
  // A run directory holds <task-id>/; a task whose directory is absent was not attempted.
  const inputs = tasks
    .map((task) => ({ task, dir: single ?? join(runDir as string, task.id) }))
    .filter((input) => existsSync(input.dir));
  const results = await gradeAll(inputs);
  mkdirSync(outDir, { recursive: true });
  for (const result of results)
    writeFileSync(join(outDir, `${result.task}.json`), `${JSON.stringify(result, null, 2)}\n`);
  expect(results.length).toBe(inputs.length);
}, 600_000);
