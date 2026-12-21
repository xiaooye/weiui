#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { program } from "commander";
import { addCommand } from "./commands/add";
import { agentKitCommand } from "./commands/agent-kit";
import { initCommand } from "./commands/init";
import { tokensBuildCommand } from "./commands/tokens-build";
import { tokensValidateCommand } from "./commands/tokens-validate";
import { packageName } from "./package-name";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
program.name("weiui").description("WeiUI Design System CLI").version(version);
program.addCommand(initCommand);
program.addCommand(addCommand);
program.addCommand(agentKitCommand);
const tokens = program.command("tokens").description("Manage design tokens");
tokens.addCommand(tokensBuildCommand);
tokens.addCommand(tokensValidateCommand);

program
  .command("context [components...]")
  .description("Print project runtime, package version and supported imports as JSON (read only)")
  .option("--framework <framework>", "react | vue | svelte | elements")
  .option("--file <path>", "Include offline usage findings for one file in a matching project")
  .action(async (names: string[], opts: { framework?: string; file?: string }) => {
    try {
      const { context, review } = await import("./commands/context.js");
      const project = context(process.cwd(), version, names, opts.framework);
      if (opts.file !== undefined) {
        if (!project.runtime || project.installed !== version) {
          console.error(
            "Select one framework and install the matching UI version in this project.",
          );
          process.exitCode = 1;
          return;
        }
        Object.assign(project, { review: await review(opts.file, project.runtime, version) });
      }
      console.log(JSON.stringify(project));
    } catch {
      console.error(
        opts.file === undefined
          ? "Check the framework option and local JSON manifests."
          : "Check the source file, framework and matching local UI, CLI and MCP packages.",
      );
      process.exitCode = 1;
    }
  });

program
  .command("describe <component>")
  .description("Describe a WeiUI component: import, parts, options, a11y notes, example")
  .action(async (name: string) => {
    const { describeCommand } = await import("./commands/describe.js");
    console.log(await describeCommand(name));
  });

program
  .command("docs [name]")
  .description(
    "Print a page of the bundled offline docs: a component name, index (default), migration, diagnostics or tokens",
  )
  .action(async (name?: string) => {
    try {
      const { docsCommand } = await import("./commands/docs.js");
      console.log(docsCommand(name));
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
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
  .command("check-usage <files...>")
  .description("Check JSX, TSX, Vue, Svelte or Elements HTML. Exit 1 for WUI findings.")
  .action(async (files: string[]) => {
    const { checkUsageReport, CLEAN } = await import("./commands/check-usage.js");
    const outputs = await Promise.all(files.map((file) => checkUsageReport(file)));
    const findings = outputs.map((output) => output.text).filter((text) => text !== CLEAN);
    console.log(findings.length > 0 ? findings.join("\n") : CLEAN);
    if (outputs.some((output) => output.failed)) process.exitCode = 1;
  });

program
  .command("migrate [paths...]")
  .description(
    "Rename the props, options and imports this release renames (dry run; --write applies)",
  )
  .option("-w, --write", "Write the rewrites instead of listing them")
  .option("--package-names", `Also move @weiui/<pkg> imports to ${packageName}/<pkg>`)
  .action(async (paths: string[], opts: { write?: boolean; packageNames?: boolean }) => {
    const { migrateCommand } = await import("./commands/migrate.js");
    console.log(migrateCommand(paths, opts));
  });

program.parse();
