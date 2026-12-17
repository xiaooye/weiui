import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Command } from "commander";
import { describePlan, type KitAgent, parseAgents, runAgentKit } from "../agent-kit/index.js";
import type { PlannedFile } from "../agent-kit/write.js";
import { type CliFramework, detectFramework, parseFramework } from "../framework.js";
import { packageName } from "../package-name.js";

export interface InitOptions {
  /** Write the agent kit too. @default true */
  agentKit?: boolean;
  agents?: readonly KitAgent[];
  /** Change nothing on disk. */
  dryRun?: boolean;
}

export function runInit(
  cwd: string,
  framework?: CliFramework,
  options: InitOptions = {},
): { framework: CliFramework; created: boolean; kit: PlannedFile[] } {
  const resolved = framework ?? detectFramework(cwd);
  if (!resolved)
    throw new Error(
      "Could not detect a WeiUI runtime. Re-run with --framework react|vue|svelte|elements.",
    );
  const configPath = join(cwd, "weiui.config.json");
  let created = false;
  if (!existsSync(configPath)) {
    if (!options.dryRun)
      writeFileSync(
        configPath,
        JSON.stringify(
          {
            $schema: "https://ui.wei-dev.com/schema.json",
            framework: resolved,
            tokens: "./tokens",
            output: { css: "./styles/weiui-tokens.css", ts: "./lib/weiui-tokens.ts" },
          },
          null,
          2,
        ),
      );
    created = true;
  }
  const kit =
    options.agentKit === false
      ? []
      : runAgentKit(cwd, {
          framework: resolved,
          ...(options.agents ? { agents: options.agents } : {}),
          ...(options.dryRun ? { dryRun: true } : {}),
        });
  return { framework: resolved, created, kit };
}

export const initCommand = new Command("init")
  .description("Initialize WeiUI: detect the runtime, write the config and the agent files")
  .option("--framework <framework>", "react | vue | svelte | elements")
  .option("--agents <list>", "agent files to write: agents,claude,cursor,copilot (default all)")
  .option("--no-agent-kit", "do not write AGENTS.md, CLAUDE.md, Cursor, Copilot and skill files")
  .option("--dry-run", "print what would be written; change nothing")
  .action((opts: { framework?: string; agents?: string; agentKit?: boolean; dryRun?: boolean }) => {
    try {
      const agents = parseAgents(opts.agents);
      const result = runInit(process.cwd(), parseFramework(opts.framework), {
        agentKit: opts.agentKit !== false,
        ...(agents ? { agents } : {}),
        ...(opts.dryRun ? { dryRun: true } : {}),
      });
      const dry = opts.dryRun === true;
      console.log(
        result.created
          ? `${dry ? "Would create" : "Created"} weiui.config.json`
          : "weiui.config.json already exists, skipping",
      );
      console.log(`Detected WeiUI runtime: ${result.framework}`);
      for (const line of describePlan(result.kit, dry)) console.log(line);
      console.log(`Install: pnpm add ${packageName}`);
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
  });
