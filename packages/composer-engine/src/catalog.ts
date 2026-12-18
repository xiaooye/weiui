import { type ComponentKind, createCatalog, type PropType } from "@weiui/genui";
import { excluded, render } from "./catalog.generated.js";

export type Component = keyof typeof render;
export type Scalar = boolean | string | number;
/** What a prop holds in a document: JSON, of the type GenUI's catalog gives the prop. */
export type Value = Scalar | readonly Scalar[] | { readonly start: string; readonly end: string };
/** Where a prop goes when it is not written under its own name on the node's own element. */
export type Target =
  | { readonly as: string }
  | { readonly slot: string }
  | { readonly on: string; readonly as?: string };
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
  readonly description: string;
  readonly children: "none" | "text" | "nodes" | "text-or-nodes";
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
}

interface Rendering {
  readonly family: string;
  readonly marker?: string;
  readonly export: string;
  readonly to?: Readonly<Record<string, Target>>;
  readonly list?: Entry["list"];
  readonly defaults?: Readonly<Record<string, Scalar>>;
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

/** GenUI's default catalog: what a design document is validated against. */
export const rules = createCatalog();
export const components = Object.keys(render) as Component[];
export const isComponent = (name: string): name is Component => Object.hasOwn(render, name);
/** Registry components a design cannot hold, each with the reason. */
export const notInCatalog: Readonly<Record<string, string>> = excluded;

export const catalog = Object.fromEntries(
  components.map((name) => {
    const entry = rules.components.get(name);
    const made = rendering[name];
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
      description: entry.description,
      children: entry.children,
      accepts: [...entry.accepts].filter(isComponent),
      ...(entry.parent && isComponent(entry.parent) ? { parent: entry.parent } : {}),
      slots: Object.fromEntries(
        Object.entries(entry.slots).map(([slot, names]) => [slot, [...names].filter(isComponent)]),
      ),
      fields,
      ...(entry.state ? { state: entry.state } : {}),
      family: made.family,
      ...(made.marker ? { marker: made.marker } : {}),
      export: made.export,
      to: made.to ?? {},
      ...(made.list ? { list: made.list } : {}),
    };
    return [name, value];
  }),
) as Readonly<Record<Component, Entry>>;

/** Whether the component can hold child nodes (a Text does, unless it holds text). */
export const isContainer = (component: Component) => {
  const { children } = catalog[component];
  return children === "nodes" || children === "text-or-nodes";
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
  return Object.keys(entry.slots).find((slot) => entry.slots[slot]?.includes(child));
}
/** Whether `parent` takes `child`, as a child or in a slot. */
export const takes = (parent: Component, child: Component) =>
  catalog[parent].accepts.includes(child) || slotFor(parent, child) !== undefined;
