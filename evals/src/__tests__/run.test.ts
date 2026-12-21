import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { packageName } from "../../../packages/core/src/distribution";
import { compareRuns, summaryTable } from "../report.js";
import { fillTemplate, loadConditions, prepare, shellQuote } from "../run.js";
import { loadTasks } from "../tasks.js";
import type { TaskResult } from "../types.js";

const dir = mkdtempSync(join(tmpdir(), "weiui-evals-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("the harness", () => {
  it("fills a command template and refuses an unknown placeholder", () => {
    expect(
      fillTemplate("agent --cwd {workdir} < {prompt_file}", { workdir: "a", prompt_file: "b" }),
    ).toBe("agent --cwd a < b");
    expect(() => fillTemplate("x {nope}", { workdir: "a" })).toThrow(
      /unknown placeholder \{nope\}/,
    );
  });

  it("quotes for both shells", () => {
    expect(shellQuote("a b", false)).toBe("'a b'");
    expect(shellQuote("it's", false)).toBe("'it'\\''s'");
    expect(shellQuote("a b", true)).toBe('"a b"');
  });

  it("defines the four conditions", () => {
    expect(Object.keys(loadConditions())).toEqual(["bare", "kit", "mcp", "kit+mcp"]);
  });

  it("prepares a bare workspace with the starter and the prompt only", () => {
    const task = loadTasks().find((each) => each.starter) as NonNullable<
      ReturnType<typeof loadTasks>[number]
    >;
    const made = prepare(dir, "bare", { kit: [], mcp: false }, task);
    expect(readFileSync(join(made.workdir, task.entry), "utf8")).toBe(task.starter?.[task.entry]);
    expect(readFileSync(made.promptFile, "utf8").trim()).toBe(task.prompt);
    expect(existsSync(join(made.workdir, "AGENTS.md"))).toBe(false);
    expect(made.mcpConfig).toBeUndefined();
  });

  it("writes the agent kit its condition asks for, with the task's framework", () => {
    const task = loadTasks().find((each) => each.runtime === "vue") as ReturnType<
      typeof loadTasks
    >[number];
    const made = prepare(dir, "kit", { kit: ["agents", "claude"], mcp: false }, task);
    expect(existsSync(join(made.workdir, "AGENTS.md"))).toBe(true);
    expect(existsSync(join(made.workdir, ".claude", "skills", "weiui", "SKILL.md"))).toBe(true);
    expect(existsSync(join(made.workdir, ".cursor"))).toBe(false);
    expect(readFileSync(join(made.workdir, "AGENTS.md"), "utf8")).toContain(`${packageName}/vue`);
  });

  it("writes an MCP config when the context asks for MCP", () => {
    const task = loadTasks()[0] as ReturnType<typeof loadTasks>[number];
    const made = prepare(dir, "mcp", { kit: [], mcp: true }, task);
    const config = JSON.parse(readFileSync(made.mcpConfig as string, "utf8"));
    expect(Object.keys(config.mcpServers)).toEqual(["weiui"]);
  });
});

describe("reports", () => {
  const result = (task: string, score: number): TaskResult => ({
    task,
    category: "single-component",
    runtime: "react",
    score,
    checks: [],
    diagnostics: [],
  });
  it("summarises and compares", () => {
    expect(summaryTable([result("a", 1), result("b", 0.5)])).toMatch(/mean score 0\.750/);
    const { regressions, improvements } = compareRuns(
      [result("a", 1), result("b", 0.5)],
      [result("a", 0.5), result("b", 1)],
    );
    expect(regressions).toHaveLength(1);
    expect(regressions[0]).toMatch(/^a:/);
    expect(improvements[0]).toMatch(/^b:/);
  });
});
