#!/usr/bin/env node
import { program } from "commander";
import { addCommand } from "./commands/add";
import { initCommand } from "./commands/init";
import { tokensBuildCommand } from "./commands/tokens-build";
import { tokensValidateCommand } from "./commands/tokens-validate";

program.name("weiui").description("WeiUI Design System CLI").version("0.0.1");
program.addCommand(initCommand);
program.addCommand(addCommand);
const tokens = program.command("tokens").description("Manage design tokens");
tokens.addCommand(tokensBuildCommand);
tokens.addCommand(tokensValidateCommand);

program
  .command("describe <component>")
  .description("Describe a WeiUI component: import, parts, options, a11y notes, example")
  .action(async (name: string) => {
    const { describeCommand } = await import("./commands/describe.js");
    console.log(await describeCommand(name));
  });

program
  .command("list")
  .description("List all WeiUI components")
  .option("-c, --category <cat>", "Filter by category")
  .action(async (opts: { category?: string }) => {
    const { listCommand } = await import("./commands/list.js");
    console.log(await listCommand(opts));
  });

program
  .command("examples <component>")
  .description("Print example code for a component")
  .option("-v, --variant <label>", "Specific example variant")
  .action(async (name: string, opts: { variant?: string }) => {
    const { examplesCommand } = await import("./commands/examples.js");
    console.log(await examplesCommand(name, opts));
  });

program
  .command("check-usage <file>")
  .description("Check a .tsx file against the WeiUI usage rules (WUI001...)")
  .action(async (file: string) => {
    const { checkUsageCommand } = await import("./commands/check-usage.js");
    console.log(await checkUsageCommand(file));
  });

program
  .command("migrate [paths...]")
  .description(
    "Rename the props, options and imports this release renames (dry run; --write applies)",
  )
  .option("-w, --write", "Write the rewrites instead of listing them")
  .option("--package-names", "Also move @weiui/<pkg> imports to @wx-dev/ui/<pkg>")
  .action(async (paths: string[], opts: { write?: boolean; packageNames?: boolean }) => {
    const { migrateCommand } = await import("./commands/migrate.js");
    console.log(migrateCommand(paths, opts));
  });

program.parse();
