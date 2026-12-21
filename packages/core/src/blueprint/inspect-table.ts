/*
 * The table `inspect` reads (`src/inspect.generated.ts`, written by `pnpm spec:update`): each
 * part's development checks (`partChecks`, what every runtime's generator gives the part), with how
 * its element is found on a page. Nothing here is written by hand per component.
 */
import type { InspectedComponent, InspectedPart } from "../inspect";
import type { ComponentSpec } from "../spec/types";
import { type ComponentPlan, type PlanElement, partChecks, planElements } from "./plan";

/** How an element of a plan is found on a page: its `data-part`, else its first fixed class. */
function findOf(element: PlanElement): { part: string } | { find: string } | undefined {
  if (element.part !== undefined) return { part: element.part };
  const fixed = element.class?.find((each) => typeof each === "string");
  return fixed === undefined ? undefined : { find: `.${fixed}` };
}

/** The parts that hold `part`, nearest first, from the specification's `parent`. */
function holders(specs: readonly ComponentSpec[], component: string, part: string): string[] {
  const parentOf = (name: string) =>
    specs
      .filter((spec) => spec.component === component)
      .flatMap((spec) => spec.parts)
      .find((each) => each.name === name)?.parent;
  const out: string[] = [];
  for (let at = parentOf(part); typeof at === "string" && at !== "root"; at = parentOf(at)) {
    if (out.includes(at)) break;
    out.push(at);
  }
  return out;
}

/**
 * Every component with a part that has checks, and how `inspect` finds each. Throws for a part
 * whose element a page cannot tell (no `data-part`, no fixed class): `inspect` would miss it.
 */
export function inspectTable(
  plans: readonly ComponentPlan[],
  specs: readonly ComponentSpec[],
): InspectedComponent[] {
  const table: (InspectedComponent & { rootClass?: string })[] = [];
  for (const plan of plans) {
    const parts: InspectedPart[] = [];
    for (const part of plan.parts) {
      const diagnostics = partChecks(plan, part);
      if (diagnostics === undefined) continue;
      const found = findOf(diagnostics.element);
      if (found === undefined)
        throw new Error(`${part.name}: its checked element has no data-part and no fixed class`);
      const short = part.name.startsWith(plan.name) ? part.name.slice(plan.name.length) : "";
      const name =
        "part" in found
          ? found.part
          : part.root || short === ""
            ? "root"
            : short.charAt(0).toLowerCase() + short.slice(1);
      const within = "part" in found ? holders(specs, plan.component, found.part) : [];
      const tag = diagnostics.element.tag;
      parts.push({
        part: name,
        ...("find" in found ? { find: found.find } : {}),
        checks: diagnostics.checks,
        ...(within.length > 0 ? { within } : {}),
        ...(diagnostics.unlessAsChild && typeof tag === "string" ? { tag } : {}),
      });
    }
    if (parts.length === 0) continue;
    const rootPart = plan.parts.find((each) => each.root);
    const rootElement = rootPart && planElements(rootPart.render).find((each) => each.own);
    const root = rootElement && findOf(rootElement);
    const rootClass = rootElement?.class?.find((each) => typeof each === "string");
    table.push({
      name: plan.name,
      component: plan.component,
      ...(root === undefined ? {} : { root: "part" in root ? root.part : root.find }),
      parts,
      ...(typeof rootClass === "string" ? { rootClass } : {}),
    });
  }
  // Two components that mark a part alike (Checkbox and Switch, one controller): each is told
  // apart by its root's class (and its `wui-*` element).
  const key = (component: InspectedComponent, part: InspectedPart) =>
    part.find ?? `${component.component} ${part.part}`;
  const counts = new Map<string, number>();
  for (const component of table)
    for (const part of component.parts)
      counts.set(key(component, part), (counts.get(key(component, part)) ?? 0) + 1);
  return table.map(({ rootClass, ...component }) =>
    component.parts.some((part) => (counts.get(key(component, part)) ?? 0) > 1) &&
    rootClass !== undefined
      ? { ...component, scope: `.${rootClass}` }
      : component,
  );
}
