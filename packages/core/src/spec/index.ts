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
