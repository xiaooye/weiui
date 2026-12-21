import { componentSpecs } from "./spec.generated";
import type { ComponentSpec } from "./types";

export type {
  ComponentFacts,
  ComponentSpec,
  ComponentStability,
  SpecAttribute,
  SpecKeyboardScenario,
  SpecMethod,
  SpecOption,
  SpecPart,
} from "./types";
export { componentSpecs };

/** The specification of one Core controller, by its name (`Accordion`, `SidebarSubmenu`…). */
export function getComponentSpec(name: string): ComponentSpec | undefined {
  const wanted = name.toLowerCase();
  return componentSpecs.find((spec) => spec.name.toLowerCase() === wanted);
}

/**
 * The specifications of every controller whose parts carry `component` as their
 * `data-wui-component`: a component may take more than one (`sidebar`: Sidebar, SidebarSubmenu).
 */
export function specsOfComponent(component: string): readonly ComponentSpec[] {
  return componentSpecs.filter((spec) => spec.component === component);
}
/** An authored part, with any parts the runtime inserts around its children. */
export interface PartLocation {
  component: string;
  part?: string | undefined;
  wraps?: readonly PartLocation[] | undefined;
}

/**
 * Locate a part inside its controller. Ancestors are nearest first. A nested
 * controller owns a new set of IDs, including when its root is a named part.
 * Unknown ancestry is inconclusive, as in a snippet without the enclosing root.
 */
export function partPlacement(
  child: PartLocation,
  ancestors: readonly PartLocation[],
): { owner: number; parent: string; valid: boolean } | undefined {
  const family = getComponentSpec(child.component)?.component;
  if (!family || !child.part || child.part === "root") return undefined;
  const specs = specsOfComponent(family);
  const definition = specs.find((spec) =>
    spec.parts.some((p) => !p.unmarked && p.name === child.part),
  );
  const part = definition?.parts.find((p) => !p.unmarked && p.name === child.part);
  if (!definition || !part?.parent) return undefined;
  const rootOf = (spec: ComponentSpec) =>
    spec.parts.find((p) => p.methods.includes("getRootProps"))?.name ?? "root";
  const owner = rootOf(definition);
  function nameOf(location: PartLocation) {
    const spec = getComponentSpec(location.component);
    if (spec?.component !== family) return undefined;
    return location.part === "root" && spec ? rootOf(spec) : location.part;
  }
  let valid: boolean | undefined;
  for (const [index, ancestor] of ancestors.entries()) {
    const name = nameOf(ancestor);
    if (!name) continue;
    for (const current of [...(ancestor.wraps ?? []).map(nameOf), name]) {
      if (!current || valid !== undefined) continue;
      if (current === part.parent) valid = true;
      else if (part.parent !== "root" && !part.via?.includes(current)) valid = false;
    }
    if (name === "root" || (owner !== child.part && name === owner))
      return { owner: index, parent: part.parent, valid: valid === true };
  }
  return undefined;
}
