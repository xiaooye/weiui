import { Command } from "commander";
import { writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { detectFramework, packageFor, parseFramework, type CliFramework } from "../framework.js";
export function runInit(
  cwd: string,
  framework?: CliFramework,
): { framework: CliFramework; created: boolean } {
  const resolved = framework ?? detectFramework(cwd);
  if (!resolved)
    throw new Error(
      "Could not detect a WeiUI runtime. Re-run with --framework react|vue|solid|svelte|elements.",
    );
  const configPath = join(cwd, "weiui.config.json");
  let created = false;
  if (!existsSync(configPath)) {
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
  return { framework: resolved, created };
}
export const initCommand = new Command("init")
  .description("Initialize WeiUI and detect the native runtime")
  .option("--framework <framework>", "react | vue | solid | svelte | elements")
  .action((opts: { framework?: string }) => {
    try {
      const result = runInit(process.cwd(), parseFramework(opts.framework));
      console.log(
        result.created ? "Created weiui.config.json" : "weiui.config.json already exists, skipping",
      );
      console.log(`Detected WeiUI runtime: ${result.framework}`);
      console.log(`Install: pnpm add @weiui/css ${packageFor(result.framework)}`);
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
  });
