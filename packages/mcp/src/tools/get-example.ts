import { packageName } from "@weiui/core/distribution";
import type { WeiFramework } from "@weiui/core/registry";
import type { RegistryComponentSchema, RegistryExampleSchema } from "../registry-loader.js";
export interface GetExampleDeps {
  loadComponent: (name: string) => Promise<RegistryComponentSchema>;
}
export interface GetExampleInput {
  name: string;
  variant?: string;
  framework?: WeiFramework;
}
export interface GetExampleOutput {
  example: RegistryExampleSchema | null;
}
/** The registry carries the React entry, including the shared AI subpath. */
function runtimeExample(
  { name, importPath, runtime }: RegistryComponentSchema,
  framework: WeiFramework,
) {
  if (!runtime?.frameworks[framework]) return null;
  const ai = importPath.endsWith("/ai");
  const path = framework === "react" ? importPath : `${packageName}/${framework}${ai ? "/ai" : ""}`;
  const css = `import "${packageName}/css";${ai ? `\nimport "${packageName}/css/ai.css";` : ""}`;
  const elements = framework === "elements";
  const family = elements && name === "Stepper" ? "Step" : name;
  const symbol = elements ? `define${family}` : family;
  const imports = `import { ${symbol} } from "${path}";\n${css}`;
  if (elements) {
    const tag = `wui-${family.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;
    return { label: "Elements", code: `${imports}\n${symbol}();\n\n// HTML: <${tag}></${tag}>` };
  }
  const markup = `<${name} />`;
  if (framework === "react") return { label: "React", code: `${imports}\n\n${markup}` };
  const vue = framework === "vue";
  return {
    label: vue ? "Vue" : "Svelte",
    code: `<script${vue ? " setup" : ""} lang="ts">\n${imports}\n</script>\n\n${vue ? `<template>${markup}</template>` : markup}`,
  };
}

export async function getExample(
  deps: GetExampleDeps,
  input: GetExampleInput,
): Promise<GetExampleOutput> {
  const component = await deps.loadComponent(input.name);
  const framework = input.framework ?? "react";
  if (framework !== "react") return { example: runtimeExample(component, framework) };
  const examples = component.examples ?? [];
  const needle = input.variant?.toLowerCase();
  return {
    example: needle
      ? (examples.find((example) => example.label.toLowerCase() === needle) ?? null)
      : (examples[0] ?? runtimeExample(component, framework)),
  };
}
