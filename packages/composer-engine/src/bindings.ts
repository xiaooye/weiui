/*
 * What a build script and the preview pages need, without GenUI or the editor: the names a plan
 * can use in each runtime, the slots it can fill, and a plan printed as Elements markup. Data only,
 * derived from the generated catalog and anatomy; `@weiui/composer-engine/catalog` is this module.
 */
import { anatomies } from "./anatomy.generated.js";
import { modules, partSlots, render } from "./catalog.generated.js";
import {
  type Child,
  family,
  type InnerNode,
  type Printed,
  type Props,
  part,
  printMarkup,
  tag,
} from "./markup.generated.js";
import type { Json, PlanChild, PlanNode, Runtime } from "./plan.js";

export { anatomies };

interface Rendering {
  readonly family: string;
  readonly export: string;
  readonly runtimes?: readonly string[];
}
const rendering: Readonly<Record<string, Rendering>> = render;
/** Every catalog name a design may hold. */
export const components: readonly string[] = Object.keys(render);

/**
 * The parts a structural shape (plan.ts) writes around or between a node's children, by catalog
 * name, as GenUI's React adapters do (packages/genui/src/react/adapters.tsx).
 */
export const surrounding: Readonly<Record<string, readonly string[]>> = {
  Select: ["trigger", "value", "content"],
  Stepper: ["separator"],
  PromptInput: ["textarea", "toolbar", "submit"],
  PromptAttachments: ["pick", "list"],
  Reasoning: ["trigger", "content"],
  Citations: ["sources"],
};

/** The export a chart's `kind` draws with, as GenUI's chart adapter picks it (`KINDS`, chart.tsx). */
export const chartExports = {
  bar: "BarChart",
  line: "LineChart",
  area: "AreaChart",
  pie: "PieChart",
  donut: "DonutChart",
  radar: "RadarChart",
} as const;

const families: Readonly<Record<string, Readonly<Record<string, string>>>> = modules;
/** The entry a runtime exports a family from: `@weiui/react/ai`; the runtime's root otherwise. */
export function moduleOf(runtime: "react" | "vue" | "svelte", familyName: string): string {
  const path = families[familyName]?.[runtime];
  return path ? `${runtime}/${path}` : runtime;
}

/** Whether a runtime has a family: the registry's word, for a component not all four have. */
export function hasFamily(runtime: string, familyName: string): boolean {
  const owner = Object.values(rendering).find((made) => made.family === familyName);
  return owner?.runtimes === undefined || owner.runtimes.includes(runtime);
}

/** What React, Vue and Svelte export a family's part as. */
export function partExport(familyName: string, marker: string): string {
  const name = anatomies[familyName]?.parts[marker]?.name;
  if (name === undefined) throw new Error(`Composer: ${familyName} has no part ${marker}`);
  return name;
}

/** Every name a plan can give as `export`, with its family. */
const named = components.flatMap((name) => {
  const made = rendering[name] as Rendering;
  return [
    made.export,
    ...(surrounding[name] ?? []).map((marker) => partExport(made.family, marker)),
    ...(name === "Chart" ? Object.values(chartExports) : []),
  ].map((each) => [each, made.family] as const);
});
/** Every name a plan can give as `export`: what the JSX bindings import. */
export const jsxExports: readonly string[] = [...new Set(named.map(([name]) => name))];

/**
 * The names a runtime has, by the entry each comes from (`react/ai`; `elements` for Elements,
 * whose families `elementFamilies` lists): what its preview page binds.
 */
export function exportsIn(runtime: Runtime): Readonly<Record<string, readonly string[]>> {
  const out: Record<string, string[]> = {};
  for (const [name, family] of named) {
    if (!hasFamily(runtime, family)) continue;
    const unit = runtime === "elements" ? runtime : moduleOf(runtime, family);
    const list = out[unit] ?? [];
    if (!list.includes(name)) out[unit] = [...list, name];
  }
  return out;
}

/** The families no anatomy holds: components only some runtimes have, Elements not among them. */
export const elementless: readonly string[] = [
  ...new Set(
    named.map(([, family]) => family).filter((family) => !Object.hasOwn(anatomies, family)),
  ),
];

/** Every element family a plan can use: `define${name}` from `@weiui/elements/${file}`. */
export const elementFamilies: readonly { readonly name: string; readonly file: string }[] = [
  ...new Set(components.map((name) => (rendering[name] as Rendering).family)),
]
  .filter((name) => hasFamily("elements", name))
  .map((name) => {
    const anatomy = anatomies[name];
    if (anatomy === undefined) throw new Error(`Composer: no anatomy for ${name}`);
    return { name: anatomy.name, file: anatomy.file };
  });

const slotsIn = (nodes: readonly InnerNode[] = []): string[] =>
  nodes.flatMap((node) => ("slot" in node ? [node.slot] : slotsIn(node.children)));
/** Every named slot of the families a plan can use: what a plan's `slots` may name. */
export const slotNames: readonly string[] = [
  ...new Set([
    ...Object.values(anatomies).flatMap((anatomy) => [
      ...slotsIn(anatomy.own ? [anatomy.own] : anatomy.inner),
      ...Object.values(anatomy.parts).flatMap((each) => slotsIn(each.inner)),
    ]),
    ...partSlots,
  ]),
].filter((slot) => slot !== "default");

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A calendar date of a plan (`{ $date: "YYYY-MM-DD" }`), as its year, month (1-12) and day. */
export function dayOf(value: unknown): [number, number, number] | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const keys = Object.keys(value);
  const text = (value as { $date?: unknown }).$date;
  if (keys.length !== 1 || typeof text !== "string") return undefined;
  const match = DAY.exec(text);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

