import type { WeiFramework } from "@weiui/core/registry";
import type { RegistryIndex } from "../registry-loader.js";

export interface ListComponentsDeps {
  loadIndex: () => Promise<RegistryIndex>;
}

export interface ListComponentsInput {
  category?: string;
  /** Only components that have a native implementation in this runtime. */
  framework?: WeiFramework;
  /** Only components of this stability: `stable` is promised, `preview` may change. */
  stability?: "stable" | "preview" | "ecosystem";
}

export interface ListComponentsOutput {
  components: RegistryIndex["components"];
}

export async function listComponents(
  deps: ListComponentsDeps,
  input: ListComponentsInput,
): Promise<ListComponentsOutput> {
  const index = await deps.loadIndex();
  return {
    components: index.components.filter(
      (component) =>
        (!input.category || component.category === input.category) &&
        (!input.framework || component.runtime?.frameworks[input.framework] === true) &&
        (!input.stability || component.runtime?.status === input.stability),
    ),
  };
}

/** The categories the index knows, sorted: what `category` may be. */
export async function listCategories(deps: ListComponentsDeps): Promise<string[]> {
  const index = await deps.loadIndex();
  return [...new Set(index.components.map((component) => component.category))].sort();
}

/**
 * The stable layout of the answer: a header with the count and the filters, then one line per
 * component, `Name | category | stability | runtimes`.
 */
export function renderComponentList(
  output: ListComponentsOutput,
  input: ListComponentsInput,
): string {
  const filters = Object.entries({
    category: input.category,
    runtime: input.framework,
    stability: input.stability,
  })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${value}`);
  const rows = output.components.map((component) => {
    const runtimes = component.runtime
      ? (Object.keys(component.runtime.frameworks) as WeiFramework[])
          .filter((name) => component.runtime?.frameworks[name])
          .join(",")
      : "?";
    return `${component.name} | ${component.category} | ${component.runtime?.status ?? "?"} | ${runtimes}`;
  });
  return [
    `${rows.length} components${filters.length > 0 ? ` (${filters.join(", ")})` : ""}`,
    "name | category | stability | runtimes",
    ...rows,
    "next: get_component <name> for parts, options and an example.",
  ].join("\n");
}
