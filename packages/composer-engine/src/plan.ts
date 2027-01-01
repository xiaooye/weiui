import type { WeiFramework } from "@weiui/core/registry";
import {
  flowOf,
  type LayoutProps,
  type LayoutStyle,
  layoutProps,
  layoutStyle,
  type NodeFlow,
} from "@weiui/genui/layout";
import { anatomies } from "./anatomy.generated.js";
import { chartExports, partExport } from "./bindings.js";
import {
  type Component,
  catalog,
  type Entry,
  type Field,
  type Scalar,
  type Value,
} from "./catalog.js";
import { type DesignNode, type Document, flowIn } from "./document.js";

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
  /**
   * On a design node's outermost plan node: its box, as CSS declarations (`inline-size`,
   * `max-inline-size`, `flex`…, logical properties, kebab-case) in the order `layoutStyle` of
   * `@weiui/genui/layout` gives them, a later one refining an earlier one. From its `layout`, for
   * the parent it is in; `position: relative` on one a child is positioned against. Absent when
   * there is nothing to declare.
   */
  readonly style?: LayoutStyle;
  /**
   * `style` goes on an element of its own around the node (a `<div>`), not on the node's: its
   * component has no box that takes it there, and GenUI's canvas draws it so too.
   */
  readonly wrapper?: true;
  /**
   * The same box for code that carries no style: the item around the node (`StackItem` in a Stack,
   * `GridItem` in a Grid) and the node's own props, with what of its layout neither can say.
   */
  readonly box?: LayoutProps;
  /** Attributes of the node's outermost element: the rooms it is shown in. */
  readonly host?: Readonly<Record<string, string>>;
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
  style?: LayoutStyle;
  wrapper?: true;
  box?: LayoutProps;
  host?: Record<string, string>;
}
/** Props a node gives a part it writes around its children, by the part's `data-part`. */
type Around = Readonly<Record<string, Readonly<Record<string, Json>>>>;
/** Props only the node's shape reads, as its adapter does (a chart's `kind`). */
type Read = Readonly<Record<string, Json>>;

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

const rowsOf = (value: Json | undefined) =>
  Array.isArray(value)
    ? value.filter(
        (row): row is Readonly<Record<string, Json>> =>
          typeof row === "object" && row !== null && !Array.isArray(row),
      )
    : [];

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
 * in GenUI's React renderer (packages/genui/src/react/adapters.tsx, and ai.tsx and chart.tsx where
 * said) for the static case: initial values, no handlers. The parts they add are listed in
 * bindings.ts's `surrounding`.
 */
const shapes: Partial<Record<Component, (plan: Draft, around: Around, read: Read) => void>> = {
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
  // ai.tsx, PromptInput: the box writes its textarea, and its toolbar with the send button.
  PromptInput(plan) {
    plan.children = [
      part(plan, "textarea", {}, []),
      part(plan, "toolbar", {}, [part(plan, "submit", {}, [])]),
    ];
  },
  // ai.tsx, PromptAttachments: the pick button, then the list of what is attached.
  PromptAttachments(plan) {
    plan.children = [part(plan, "pick", {}, []), part(plan, "list", {}, [])];
  },
  // ai.tsx, MessageList: `count` is the number of its Message children.
  MessageList(plan) {
    plan.props.count = plan.children.filter((child) => typeof child !== "string").length;
  },
  // ai.tsx, Reasoning: its trigger, then its text in its content.
  Reasoning(plan) {
    plan.children = [part(plan, "trigger", {}, []), part(plan, "content", {}, plan.children)];
  },
  // ai.tsx, Citations: every item is a source, listed by its sources part.
  Citations(plan) {
    plan.props.sources = rowsOf(plan.props.sources).map((source) => ({
      ...source,
      type: "source",
    }));
    plan.children = [part(plan, "sources", {}, [])];
  },
  // ai.tsx, SourceCard: its fields are one source, cited by the node's id.
  SourceCard(plan) {
    const source = rowsOf([plan.props.source ?? {}])[0];
    plan.props.source = { ...source, type: "source", sourceId: plan.id ?? "" };
  },
  // chart.tsx, Chart: `kind` picks the export; a pie or donut draws one slice per row of the
  // first series, a radar chart's axes are `xKey`.
  Chart(plan, _around, read) {
    const kind = typeof read.kind === "string" && Object.hasOwn(chartExports, read.kind);
    const chosen = kind ? (read.kind as keyof typeof chartExports) : "bar";
    plan.export = chartExports[chosen];
    const { data, dataKeys, xKey, stacked, showBrush, ...common } = plan.props;
    const rows = rowsOf(data);
    const keys = Array.isArray(dataKeys)
      ? dataKeys.filter((key): key is string => typeof key === "string")
      : [];
    const x = typeof xKey === "string" ? xKey : "name";
    if (chosen === "pie" || chosen === "donut") {
      const [series] = keys;
      const slices = rows.flatMap((row) => {
        const value = series === undefined ? undefined : row[series];
        return typeof value === "number" ? [{ name: String(row[x] ?? ""), value }] : [];
      });
      plan.props = { ...common, data: slices };
    } else if (chosen === "radar")
      plan.props = { ...common, data: rows, dataKeys: keys, angleKey: x };
    else
      plan.props = {
        ...common,
        ...(stacked === undefined ? {} : { stacked }),
        ...(showBrush === undefined ? {} : { showBrush }),
        data: rows,
        dataKeys: keys,
        xKey: x,
      };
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
  const visit = (node: DesignNode, parent: NodeFlow): PlanNode => {
    const entry = catalog[node.component];
    const flow = flowIn(node);
    const props: Record<string, Json> = {};
    const slots: Record<string, PlanChild[]> = {};
    const around: Record<string, Record<string, Json>> = {};
    const inside: Record<string, Record<string, Json>> = {};
    const read: Record<string, Json> = {};
    for (const [key, value] of Object.entries(node.props ?? {})) {
      const data = jsonOf(fieldOf(entry, key), value);
      const to = entry.to[key];
      if (to === undefined) props[key] = data;
      else if ("slot" in to) {
        if (value !== "") slots[to.slot] = [String(value)];
      } else if ("on" in to) {
        around[to.on] = { ...around[to.on], [to.as ?? key]: data };
      } else if ("in" in to) inside[to.in] = { ...inside[to.in], [key]: data };
      else if ("read" in to) read[key] = data;
      else props[to.as] = data;
    }
    Object.assign(props, inside);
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
        // A part that draws nothing: its node only names an action, which a design does not run.
        if (catalog[child.component].silent) continue;
        const list = catalog[child.component].list;
        if (list) {
          lists[list.prop] = [...(lists[list.prop] ?? []), item(child)];
          continue;
        }
        const planned = visit(child, flow);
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
    // Its box in its parent, as GenUI's renderer gives it (`@weiui/genui/layout`).
    const style = layoutStyle(node.layout, parent.flow, {
      wrap: parent.wrap,
      absoluteChild: kids(node).some((child) => child.layout?.position === "absolute"),
    });
    if (Object.keys(style).length) {
      plan.style = style;
      if (entry.wrapper) plan.wrapper = true;
    }
    if (node.layout !== undefined) plan.box = layoutProps(node.layout, parent);
    if (node.at !== undefined) plan.props.at = node.at as Json;
    if (node.show !== undefined) {
      plan.host = Object.fromEntries(
        Object.entries(node.show).map(([side, size]) => [`data-wui-show-${side}`, size]),
      );
    }
    shapes[node.component]?.(plan, around, read);
    return plan;
  };
  return visit(get(document.root), flowOf(undefined, {}));
}
