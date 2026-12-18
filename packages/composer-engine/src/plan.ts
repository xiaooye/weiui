import type { WeiFramework } from "@weiui/core/registry";
import { anatomies } from "./anatomy.generated.js";
import { partExport } from "./bindings.js";
import {
  type Component,
  catalog,
  type Entry,
  type Field,
  type Scalar,
  type Value,
} from "./catalog.js";
import type { DesignNode, Document } from "./document.js";

export type Runtime = WeiFramework;
export type Json = Scalar | null | readonly Json[] | { readonly [key: string]: Json };
/**
 * One node of what the four runtimes render: an element family's root or one of its parts, with
 * its props by their Core names. A calendar date is `{ $date: "YYYY-MM-DD" }`.
 */
export interface PlanNode {
  /** The design node, on its outermost plan node. */
  readonly id?: string;
  /** The anatomy family. */
  readonly family: string;
  /** The part's `data-part`; absent for the family's root. */
  readonly part?: string;
  /** What React, Vue and Svelte export it as. */
  readonly export: string;
  readonly props: Readonly<Record<string, Json>>;
  readonly slots?: Readonly<Record<string, readonly PlanChild[]>>;
  readonly children: readonly PlanChild[];
  /**
   * A part whose one child takes its element (an overlay's trigger and its Button): `asChild`
   * where the part offers it, `child` where the part has no element but that child.
   */
  readonly merge?: "asChild" | "child";
}
export type PlanChild = PlanNode | string;

interface Draft {
  id?: string;
  family: string;
  part?: string;
  export: string;
  props: Record<string, Json>;
  slots?: Record<string, PlanChild[]>;
  children: PlanChild[];
  merge?: "asChild" | "child";
}
/** Props a node gives a part it writes around its children, by the part's `data-part`. */
type Around = Readonly<Record<string, Readonly<Record<string, Json>>>>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A document's value as a plan holds it: a calendar date marked as one. */
function jsonOf(field: Field | undefined, value: Value): Json {
  const type = field?.type;
  const dated =
    type !== undefined &&
    ((type.type === "string" && type.format === "date") || type.type === "dateOrRange");
  if (typeof value === "string" && dated && DAY.test(value)) return { $date: value };
  if (Array.isArray(value)) return [...value];
  if (typeof value === "object" && value !== null) return { ...value };
  return value as Scalar;
}
const fieldOf = (entry: Entry, key: string) => entry.fields.find((field) => field.key === key);
const textOf = (children: readonly PlanChild[]) =>
  children.filter((child): child is string => typeof child === "string").join("");
const part = (
  owner: Draft,
  marker: string,
  props: Record<string, Json>,
  children: PlanChild[],
) => ({
  family: owner.family,
  part: marker,
  export: partExport(owner.family, marker),
  props,
  children,
});

/** The first value of a part of this family among the plan's descendants, not inside another. */
function firstValue(children: readonly PlanChild[], family: string, marker: string): Json {
  for (const child of children) {
    if (typeof child === "string") continue;
    if (child.family === family && child.part === marker) return child.props.value ?? null;
    if (child.family === family && child.part === undefined) continue;
    const inside = firstValue(child.children, family, marker);
    if (inside !== null) return inside;
  }
  return null;
}

/**
 * The structural shapes: the only rendering knowledge written by hand. Each mirrors its adapter
 * in GenUI's React renderer (packages/genui/src/react/adapters.tsx) for the static case: initial
 * values, no handlers. The parts they add are listed in bindings.ts's `surrounding`.
 */
