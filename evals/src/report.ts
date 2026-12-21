import type { TaskResult } from "./types.js";

/** One row per task, then the means by category and by runtime. */
export function summaryTable(results: readonly TaskResult[]): string {
  const rows = results.map((result) => {
    const failedChecks = result.checks.filter((check) => !check.pass).map((check) => check.id);
    return [
      result.task,
      result.category,
      result.runtime,
      result.score.toFixed(2),
      failedChecks.join(",") || "-",
    ];
  });
  const header = ["task", "category", "runtime", "score", "failed checks"];
  const widths = header.map((title, column) =>
    Math.max(title.length, ...rows.map((row) => (row[column] as string).length)),
  );
  const line = (cells: string[]) =>
    cells
      .map((cell, column) => cell.padEnd(widths[column] as number))
      .join("  ")
      .trimEnd();
  const mean = (list: readonly TaskResult[]) =>
    list.length === 0 ? 0 : list.reduce((sum, result) => sum + result.score, 0) / list.length;
  const group = (by: (result: TaskResult) => string) => {
    const keys = [...new Set(results.map(by))].sort();
    return keys.map((key) => {
      const list = results.filter((result) => by(result) === key);
      return `  ${key.padEnd(18)} ${mean(list).toFixed(3)}  (${list.filter((r) => r.score === 1).length}/${list.length} full marks)`;
    });
  };
  const full = results.filter((result) => result.score === 1).length;
  return [
    line(header),
    line(widths.map((width) => "-".repeat(width))),
    ...rows.map(line),
    "",
    `mean score ${mean(results).toFixed(3)}; full marks ${full}/${results.length}`,
    "by category:",
    ...group((result) => result.category),
    "by runtime:",
    ...group((result) => result.runtime),
  ].join("\n");
}

/** What changed between two runs of the same tasks: regressions first. */
export function compareRuns(
  before: readonly TaskResult[],
  after: readonly TaskResult[],
): { text: string; regressions: string[]; improvements: string[] } {
  const was = new Map(before.map((result) => [result.task, result]));
  const regressions: string[] = [];
  const improvements: string[] = [];
  const lines: string[] = [];
  for (const result of after) {
    const old = was.get(result.task);
    if (!old) continue;
    const delta = Math.round((result.score - old.score) * 1000) / 1000;
    if (delta === 0) continue;
    const newlyFailed = result.checks
      .filter((check) => !check.pass && old.checks.find((c) => c.id === check.id)?.pass)
      .map((c) => c.id);
    const line = `${result.task}: ${old.score.toFixed(2)} -> ${result.score.toFixed(2)} (${delta > 0 ? "+" : ""}${delta.toFixed(2)})${newlyFailed.length ? ` newly failing: ${newlyFailed.join(",")}` : ""}`;
    (delta < 0 ? regressions : improvements).push(line);
  }
  const mean = (list: readonly TaskResult[]) =>
    list.length === 0 ? 0 : list.reduce((sum, r) => sum + r.score, 0) / list.length;
  const common = after.filter((result) => was.has(result.task));
  lines.push(
    `tasks in both runs: ${common.length}`,
    `mean score: ${mean(common.map((r) => was.get(r.task) as TaskResult)).toFixed(3)} -> ${mean(common).toFixed(3)}`,
    `regressions (${regressions.length}):`,
    ...regressions.map((line) => `  ${line}`),
    `improvements (${improvements.length}):`,
    ...improvements.map((line) => `  ${line}`),
  );
  return { text: lines.join("\n"), regressions, improvements };
}
