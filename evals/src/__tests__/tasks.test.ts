import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REFERENCE_DIR, WRONG_DIR } from "../paths.js";
import { loadTasks, validateTask } from "../tasks.js";
import { CATEGORIES } from "../types.js";

const tasks = loadTasks();

describe("the task set", () => {
  it("has 40 to 60 tasks with unique ids", () => {
    expect(tasks.length).toBeGreaterThanOrEqual(40);
    expect(tasks.length).toBeLessThanOrEqual(60);
    expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length);
  });

  it("covers every category, and React plus the other three runtimes", () => {
    for (const category of CATEGORIES)
      expect(tasks.filter((task) => task.category === category).length, category).toBeGreaterThan(
        0,
      );
    const react = tasks.filter((task) => task.runtime === "react").length;
    expect(react).toBeGreaterThan(tasks.length / 2);
    for (const runtime of ["vue", "svelte", "elements"] as const)
      expect(tasks.filter((task) => task.runtime === runtime).length, runtime).toBeGreaterThan(0);
  });

  it("has a machine-checkable acceptance in every task", () => {
    for (const task of tasks) {
      const a = task.acceptance;
      const checks =
        (a.scenario?.length ?? 0) +
        (a.mustMatch?.length ?? 0) +
        (a.mustNotMatch?.length ?? 0) +
        (a.mustUse?.length ?? 0);
      expect(checks, task.id).toBeGreaterThan(0);
    }
  });

  it("has a user-style prompt that names no check", () => {
    for (const task of tasks) {
      expect(task.prompt.length, task.id).toBeGreaterThan(30);
      expect(task.prompt, task.id).not.toMatch(/WUI\d{3}|aria-label.*must|grader/i);
    }
  });

  it("has at least 15 reference solutions, each with its entry file", () => {
    const refs = readdirSync(REFERENCE_DIR);
    expect(refs.length).toBeGreaterThanOrEqual(15);
    for (const id of refs) {
      const task = tasks.find((each) => each.id === id);
      expect(task, `reference/${id} has no task`).toBeDefined();
      expect(existsSync(join(REFERENCE_DIR, id, task?.entry ?? "")), id).toBe(true);
    }
  });

  it("has at least five wrong solutions, each with the checks it must fail", () => {
    const expectations = JSON.parse(
      readFileSync(join(WRONG_DIR, "expectations.json"), "utf8"),
    ) as Record<string, string[]>;
    expect(Object.keys(expectations).length).toBeGreaterThanOrEqual(5);
    for (const [id, fails] of Object.entries(expectations)) {
      expect(
        tasks.some((task) => task.id === id),
        id,
      ).toBe(true);
      expect(fails.length, id).toBeGreaterThan(0);
    }
  });
});

describe("validateTask", () => {
  it("names what is wrong", () => {
    expect(validateTask({}, "x.json")).toMatch(/x\.json/);
    expect(validateTask({ ...tasks[0], category: "nope" }, "x.json")).toMatch(/category/);
  });
});
