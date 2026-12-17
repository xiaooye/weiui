import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getComponentMetadata } from "@weiui/core/registry";
import { Command } from "commander";
import { type CliFramework, detectFramework, packageFor, parseFramework } from "../framework.js";
import { packageName } from "../package-name.js";
export interface AddOptions {
  cwd: string;
  projectRoot: string;
  framework?: CliFramework;
}
function pascal(value: string): string {
  return (
    value
      .split(/[-_\s]+/)
      // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
      .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : ""))
      .join("")
  );
}
export async function runAdd(componentName: string, opts: AddOptions): Promise<string> {
  const name = pascal(componentName),
    framework = opts.framework ?? detectFramework(opts.cwd) ?? "react",
    metadata = getComponentMetadata(name);
  if (!metadata) throw new Error(`WeiUI component "${name}" was not found.`);
  if (!metadata.frameworks[framework])
    throw new Error(
      `${name} is not available in ${packageFor(framework)}; portability class ${metadata.portability}.`,
    );
  const targetDir = join(opts.cwd, "src", "components", "ui");
  mkdirSync(targetDir, { recursive: true });
  if (framework !== "react") {
    const targetFile = join(targetDir, `${name}.ts`);
    const source =
      framework === "elements"
        ? `export { define${name} } from "${packageFor("elements")}";\n`
        : `export { ${name} } from "${packageFor(framework)}";\n`;
    writeFileSync(targetFile, source);
    return targetFile;
  }
  const monorepoSrc = join(
      opts.projectRoot,
      "packages",
      "react",
      "src",
      "components",
      name,
      `${name}.tsx`,
    ),
    installedSrc = join(
      opts.projectRoot,
      "node_modules",
      "@weiui",
      "react",
      "src",
      "components",
      name,
      `${name}.tsx`,
    ),
    sourceFile = existsSync(monorepoSrc)
      ? monorepoSrc
      : existsSync(installedSrc)
        ? installedSrc
        : null;
  if (!sourceFile)
    throw new Error(
      `React source for "${name}" was not found. Install ${packageName} and import it from ${packageFor("react")}, or run from the WeiUI monorepo.`,
    );
  const targetFile = join(targetDir, `${name}.tsx`);
  writeFileSync(targetFile, readFileSync(sourceFile, "utf8"));
  return targetFile;
}
export const addCommand = new Command("add")
  .description("Scaffold a WeiUI component for the detected native runtime")
  .argument("<component>")
  .option("--framework <framework>", "react | vue | svelte | elements")
  .action(async (componentName: string, options: { framework?: string }) => {
    try {
      const framework = parseFramework(options.framework) ?? detectFramework(process.cwd());
      if (!framework) throw new Error("Could not detect framework; pass --framework explicitly.");
      const target = await runAdd(componentName, {
        cwd: process.cwd(),
        projectRoot: process.cwd(),
        framework,
      });
      console.log(`Added ${componentName} (${framework}) to ${target}`);
      console.log(`Install: pnpm add ${packageName}`);
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
  });
