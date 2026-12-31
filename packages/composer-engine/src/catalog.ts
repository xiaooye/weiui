import type { WeiFramework } from "@weiui/core/registry";
import { type ComponentKind, createCatalog, type PropType } from "@weiui/genui";
import { extendedCatalog } from "@weiui/genui/extended";
import { createViewCatalog } from "@weiui/genui/host";
import type { FlowKind } from "@weiui/genui/layout";
import { excluded, render } from "./catalog.generated.js";

/**
 * What only a view holds, a screen an application writes as a document (`createViewCatalog`): a
 * document with one of these is a view (`isView`), read where the caller asks for them (`host`).
 */
export const HOST_COMPONENTS = [
  "List",
  "ListGroup",
  "ListItem",
  "MediaItem",
  "LoadState",
  "FilterBar",
  "Image",
  "Collapse",
  "Lyrics",
  "MediaBar",
  "PlayingMark",
  "Sparkline",
  "Prose",
  "IconTile",
  "ScrollArea",
  "VirtualList",
  "StackItem",
  "GridItem",
  "CollapsingHeader",
  "LocalTheme",
  "AppShellNotice",
  "AppShellPane",
  "AppShellIndex",
  "AppShellIndex.group",
  "AppShellIndex.item",
  "Block",
] as const;
export type HostComponent = (typeof HOST_COMPONENTS)[number];
export type Component = keyof typeof render | HostComponent;
export type Scalar = boolean | string | number;
/** A flat record of a list (a table's row, a chart's datum): GenUI's `record` parameter form. */
export type Row = Readonly<Record<string, Scalar | null>>;
/** What a prop holds in a document: JSON, of the type GenUI's catalog gives the prop. */
export type Value =
  Scalar | readonly Scalar[] | readonly Row[] | { readonly start: string; readonly end: string };
/** Where a prop goes when it is not written under its own name on the node's own element. */
export type Target =
  | { readonly as: string }
  | { readonly slot: string }
  | { readonly on: string; readonly as?: string }
  /** A key of the one object property the element takes (a source card's `source`). */
  | { readonly in: string }
  /** Read by the node's shape in plan.ts, as GenUI's adapter reads it (a chart's `kind`). */
  | { readonly read: true };
export interface Field {
  readonly key: string;
  readonly type: PropType;
  readonly description?: string;
  readonly required?: true;
  /** What the component shows when the document leaves it out. */
  readonly default?: Scalar;
}
/** One catalog name: what a document may write for it, and what it is in the four runtimes. */
export interface Entry {
  readonly name: Component;
  /** The component a part belongs to; its own name otherwise. */
  readonly owner: string;
  readonly part?: string;
  readonly kind: ComponentKind;
  /**
   * GenUI's status for it: `preview` is opt-in and may still change; `ecosystem` an integration
   * on a subpath of its own, which only React has (`reactOnly`).
   */
  readonly status: "stable" | "preview" | "ecosystem";
  readonly description: string;
  /** `node`: exactly one child node (an overlay's trigger holds the one Button that opens it). */
  readonly children: "none" | "text" | "nodes" | "text-or-nodes" | "node";
  readonly accepts: readonly Component[];
  /** For a part: what it sits directly in. */
  readonly parent?: Component;
  /** Named slots, each with what may fill it: a child node says which with its `slot`. */
  readonly slots: Readonly<Record<string, readonly Component[]>>;
  readonly fields: readonly Field[];
  /** The field that holds what the person changes: a design sets where it starts. */
  readonly state?: string;
  /** The element family, the part's `data-part` in it, and the name the other runtimes export. */
  readonly family: string;
  readonly marker?: string;
  readonly export: string;
  readonly to: Readonly<Record<string, Target>>;
  /** An item of a list its owner takes as data: the owner's prop, and keys named otherwise there. */
  readonly list?: { readonly prop: string; readonly rename?: Readonly<Record<string, string>> };
  /**
   * For a part that holds one node of its own element's kind: how that child takes the part's
   * element. `asChild`: the part offers it (React's and Vue's `asChild`, Svelte's `child`
   * snippet); `child`: the part has no element but its child.
   */
  readonly merge?: "asChild" | "child";
  /** A part that draws nothing of its own: its node names an action (a confirmation's approve). */
  readonly silent?: true;
  /** The runtimes that have it, where not all four do: code for another is refused. */
  readonly runtimes?: readonly WeiFramework[];
  /** For a part: the parts it must hold directly (a dialog's content, the title that names it). */
  readonly requires?: readonly Component[];
  /** For an opt-in component and its parts: what a host takes on by allowing it. */
  readonly optIn?: string;
  /** Only GenUI's React renderer draws it. */
  readonly reactOnly?: true;
  /** A flow container: how it lays out its children, what their `layout` resolves against. */
  readonly flow?: FlowKind;
  /**
   * GenUI's canvas draws it inside an element of its own, which is the node's box once it has a
   * layout: the four runtimes' code puts the layout's style on an element around it too.
   */
  readonly wrapper?: true;
}

