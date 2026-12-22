import { type CatalogEntry, componentCatalog, coreComponentOf } from "./registry-catalog";
import { componentFrameworks } from "./registry-frameworks.generated";
import { componentParts } from "./spec/parts.generated";

export type { WorkflowCatalog } from "./workflow-catalog";

export type PortabilityClass = "A" | "B" | "C" | "D";
export type WeiFramework = "react" | "vue" | "svelte" | "elements";
export interface ComponentRegistryEntry {
  readonly name: string;
  readonly category: "visual" | "interactive" | "composite" | "integration";
  readonly portability: PortabilityClass;
  /** Its parts: from Core's specification when a Core controller implements it. */
  readonly parts: readonly string[];
  readonly frameworks: Readonly<Record<WeiFramework, boolean>>;
  readonly status: "stable" | "preview" | "ecosystem";
  readonly notes?: string;
  /**
   * The `data-wui-component` of the Core controller that implements it, if one does: its full
   * specification is `@weiui/core/spec`'s entry of that component.
   */
  readonly component?: string;
}

/** A component no runtime exports yet: `pnpm check:parity` refuses a registry that has one. */
const NONE = { react: false, vue: false, svelte: false, elements: false } as const;

const coreComponents = Object.keys(componentParts);

function registryEntry(entry: CatalogEntry): ComponentRegistryEntry {
  const component = coreComponentOf(entry, coreComponents);
  const derived =
    component === undefined ? undefined : componentParts[component as keyof typeof componentParts];
  return {
    name: entry.name,
    category: entry.category,
    portability: entry.portability,
    parts: derived ?? entry.parts ?? ["root"],
    frameworks: componentFrameworks[entry.name] ?? NONE,
    status: entry.status ?? "stable",
    notes: entry.notes,
    ...(derived === undefined ? {} : { component }),
  };
}

/** Every component: the hand-written catalog, with the parts Core's specification derives. */
export const componentRegistry: readonly ComponentRegistryEntry[] =
  componentCatalog.map(registryEntry);

export function getComponentMetadata(name: string): ComponentRegistryEntry | undefined {
  return componentRegistry.find(
    (entryItem) => entryItem.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
  );
}
export function listComponentsForFramework(
  framework: WeiFramework,
): readonly ComponentRegistryEntry[] {
  return componentRegistry.filter((entryItem) => entryItem.frameworks[framework]);
}
