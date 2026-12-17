import { configureDiagnostics, resetDiagnostics } from "@weiui/core";
import { renderAndRun } from "./checks/scenario.js";
import { staticChecks } from "./checks/static.js";
import { type TypecheckInput, typecheck } from "./checks/typecheck.js";
import { usageFindings } from "./checks/usage.js";
import { readSolution, type SourceFile } from "./files.js";
import type { CheckResult, Task, TaskResult } from "./types.js";

/**
 * The grader: deterministic checks on the files an agent produced for a task, no model involved.
 *
 * | check          | weight | what it asks                                                       |
 * | -------------- | ------ | ------------------------------------------------------------------ |
 * | files          | 3      | the entry file exists (without it nothing else is graded)          |
 * | typecheck      | 2      | `tsc --strict` against the built packages finds nothing            |
 * | usage          | 2      | `check_usage` finds nothing (React)                                |
 * | rawColors etc. | 1 each | no raw colors, no physical properties, public imports only, the    |
 * |                |        | task's mustUse / mustNotUse / patterns                             |
 * | scenario       | 3      | the role-based steps pass in jsdom                                 |
 * | diagnostics    | 2      | no `[WeiUI WUI…]` diagnostic and no console error fired            |
 */
export interface GradeInput {
  task: Task;
  /** Directory holding the solution's files. */
  dir: string;
}

const failed = (task: Task, detail: string): TaskResult => ({
  task: task.id,
  category: task.category,
  runtime: task.runtime,
  score: 0,
  checks: [{ id: "files", pass: false, weight: 3, detail }],
  diagnostics: [],
});

/** Grades every input; the type check of each runtime is one program. */
export async function gradeAll(inputs: readonly GradeInput[]): Promise<TaskResult[]> {
  const solutions = new Map<GradeInput, SourceFile[]>();
  const typed: TypecheckInput[] = [];
  for (const input of inputs) {
    const files = readSolution(input.dir);
    solutions.set(input, files);
    const ts = files.filter((file) => /\.tsx?$/.test(file.path)).map((file) => file.abs);
    const wanted = input.task.acceptance.typecheck !== false && input.task.runtime !== "svelte";
    if (
      wanted &&
      ts.length > 0 &&
      files.some((file) => file.path === input.task.entry || ts.length > 0)
    )
      typed.push({ key: input.task.id + input.dir, runtime: input.task.runtime, files: ts });
  }
  const typeErrors = typecheck(typed);
  const results: TaskResult[] = [];
  for (const input of inputs) {
    const { task } = input;
    const files = solutions.get(input) ?? [];
    const entry = files.find((file) => file.path === task.entry);
    if (!entry)
      results.push(
        failed(
          task,
          `${task.entry} is missing (files: ${files.map((f) => f.path).join(", ") || "none"})`,
        ),
      );
    else results.push(await gradeOne(task, files, entry, typeErrors.get(task.id + input.dir)));
  }
  return results;
}

async function gradeOne(
  task: Task,
  files: SourceFile[],
  entry: SourceFile,
  errors: string[] | undefined,
): Promise<TaskResult> {
  const a = task.acceptance;
  const checks: CheckResult[] = [
    { id: "files", pass: true, weight: 3, detail: files.map((f) => f.path).join(", ") },
  ];
  if (errors !== undefined && a.typecheck !== false)
    checks.push({
      id: "typecheck",
      pass: errors.length === 0,
      weight: 2,
      detail: errors.length === 0 ? "ok" : errors.slice(0, 4).join("; "),
    });
  if (task.runtime === "react" && a.usage !== false) {
    const findings = await usageFindings(files);
    checks.push({
      id: "usage",
      pass: findings.length === 0,
      weight: 2,
      detail: findings.length === 0 ? "no findings" : findings.slice(0, 4).join("; "),
    });
  }
  checks.push(...staticChecks(a, task.runtime, files));
  let diagnostics: string[] = [];
  if (a.scenario !== undefined || a.diagnostics !== false) {
    const outcome = await renderAndRun({
      runtime: task.runtime,
      entry,
      steps: a.scenario ?? [],
      checkDiagnostics: a.diagnostics !== false,
      reset: () => {
        resetDiagnostics();
        configureDiagnostics({ silence: false });
      },
    });
    checks.push(
      ...outcome.checks.filter((check) => check.id !== "scenario" || a.scenario !== undefined),
    );
    diagnostics = outcome.diagnostics;
  }
  const total = checks.reduce((sum, check) => sum + check.weight, 0);
  const passed = checks.filter((check) => check.pass).reduce((sum, check) => sum + check.weight, 0);
  return {
    task: task.id,
    category: task.category,
    runtime: task.runtime,
    score: Math.round((passed / total) * 1000) / 1000,
    checks,
    diagnostics,
  };
}
