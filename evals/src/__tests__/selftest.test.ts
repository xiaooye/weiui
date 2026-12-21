/*
 * The grader's self-test: every reference solution scores full marks, and every deliberately wrong
 * solution fails for the reason it was written for. One batch, so the type checks run once.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { gradeAll } from "../grader.js";
import { REFERENCE_DIR, WRONG_DIR } from "../paths.js";
import { loadTasks } from "../tasks.js";
import type { TaskResult } from "../types.js";

const tasks = loadTasks();
const byId = new Map(tasks.map((task) => [task.id, task]));
const expectations = JSON.parse(
  readFileSync(join(WRONG_DIR, "expectations.json"), "utf8"),
) as Record<string, string[]>;
const references = new Map<string, TaskResult>();
const wrongs = new Map<string, TaskResult>();

beforeAll(async () => {
  const inputs = (root: string) =>
    readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && byId.has(entry.name))
      .map((entry) => ({ task: byId.get(entry.name) as never, dir: join(root, entry.name) }));
  for (const result of await gradeAll(inputs(REFERENCE_DIR))) references.set(result.task, result);
  for (const result of await gradeAll(inputs(WRONG_DIR))) wrongs.set(result.task, result);
}, 120_000);

describe("reference solutions", () => {
  it("every one scores full marks", () => {
    expect(references.size).toBeGreaterThanOrEqual(15);
    const bad = [...references.values()]
      .filter((result) => result.score < 1)
      .map(
        (result) =>
          `${result.task}: ${result.checks
            .filter((c) => !c.pass)
            .map((c) => `${c.id} (${c.detail.slice(0, 160)})`)
            .join("; ")}`,
      );
    expect(bad).toEqual([]);
  });
});

describe("wrong solutions", () => {
  for (const [id, expected] of Object.entries(expectations)) {
    it(`${id} fails ${expected.join(", ")}`, () => {
      const result = wrongs.get(id);
      expect(result, "graded").toBeDefined();
      expect(result?.score).toBeLessThan(1);
      const failed = new Set(
        result?.checks.filter((check) => !check.pass).map((check) => check.id),
      );
      for (const check of expected)
        expect(failed.has(check), `${check} should fail; failed: ${[...failed].join(", ")}`).toBe(
          true,
        );
    });
  }
});
