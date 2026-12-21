#!/usr/bin/env tsx
/*
 * `pnpm evals:run --out <dir> [--conditions bare,kit,mcp,kit+mcp] [--tasks a,b] [--execute]`
 *
 * Prepares one workspace per (condition, task) at <dir>/<condition>/<task-id>/: the task's starter
 * files, the agent kit its condition asks for (written by the built `weiui agent-kit`), and an
 * `.mcp.json` when MCP is on. The prompt goes to <dir>/<condition>/.prompts/<task-id>.txt.
 *
 * Without `--execute` nothing else happens: no model is called. With it, the command template in
 * the environment variable EVAL_MODEL_COMMAND runs once per workspace (see README.md). The harness
 * never names a provider and never calls one itself: whatever the template runs does.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { EVALS, PACKAGES } from "./paths.js";
import { loadTasks } from "./tasks.js";
import type { Context, Task } from "./types.js";

export type Conditions = Record<string, Context>;

export function loadConditions(): Conditions {
  return JSON.parse(readFileSync(join(EVALS, "conditions.json"), "utf8")) as Conditions;
}

/** `{name}` placeholders of the command template; an unknown one is an error, not an empty string. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    if (value === undefined)
      throw new Error(
        `unknown placeholder ${whole} (known: ${Object.keys(values)
          .map((k) => `{${k}}`)
          .join(" ")})`,
      );
    return value;
  });
}

/** Quotes one value for a POSIX shell or for cmd.exe, as the platform's shell will read it. */
export function shellQuote(value: string, windows = process.platform === "win32"): string {
  if (windows) {
    // These values are file paths. Reject cmd expansion and embedded quotes.
    if (/["%!\r\n]/.test(value)) throw new Error("Unsafe cmd path");
    let end = value.length;
    while (end && value[end - 1] === "\\") end--;
    return `"${value}${value.slice(end)}"`;
  }
  return `'${value.replace(/'/g, "'\\''")}'`;
}

const KIT_FRAMEWORK: Record<Task["runtime"], string> = {
  react: "react",
  vue: "vue",
  svelte: "svelte",
  elements: "elements",
};

export interface Prepared {
  condition: string;
  task: string;
  workdir: string;
  promptFile: string;
  mcpConfig: string | undefined;
}

/** Writes the workspace of one task under one condition. */
export function prepare(out: string, condition: string, context: Context, task: Task): Prepared {
  const workdir = join(out, condition, task.id);
  rmSync(workdir, { recursive: true, force: true });
  mkdirSync(workdir, { recursive: true });
  for (const [path, text] of Object.entries(task.starter ?? {})) {
    mkdirSync(dirname(join(workdir, path)), { recursive: true });
    writeFileSync(join(workdir, path), text);
  }
  if (context.kit.length > 0) {
    const cli = join(PACKAGES, "cli", "dist", "index.js");
    const run = spawnSync(
      process.execPath,
      [
        cli,
        "agent-kit",
        "--framework",
        KIT_FRAMEWORK[task.runtime],
        "--agents",
        context.kit.join(","),
      ],
      { cwd: workdir, encoding: "utf8" },
    );
    if (run.status !== 0)
      throw new Error(
        `weiui agent-kit failed in ${workdir} (is the CLI built?): ${run.stderr || run.stdout}`,
      );
  }
  let mcpConfig: string | undefined;
  if (context.mcp) {
    mcpConfig = join(workdir, ".mcp.json");
    const server = { command: process.execPath, args: [join(PACKAGES, "mcp", "dist", "index.js")] };
    writeFileSync(mcpConfig, `${JSON.stringify({ mcpServers: { weiui: server } }, null, 2)}\n`);
  }
  const promptFile = join(out, condition, ".prompts", `${task.id}.txt`);
  mkdirSync(dirname(promptFile), { recursive: true });
  writeFileSync(promptFile, `${task.prompt}\n`);
  return { condition, task: task.id, workdir, promptFile, mcpConfig };
}

function main(argv: string[]): void {
  const flag = (name: string) => {
    const at = argv.indexOf(name);
    return at === -1 ? undefined : argv[at + 1];
  };
  const out = flag("--out");
  if (!out) {
    console.error("usage: evals:run --out <dir> [--conditions a,b] [--tasks x,y] [--execute]");
    process.exit(2);
  }
  const outDir = resolve(out);
  const conditions = loadConditions();
  const names = flag("--conditions")?.split(",") ?? ["task"];
  const only = flag("--tasks")?.split(",");
  const tasks = loadTasks().filter((task) => !only || only.includes(task.id));
  const execute = argv.includes("--execute");
  const template = process.env.EVAL_MODEL_COMMAND;
  if (execute && !template) {
    console.error("EVAL_MODEL_COMMAND is not set: nothing to run (see evals/README.md)");
    process.exit(2);
  }
  const timeout = Number(process.env.EVAL_TIMEOUT_S ?? "600") * 1000;
  const meta: Prepared[] = [];
  for (const name of names) {
    if (name !== "task" && !conditions[name])
      throw new Error(
        `unknown condition "${name}" (known: task, ${Object.keys(conditions).join(", ")})`,
      );
    for (const task of tasks) {
      const context = name === "task" ? task.context : (conditions[name] as Context);
      const prepared = prepare(outDir, name, context, task);
      meta.push(prepared);
      if (!execute || !template) continue;
      const command = fillTemplate(template, {
        task: task.id,
        condition: name,
        workdir: shellQuote(prepared.workdir),
        prompt_file: shellQuote(prepared.promptFile),
        mcp_config: shellQuote(prepared.mcpConfig ?? ""),
      });
      console.error(`[${name}] ${task.id}`);
      const result = spawnSync(command, {
        cwd: prepared.workdir,
        shell: true,
        timeout,
        encoding: "utf8",
      });
      writeFileSync(
        join(outDir, name, ".prompts", `${task.id}.log`),
        `${result.stdout ?? ""}\n${result.stderr ?? ""}\nexit: ${result.status ?? `signal ${result.signal}`}\n`,
      );
    }
  }
  writeFileSync(
    join(outDir, "run.json"),
    `${JSON.stringify({ at: new Date().toISOString(), executed: execute, conditions: names, tasks: tasks.map((t) => t.id) }, null, 2)}\n`,
  );
  console.log(
    `${meta.length} workspace(s) under ${outDir}${execute ? "" : " (prepared only: add --execute to run EVAL_MODEL_COMMAND)"}`,
  );
}

if (process.argv[1]?.endsWith("run.ts")) main(process.argv.slice(2));
