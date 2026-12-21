import { Command } from "commander";
import { describePlan, parseAgents, runAgentKit } from "../agent-kit/index.js";
import { parseFramework } from "../framework.js";

export const agentKitCommand = new Command("agent-kit")
  .description(
    "Write the files coding agents read (AGENTS.md, CLAUDE.md, Cursor, Copilot, Claude skill); safe to re-run",
  )
  .option("--framework <framework>", "react | vue | svelte | elements (default: from the project)")
  .option("--agents <list>", "agents,claude,cursor,copilot (default all)")
  .option("--dry-run", "print what would be written; change nothing")
  .action((opts: { framework?: string; agents?: string; dryRun?: boolean }) => {
    try {
      const dry = opts.dryRun === true;
      const agents = parseAgents(opts.agents);
      const plan = runAgentKit(process.cwd(), {
        ...(opts.framework ? { framework: parseFramework(opts.framework) } : {}),
        ...(agents ? { agents } : {}),
        dryRun: dry,
      });
      for (const line of describePlan(plan, dry)) console.log(line);
      if (dry)
        for (const file of plan)
          if (file.status !== "unchanged" && file.status !== "skipped")
            console.log(`\n--- ${file.path} ---\n${file.content.trimEnd()}`);
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
  });