interface Rendering {
  readonly family: string;
  readonly marker?: string;
  readonly export: string;
  readonly to?: Readonly<Record<string, Target>>;
  readonly list?: Entry["list"];
  readonly defaults?: Readonly<Record<string, Scalar>>;
  readonly merge?: Entry["merge"];
  readonly silent?: true;
  readonly runtimes?: readonly WeiFramework[];
  readonly wrapper?: true;
}
const rendering: Readonly<Record<string, Rendering>> = render;

/**
 * The type a design can hold for a prop. A range of dates in a component's state is a `Date`
 * pair in three runtimes and nothing an attribute can say, so `checkDocument` refuses it: such a
 * state is one date here, and whoever reads the catalog (the inspector, an agent) offers one.
 */
function designType(type: PropType, state: boolean): PropType {
  return state && type.type === "dateOrRange" ? { type: "string", format: "date" } : type;
}

export const components = Object.keys(render) as Component[];
/**
 * GenUI's catalog with every component it maps, opt-in and preview ones included: what a design
 * document is validated against. A design tool offers all of them; each opt-in one says its risk
 * (`optIn`), each one not stable its `status`. A node may carry a `layout`.
 */
export const rules = createCatalog({
  extend: extendedCatalog,
  preview: true,
  layout: true,
  motion: true,
  components: components.filter((name) => !name.includes(".")),
});
export const isComponent = (name: string): name is Component => Object.hasOwn(render, name);
/** The catalog of a view: every component, each prop as the component declares it, and Blocks. */
export const viewRules = createViewCatalog();
const hostNames: ReadonlySet<string> = new Set(HOST_COMPONENTS);
export const isHostComponent = (name: string): name is HostComponent => hostNames.has(name);
const isKnown = (name: string): name is Component => isComponent(name) || isHostComponent(name);
/** Registry components a design cannot hold, each with the reason. */
export const notInCatalog: Readonly<Record<string, string>> = excluded;

/** The risk of each opt-in component, which its parts share. */
const risks = new Map(
  [...rules.components.values()].flatMap((entry) =>
    entry.optIn ? [[entry.component, entry.optIn.risk] as const] : [],
  ),
);

