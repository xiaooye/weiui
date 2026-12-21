import { getComponentMetadata } from "@weiui/core/registry";
import {
  importLine as componentImport,
  IMPORT_SUBPATHS,
  unknownComponentMessage,
} from "@weiui/mcp/component-facts";
import { findDoc } from "@weiui/mcp/docs";
import { Command } from "commander";
import { bundledDocs } from "../docs-source.js";
import {
  type CliFramework,
  detectFramework,
  installPackages,
  packageFor,
  parseFramework,
} from "../framework.js";
import { cliPackageName, packageName, publicText } from "../package-name.js";

/**
 * `weiui add <Name>`: how to use a component in this project — the import, the stylesheet import
 * and a minimal example, as one file to paste. It writes nothing.
 *
 * It does not copy the component's source into the project, as shadcn's `add` does: a styled
 * WeiUI component is a thin layer over the headless one and over helpers of the library that are
 * not public (diagnostics, overlay layering, form reset, `domProps`), so a copy would either not
 * compile or freeze a private copy of those helpers that no longer gets fixes. The components are
 * styled by `@wx-dev/ui/css` and its tokens; to change how one looks, override the tokens or the
 * `wui-*` classes; to build a different one, start from `@wx-dev/ui/react/headless`.
 */
export interface AddOptions {
  framework?: CliFramework;
}

function pascal(value: string): string {
  return value
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function kebab(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

const CSS_IMPORT = `import "${packageName}/css";`;
const IMPORT_STATEMENT =
  /^import\s[\s\S]*?from\s*["'][^"']+["'];?[ \t]*$|^import\s*["'][^"']+["'];?[ \t]*$/gm;

/** The first `tsx` block under the docs page's "Example" heading, and its spec's import line. */
function fromDocs(name: string): { importLine?: string; example?: string } {
  const page = findDoc(bundledDocs(), name)?.text;
  if (page === undefined) return {};
  const importLine = /^import \{[^}]*\} from "[^"]+";$/m.exec(page)?.[0];
  const section = page.split(/^## Example\s*$/m)[1];
  const example = section && /```tsx\n([\s\S]*?)\n```/.exec(section)?.[1];
  return { importLine, example: example?.trim() };
}

/** A docs example (imports, perhaps a hook call, then markup) as a React component to paste. */
function reactExample(name: string, importLine: string, body: string): string {
  const imports: string[] = body.match(IMPORT_STATEMENT) ?? [];
  const rest = body.replace(IMPORT_STATEMENT, "").trim();
  const ownImport = imports.some((line) => line.includes(`"${packageFor("react")}`));
  const head = [
    ...styles(name)
      .split("\n")
      .filter((line) => !imports.includes(line)),
    ...(ownImport ? [] : [importLine]),
    ...imports,
  ].join("\n");
  // An example that is a whole module already (it declares a component) is printed as it is.
  if (/^(?:export\s+)?(?:default\s+)?(?:function|const\s+\w+\s*=\s*\()/m.test(rest))
    return `${head}\n\n${rest}\n`;
  const lines = rest.split("\n");
  const markupStart = lines.findIndex((line) => line.trimStart().startsWith("<"));
  const statements = markupStart > 0 ? lines.slice(0, markupStart) : [];
  const markup = markupStart >= 0 ? lines.slice(markupStart) : lines;
  const indent = (text: string[], by: string) =>
    text.map((line) => (line.trim() === "" ? "" : `${by}${line}`));
  return [
    head,
    "",
    `export function ${name}Example() {`,
    ...indent(
      statements.filter((line) => line.trim() !== ""),
      "  ",
    ),
    "  return (",
    "    <>",
    ...indent(markup, "      "),
    "    </>",
    "  );",
    "}",
    "",
  ].join("\n");
}

function isAi(name: string) {
  return IMPORT_SUBPATHS[name]?.endsWith("/ai");
}
function styles(name: string) {
  return isAi(name) ? `${CSS_IMPORT}\nimport "${packageName}/css/ai.css";` : CSS_IMPORT;
}

function runtimeExample(name: string, framework: Exclude<CliFramework, "react">): string {
  const module = isAi(name) ? `${packageFor(framework)}/ai` : packageFor(framework);
  if (framework === "vue")
    return `<script setup lang="ts">\nimport { ${name} } from "${module}";\n${styles(name)}\n</script>\n\n<template>\n  <${name} />\n</template>\n`;
  if (framework === "svelte")
    return `<script lang="ts">\n  import { ${name} } from "${module}";\n  ${styles(name)}\n</script>\n\n<${name} />\n`;
  if (name === "Stepper") name = "Step";
  const tag = `wui-${kebab(name)}`;
  const define = `define${name}`;
  return `// Once, where the app starts: registers <${tag}> (safe to call twice).\nimport { ${define} } from "${module}";\n${styles(name)}\n\n${define}();\n\n// Then, in the page's HTML:\n// <${tag}></${tag}>\n`;
}

/** What `weiui add <component>` prints. Throws for a component WeiUI does not have here. */
export function runAdd(componentName: string, opts: AddOptions = {}): string {
  const name = pascal(componentName);
  const metadata = getComponentMetadata(name);
  if (!metadata) throw new Error(publicText(unknownComponentMessage(name)));
  const framework = opts.framework ?? "react";
  if (!metadata.frameworks[framework]) {
    const elsewhere = Object.entries(metadata.frameworks)
      .filter(([, available]) => available)
      .map(([runtime]) => runtime);
    throw new Error(
      `${name} is not available for ${framework} (portability class ${metadata.portability}); it is for ${elsewhere.join(", ")}.`,
    );
  }
  const docs = framework === "react" ? fromDocs(name) : undefined;
  const code =
    framework === "react"
      ? reactExample(
          name,
          docs?.importLine ?? componentImport(name),
          docs?.example ?? `<${name} />`,
        )
      : runtimeExample(name, framework);
  return publicText(
    [
      `${name} (${framework}) comes from ${packageName}: import it, nothing is copied into your project.`,
      `Install: npm install ${installPackages(framework)}`,
      "",
      code.trimEnd(),
      "",
      `More: npx ${cliPackageName} docs ${name}`,
    ].join("\n"),
  );
}

export const addCommand = new Command("add")
  .description(
    "Print how to use a component: its import, the stylesheet import and a minimal example (writes nothing)",
  )
  .argument("<component>")
  .option("--framework <framework>", "react | vue | svelte | elements (default: detected)")
  .action((componentName: string, options: { framework?: string }) => {
    try {
      const framework =
        parseFramework(options.framework) ?? detectFramework(process.cwd()) ?? "react";
      console.log(runAdd(componentName, { framework }));
    } catch (error) {
      console.error((error as Error).message);
      process.exitCode = 1;
    }
  });