const shapes: Partial<Record<Component, (plan: Draft, around: Around) => void>> = {
  // The trigger (named by `label`) shows the value or placeholder; the items sit in the content.
  Select(plan, around) {
    const chosen = plan.children.find(
      (child) =>
        typeof child !== "string" &&
        plan.props.defaultValue !== undefined &&
        child.props.value === plan.props.defaultValue,
    );
    // The list is not drawn until it opens: the trigger shows the chosen item's text meanwhile.
    const label = typeof chosen === "object" ? textOf(chosen.children) : "";
    const value = { ...around.value, ...(label ? { placeholder: label } : {}) };
    plan.children = [
      part(plan, "trigger", { ...around.trigger }, [part(plan, "value", value, [])]),
      part(plan, "content", {}, plan.children),
    ];
  },
  // Steps are numbered here, with a separator between two of them.
  Stepper(plan) {
    plan.children = plan.children.flatMap<PlanChild>((step, index) =>
      typeof step === "string"
        ? [step]
        : [
            ...(index === 0 ? [] : [part(plan, "separator", { index: index - 1 }, [])]),
            { ...step, props: { ...step.props, index } },
          ],
    );
  },
  Tabs(plan) {
    if (plan.props.defaultValue !== undefined) return;
    const first = firstValue(plan.children, plan.family, "trigger");
    if (first !== null) plan.props.defaultValue = first;
  },
  Slider(plan) {
    const value = plan.props.defaultValue;
    if (!Array.isArray(value)) return;
    if (value.length === 1) plan.props.defaultValue = value[0] as Json;
    else if (value.length !== 2) delete plan.props.defaultValue;
  },
  ToggleGroup(plan) {
    const value = plan.props.defaultValue;
    if (plan.props.type === "multiple" || !Array.isArray(value)) return;
    if (value.length) plan.props.defaultValue = value[0] as Json;
    else delete plan.props.defaultValue;
  },
  Combobox(plan) {
    plan.props.allowCustomValue = false;
  },
};

/** The renderer only sees validated design data, never editor selection or source code. */
export function renderPlan(document: Document): PlanNode {
  const nodes = new Map(document.nodes.map((node) => [node.id, node]));
  const get = (id: string): DesignNode => {
    const node = nodes.get(id);
    if (!node) throw new Error(`Missing node ${id}`);
    return node;
  };
  const kids = (node: DesignNode) => (Array.isArray(node.children) ? node.children.map(get) : []);
  // An item of a list its owner takes as data: an object, its own items under `children`.
  const item = (node: DesignNode): Record<string, Json> => {
    const entry = catalog[node.component];
    const rename = entry.list?.rename ?? {};
    const out: Record<string, Json> = {};
    for (const [key, value] of Object.entries(node.props ?? {}))
      out[rename[key] ?? key] = jsonOf(fieldOf(entry, key), value);
    const inner = kids(node)
      .filter((child) => catalog[child.component].list)
      .map(item);
    if (inner.length) out.children = inner;
    return out;
  };
  const visit = (node: DesignNode): PlanNode => {
    const entry = catalog[node.component];
    const props: Record<string, Json> = {};
    const slots: Record<string, PlanChild[]> = {};
    const around: Record<string, Record<string, Json>> = {};
    for (const [key, value] of Object.entries(node.props ?? {})) {
      const data = jsonOf(fieldOf(entry, key), value);
      const to = entry.to[key];
      if (to === undefined) props[key] = data;
      else if ("slot" in to) {
        if (value !== "") slots[to.slot] = [String(value)];
      } else if ("on" in to) {
        around[to.on] = { ...around[to.on], [to.as ?? key]: data };
      } else props[to.as] = data;
    }
    const anatomy = anatomies[entry.family];
    if (!entry.marker && document.locale && anatomy && "locale" in anatomy.attributes)
      props.locale = document.locale;
    const lists: Record<string, Json[]> = {};
    for (const name of entry.accepts) {
      const list = catalog[name].list;
      if (list) lists[list.prop] = [];
    }
    const children: PlanChild[] = [];
    if (typeof node.children === "string") {
      if (node.children !== "") children.push(node.children);
    } else
      for (const child of kids(node)) {
        const list = catalog[child.component].list;
        if (list) {
          lists[list.prop] = [...(lists[list.prop] ?? []), item(child)];
          continue;
        }
        const planned = visit(child);
        if (child.slot !== undefined) slots[child.slot] = [...(slots[child.slot] ?? []), planned];
        else children.push(planned);
      }
    Object.assign(props, lists);
    const plan: Draft = {
      id: node.id,
      family: entry.family,
      ...(entry.marker ? { part: entry.marker } : {}),
      export: entry.export,
      props,
      ...(Object.keys(slots).length ? { slots } : {}),
      children,
      ...(entry.merge ? { merge: entry.merge } : {}),
    };
    shapes[node.component]?.(plan, around);
    return plan;
  };
  return visit(get(document.root));
}