export const catalog = Object.fromEntries(
  [...components, ...HOST_COMPONENTS].map((name) => {
    const host = isHostComponent(name);
    const entry = (host ? viewRules : rules).components.get(name);
    // No code of a design's is written for a host's component: a view is compiled by GenUI.
    const made: Rendering | undefined = host ? { family: "", export: name } : rendering[name];
    const isTaken = host ? isKnown : isComponent;
    if (!entry || !made) throw new Error(`Composer: ${name} is not in GenUI's catalog`);
    const fields = Object.entries(entry.props).map(
      ([key, prop]): Field => ({
        key,
        type: designType(prop.type, key === entry.state),
        ...(prop.description ? { description: prop.description } : {}),
        ...(prop.required ? { required: true } : {}),
        ...(made.defaults && key in made.defaults ? { default: made.defaults[key] } : {}),
      }),
    );
    const value: Entry = {
      name,
      owner: entry.component,
      ...(entry.part ? { part: entry.part } : {}),
      kind: entry.kind,
      status: entry.status,
      description: entry.description,
      children: entry.children,
      accepts: [...entry.accepts].filter(isTaken),
      ...(entry.parent && isTaken(entry.parent) ? { parent: entry.parent } : {}),
      slots: Object.fromEntries(
        Object.entries(entry.slots).map(([slot, names]) => [slot, [...names].filter(isTaken)]),
      ),
      fields,
      ...(entry.state ? { state: entry.state } : {}),
      family: made.family,
      ...(made.marker ? { marker: made.marker } : {}),
      export: made.export,
      to: made.to ?? {},
      ...(made.list ? { list: made.list } : {}),
      ...(made.merge ? { merge: made.merge } : {}),
      ...(made.silent ? { silent: true } : {}),
      ...(made.runtimes ? { runtimes: made.runtimes } : {}),
      ...(entry.requires?.length ? { requires: entry.requires.filter(isComponent) } : {}),
      ...(risks.get(entry.component) ? { optIn: risks.get(entry.component) } : {}),
      ...(entry.reactOnly ? { reactOnly: true } : {}),
      ...(entry.flow ? { flow: entry.flow } : {}),
      ...(made.wrapper ? { wrapper: true } : {}),
    };
    return [name, value];
  }),
) as Readonly<Record<Component, Entry>>;

/**
 * The fields a node may have: in a view also those a design is refused (a Grid's templates), as
 * the component declares them.
 */
export function fieldsOf(component: Component, view = false): readonly Field[] {
  const { fields } = catalog[component];
  if (!view || isHostComponent(component)) return fields;
  const known = new Set(fields.map((field) => field.key));
  const more = Object.entries(viewRules.components.get(component)?.props ?? {}).flatMap(
    ([key, prop]): Field[] =>
      known.has(key)
        ? []
        : [
            {
              key,
              type: prop.type,
              ...(prop.description ? { description: prop.description } : {}),
              ...(prop.required ? { required: true } : {}),
            },
          ],
  );
  return more.length ? [...fields, ...more] : fields;
}

/** What a component of a design takes of the host's: in a view only. */
const viewTakes = (parent: Component, child: Component): string | true | undefined => {
  if (!isHostComponent(child)) return undefined;
  const entry = viewRules.components.get(parent);
  if (!entry) return undefined;
  if ([...entry.accepts].includes(child)) return true;
  return Object.keys(entry.slots).find((slot) => [...(entry.slots[slot] ?? [])].includes(child));
};

/** Whether the component can hold child nodes (a Text does, unless it holds text). */
export const isContainer = (component: Component) => {
  const { children } = catalog[component];
  return children === "nodes" || children === "text-or-nodes" || children === "node";
};
/** Whether it can hold text. */
export const holdsText = (component: Component) => {
  const { children } = catalog[component];
  return children === "text" || children === "text-or-nodes";
};
/** The slot of `parent` a child component fills, when it is not one of its ordinary children. */
export function slotFor(parent: Component, child: Component): string | undefined {
  const entry = catalog[parent];
  if (entry.accepts.includes(child)) return undefined;
  const own = Object.keys(entry.slots).find((slot) => entry.slots[slot]?.includes(child));
  if (own !== undefined) return own;
  const slot = viewTakes(parent, child);
  return typeof slot === "string" ? slot : undefined;
}
/** Whether `parent` takes `child`, as a child or in a slot. */
export const takes = (parent: Component, child: Component) =>
  catalog[parent].accepts.includes(child) ||
  slotFor(parent, child) !== undefined ||
  viewTakes(parent, child) !== undefined;