/** A plan's value as the runtimes take it: a date a `Date`, the rest as it is. */
export function nativeOf(value: Json): unknown {
  const day = dayOf(value);
  if (day) return new Date(day[0], day[1] - 1, day[2]);
  if (Array.isArray(value)) return value.map(nativeOf);
  if (typeof value === "object" && value !== null)
    return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, nativeOf(each)]));
  return value;
}

const complex = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  !(value instanceof Date) &&
  (!Array.isArray(value) || value.some((each) => typeof each === "object" && each !== null));

const PROPERTY = /^[a-z][a-z-]*$/;
const DECLARED = /^[\w %().*,+-]+$/;
/**
 * A plan's `style` as an attribute's text (`inline-size: 100%; flex: 1 1 0`). Its declarations come
 * from `layoutStyle`, over spacing units and percentages only; checked again here all the same.
 */
export function cssText(style: Readonly<Record<string, string>>): string {
  return Object.entries(style)
    .map(([property, value]) => {
      if (!PROPERTY.test(property) || !DECLARED.test(value))
        throw new Error(`Invalid style: ${property}`);
      return `${property}: ${value}`;
    })
    .join("; ");
}

/** A plan's `style` as React's: `inline-size` → `inlineSize`. */
export function reactStyle(style: Readonly<Record<string, string>>): Record<string, string> {
  cssText(style);
  return Object.fromEntries(
    Object.entries(style).map(([property, value]) => [
      property.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
      value,
    ]),
  );
}

/** A plan as Elements markup: its HTML, and the properties to set on the element of each id. */
export function markupOf(plan: PlanNode): Printed {
  // A node whose style goes around it is written inside a `<div>` that holds the style.
  const convert = (child: PlanChild): Child => {
    if (typeof child === "string" || child.style === undefined || !child.wrapper)
      return place(child);
    return tag("div", { style: cssText(child.style) }, place(child, true));
  };
  /**
   * The node's own markup, its style on its box: a family's element, which carries the family's
   * classes; for a family whose element holds its own (`<wui-button>`'s `<button>`), that one,
   * the element around it boxless (`display: contents`), as the other runtimes have no element
   * there; a part's element; the tag of a family written as HTML.
   */
  const place = (child: PlanChild, around = false): Child => {
    if (typeof child === "string") return child;
    const css = child.style === undefined || around ? undefined : cssText(child.style);
    // Elements has no `asChild`: an element of one family is never another's part (a button
    // marked `data-part` is no wui-button's own). The part is written as itself, holding what its
    // one child holds; a part that has no element of its own (a tooltip's trigger) is given that
    // child's own element, as a plain tag.
    const only = child.children[0];
    const visual = anatomies[child.family]?.visual !== undefined;
    if (child.merge && child.part !== undefined && typeof only === "object") {
      const held = only.children.map(convert);
      const own = anatomies[only.family]?.own;
      const props = Object.fromEntries(
        Object.entries(child.props).map(([key, value]) => [key, nativeOf(value)]),
      ) as Props;
      // The one child is the part's element: its style is that element's.
      const style = only.style === undefined ? css : cssText(only.style);
      return child.merge === "child" && own
        ? part(
            child.part,
            props,
            tag(own.tag, { ...own.attrs, ...(style ? { style } : {}) }, ...held),
          )
        : part(child.part, style ? { ...props, $host: { style } } : props, ...held);
    }
    const props: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(child.props)) props[key] = nativeOf(value);
    const slots = child.slots
      ? Object.fromEntries(
          Object.entries(child.slots).map(([slot, list]) => [slot, list.map(convert)]),
        )
      : undefined;
    const anatomy = anatomies[child.family];
    // A part that sits in a part the design has no node for (a speed dial's actions in its menu,
    // which the family draws itself in the other runtimes) is written inside it, as Elements' markup
    // asks: consecutive ones share one.
    const children: Child[] = [];
    let run: { parent: string; list: Child[] } | undefined;
    for (const each of child.children) {
      const parent =
        child.part === undefined && typeof each === "object" && each.family === child.family
          ? anatomy?.parts[each.part ?? ""]?.parent
          : undefined;
      if (parent === undefined) {
        run = undefined;
        children.push(convert(each));
        continue;
      }
      if (run?.parent !== parent) {
        run = { parent, list: [] };
        children.push(part(parent, {}, run.list));
      }
      run.list.push(convert(each));
    }
    const own = child.part === undefined && anatomy?.own !== undefined;
    const host: Record<string, string> = { ...child.host };
    if (css !== undefined) {
      if (visual || own) props.style = css;
      if (own) host.style = "display: contents";
      else if (!visual) host.style = css;
    }
    const given = { ...props, ...(slots ? { $slots: slots } : {}) } as Props;
    if (child.part !== undefined)
      return part(
        child.part,
        Object.keys(host).length ? { ...given, $host: host } : given,
        ...children,
      );
    // Complex values are set as properties, on the element of the design node's id.
    const set = Object.entries(props).some(
      ([key, value]) => anatomy?.properties.includes(key) || complex(value),
    );
    if (set && child.id !== undefined) host.id = child.id;
    return family(
      child.family,
      Object.keys(host).length ? ({ ...given, $host: host } as Props) : given,
      ...children,
    );
  };
  return printMarkup(anatomies, convert(plan));
}
