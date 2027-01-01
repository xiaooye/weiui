/*
 * A validated tree as the view a person would write, before any language: elements with their
 * props, conditions, lists, handlers. Every expression in it is already JavaScript, the same for
 * every runtime; `react.ts` prints it as TSX, and another runtime's printer reads the same.
 */

import type { Catalog } from "../catalog/catalog";
import type { CatalogComponent, PropType } from "../catalog/types";
import { isComputed } from "../expr";
import type { GenEvent, GenMotion, GenNode, GenTree, JsonObject, JsonValue } from "../format";
import { parsePointer } from "../json";
import { layoutProps } from "../layout/props";
import { flowOf, type NodeFlow } from "../layout/rules";
import { parseRef } from "../refs";
import { escapeRegExp } from "../regexp";
import { BLOCK } from "../validate";
import type { Doc } from "./doc";
import {
  binding,
  condition,
  expression,
  flat,
  literal,
  member,
  type Names,
  orElse,
  pointerCode,
  pointerPieces,
  quote,
  type ScopeNames,
} from "./expression";
import { MISSING } from "./runtimes.generated";
import {
  CHARTS,
  type Emit,
  emitOf,
  exportOf,
  type InsideEmit,
  MEDIA_IMAGE,
  RUNTIME_NAMES,
  type Runtime,
  SPANS,
} from "./table";

/** One problem with compiling a view: a validation error, or what the output has no form for. */
export interface Issue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
  readonly hint: string;
  readonly nodeId?: string;
  readonly severity: "error" | "warning";
}

export type View =
  | {
      readonly kind: "element";
      readonly name: string;
      readonly props: readonly Prop[];
      readonly children: readonly View[];
    }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "code"; readonly code: string }
  | {
      readonly kind: "if";
      readonly test: string;
      readonly yes: readonly View[];
      readonly other: readonly View[];
    }
  | {
      readonly kind: "each";
      readonly list: string;
      readonly item: string;
      readonly index: string | undefined;
      readonly body: View;
    }
  /** What plays its way in and out: one that is there on a condition, or a list's items. */
  | {
      readonly kind: "presence";
      readonly motion: readonly Prop[];
      readonly body: View;
      readonly when?: {
        readonly test: string;
        /** The variables it is drawn from, to keep as they last were while it leaves. */
        readonly keep: readonly string[];
      };
      readonly each?: {
        readonly list: string;
        readonly item: string;
        readonly index: string | undefined;
        readonly key: string;
        readonly test?: string;
      };
    }
  /** Several in one place; `key` where a list needs one. */
  | { readonly kind: "fragment"; readonly key?: string; readonly children: readonly View[] };

/** A prop by the name React gives it; the other printers know theirs from it. */
export interface Prop {
  readonly name: string;
  readonly value: Value;
  /** It holds the component's state. */
  readonly state?: true;
}

export type Value =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "code"; readonly code: Doc }
  /** Elements given as a prop: a slot. */
  | { readonly kind: "view"; readonly views: readonly View[] }
  | { readonly kind: "object"; readonly entries: readonly (readonly [string, Value])[] }
  | { readonly kind: "list"; readonly items: readonly ListItem[] }
  /** A function: what the user did, or what the component draws. */
  | { readonly kind: "handler"; readonly param?: string; readonly body: readonly Doc[] }
  /** Elements drawn on demand. */
  | {
      readonly kind: "draw";
      readonly views: readonly View[];
      /** While this does not hold, `other` is given instead. */
      readonly test?: string;
      readonly other?: Value;
    }
  /** The row at `index` of `list`, its item named `item`. */
  | {
      readonly kind: "row";
      readonly list: string;
      readonly item: string;
      readonly views: readonly View[];
    }
  | { readonly kind: "spread"; readonly code: string };

export interface ListItem {
  readonly value: Value;
  readonly when?: string;
  readonly each?: {
    readonly list: string;
    readonly item: string;
    readonly index: string | undefined;
  };
}

export interface Built {
  readonly view: View;
  readonly names: Names;
  /** The runtime's exports the view uses, by its subpath (`""` is the root). */
  readonly imports: ReadonlyMap<string, ReadonlySet<string>>;
  /** Blocks used: the name written in the code → the block. */
  readonly blocks: ReadonlyMap<string, string>;
  /** Whether it holds functions: handlers, or what a list draws. */
  readonly interactive: boolean;
}

/** Words an item's variable may not be: the component's own, and what the code may import. */
const RESERVED: readonly string[] = (
  "data actions set locale timeZone value open checked collapsed event chosen index each " +
  "isTrue isEmpty equals concat join length contains slice divide remainder round sum least most " +
  "toNumber errorText formatNumber formatDate formatRelative formatList plural toDay fromDay toDays fromDays " +
  "await break case catch class const continue debugger default delete do else enum export extends " +
  "false finally for function if implements import in instanceof interface let new null package " +
  "private protected public return static super switch this throw true try typeof var void while with yield"
).split(" ");

const MOTION = ["preset", "direction", "speed", "easing", "appear", "stagger"] as const;

const code = (text: Doc): Value => ({ kind: "code", code: text });
const text = (value: string): Value => ({ kind: "text", text: value });

function singular(word: string): string {
  if (/ies$/.test(word)) return `${word.slice(0, -3)}y`;
  if (/(ss|us|is)$/.test(word) || !/s$/.test(word)) return word;
  return word.replace(/(?<=(?:ch|sh|x|ss))es$|s$/, "");
}

export function pascal(name: string): string {
  const joined = name.replace(/(?:^|[^A-Za-z0-9]+)([A-Za-z0-9])/g, (_, c: string) =>
    c.toUpperCase(),
  );
  return /^[A-Z]/.test(joined) ? joined : `Block${joined}`;
}

/** How many elements `views` come to, as code. */
function countOf(views: readonly View[]): string {
  let fixed = 0;
  const counted: string[] = [];
  for (const view of views) {
    if (view.kind === "each" || (view.kind === "presence" && view.each !== undefined)) {
      const { list, item, index } =
        view.kind === "each" ? view : (view.each as NonNullable<typeof view.each>);
      const test =
        view.kind === "presence"
          ? view.each?.test
          : view.body.kind === "if"
            ? view.body.test
            : undefined;
      counted.push(
        test === undefined
          ? `${list}.length`
          : `${list}.filter((${item}${index === undefined ? "" : `, ${index}`}) => ${test}).length`,
      );
    } else if (view.kind === "if" || view.kind === "presence") {
      const test = view.kind === "if" ? view.test : (view.when?.test ?? "true");
      const [yes, no] = view.kind === "if" ? [view.yes, view.other] : [[view.body], []];
      counted.push(`(${test} ? ${countOf(yes)} : ${countOf(no)})`);
    } else fixed++;
  }
  if (fixed > 0 || counted.length === 0) counted.push(String(fixed));
  return counted.join(" + ");
}

/** When `view` draws something; `undefined` when it always does. */
function testOf(view: View): string | undefined {
  if (view.kind === "if") return view.other.length === 0 ? view.test : undefined;
  if (view.kind === "presence" && view.when !== undefined)
    return view.when.test === "true" ? undefined : view.when.test;
  const each = view.kind === "each" ? view : view.kind === "presence" ? view.each : undefined;
  if (each === undefined) return undefined;
  const test =
    view.kind === "each"
      ? view.body.kind === "if"
        ? view.body.test
        : undefined
      : view.kind === "presence"
        ? view.each?.test
        : undefined;
  if (test === undefined) return `${each.list}.length > 0`;
  const params = `${each.item}${each.index === undefined || !mentions(test, each.index) ? "" : `, ${each.index}`}`;
  return `${each.list}.some((${params}) => ${test})`;
}

/** What fills a slot: nothing at all, and so no place kept for it, while none of it is there. */
function filling(views: readonly View[]): readonly View[] {
  const [only] = views;
  if (views.length === 0 || (views.length === 1 && only?.kind === "if")) return views;
  const tests = views.map(testOf);
  // One of a pair, this or not this, is always there.
  if (tests.some((test) => test === undefined || tests.includes(`!${test}`))) return views;
  const each = [...new Set(tests as string[])];
  const test =
    each.length === 1
      ? (each[0] as string)
      : each.map((one) => (/ \?\??\s/.test(one) ? `(${one})` : one)).join(" || ");
  return [{ kind: "if", test, yes: views, other: [] }];
}

/** Whether what `view` prints names `name`. */
const mentions = (view: unknown, name: string): boolean =>
  new RegExp(`(?<![\\w$])${escapeRegExp(name)}(?![\\w$-])`).test(JSON.stringify(view));

/** `view` told from its siblings by `key` (code). */
export const keyed = (view: View, key: string): View =>
  view.kind === "element"
    ? { ...view, props: [{ name: "key", value: code(key) }, ...view.props] }
    : { kind: "fragment", key, children: [view] };

export function build(
  tree: GenTree,
  catalog: Catalog,
  issues: Issue[],
  target: Runtime = "react",
): Built {
  const names: Names = {
    ops: new Set(),
    data: false,
    set: false,
    locale: false,
    timeZone: false,
    actions: new Set(),
    refs: new Set(),
  };
  const imports = new Map<string, Set<string>>();
  const blocks = new Map<string, string>();
  let interactive = false;

  const use = (name: string, from = "") => {
    const found = imports.get(from) ?? new Set<string>();
    found.add(name);
    imports.set(from, found);
    return name;
  };
  const issue = (node: GenNode, path: string, message: string, hint: string, kind = "no-form") => {
    issues.push({
      code: kind,
      path: `nodes.${node.id}${path === "" ? "" : `.${path}`}`,
      message,
      hint,
      nodeId: node.id,
      severity: "error",
    });
  };
  const op = (name: string, argument: string) => {
    names.ops.add(name);
    return `${name}(${argument})`;
  };

  /** The names inside a repeat of `node`. */
  const inner = (node: GenNode, scope: ScopeNames | undefined): ScopeNames => {
    const each = node.each as NonNullable<GenNode["each"]>;
    const ref = parseRef(each.in);
    const last = ref?.segments[ref.segments.length - 1] ?? "item";
    const taken = new Set(RESERVED);
    let depth = 0;
    for (let current = scope; current !== undefined; current = current.parent) {
      taken.add(current.item);
      taken.add(current.index);
      depth++;
    }
    const guess =
      each.as ??
      singular(last).replace(/[^A-Za-z0-9]+(.)?/g, (_, c?: string) => (c ?? "").toUpperCase());
    const base = /^[a-z]\w*$/i.test(guess) ? guess[0]?.toLowerCase() + guess.slice(1) : "item";
    let item = taken.has(base) ? `${base}Item` : base;
    for (let n = 2; taken.has(item); n++) item = `${base}${n}`;
    return {
      parent: scope,
      as: each.as,
      item,
      index: depth === 0 ? "index" : `${item}Index`,
      indexed: false,
      list: (ref === undefined ? undefined : pointerPieces(ref, scope)) ?? [],
    };
  };
  const listOf = (node: GenNode, scope: ScopeNames | undefined) =>
    binding(node.each?.in ?? "", scope, names).code;
  const keyOf = (node: GenNode, scope: ScopeNames): string => {
    const pointer = node.each?.key;
    if (pointer === undefined) {
      scope.indexed = true;
      return scope.index;
    }
    return (parsePointer(pointer) ?? []).reduce(member, scope.item);
  };

  const motionProps = (motion: GenMotion): Prop[] =>
    MOTION.flatMap((name): Prop[] => {
      const value = motion[name];
      if (value === undefined || value === false) return [];
      return [{ name, value: typeof value === "string" ? text(value) : code(String(value)) }];
    });
  /** Whether `motion` says how the node comes and goes, beside its own children's shift. */
  const comes = (motion: GenMotion | undefined): motion is GenMotion =>
    motion !== undefined && MOTION.some((name) => motion[name] !== undefined);
  /** A child id as what stands in its place: its element, a condition, a list. */
  const place = (id: string, scope: ScopeNames | undefined, flow: NodeFlow): View[] => {
    const node = tree.nodes.get(id);
    if (node === undefined) return [];
    if (node.each !== undefined) return repeat(node, scope, flow);
    const own = self(node, scope, flow);
    const test = node.when === undefined ? undefined : condition(node.when, scope, names);
    if (comes(node.motion) && (test !== undefined || node.motion.appear === true)) {
      use("PresenceGroup", "motion");
      const keep: string[] = [];
      for (let current = scope; current !== undefined; current = current.parent)
        keep.unshift(current.item, current.index);
      return [
        {
          kind: "presence",
          motion: motionProps(node.motion),
          body: own,
          when: {
            test: test ?? "true",
            keep: ["data", ...keep].filter((name) => mentions([own, test], name)),
          },
        },
      ];
    }
    return [test === undefined ? own : { kind: "if", test, yes: [own], other: [] }];
  };

  const repeat = (node: GenNode, scope: ScopeNames | undefined, flow: NodeFlow): View[] => {
    const own = inner(node, scope);
    const list = listOf(node, scope);
    const key = keyOf(node, own);
    const item = self(node, own, flow);
    const shown = node.when === undefined ? undefined : condition(node.when, own, names);
    const at = { list, item: own.item, index: own.indexed ? own.index : undefined };
    const body = keyed(item, key);
    const each: View = {
      kind: "each",
      ...at,
      body: shown === undefined ? body : { kind: "if", test: shown, yes: [body], other: [] },
    };
    if (comes(node.motion)) use("PresenceGroup", "motion");
    const drawn: View = comes(node.motion)
      ? {
          kind: "presence",
          motion: motionProps(node.motion),
          body: item,
          each: { ...at, key, ...(shown === undefined ? {} : { test: shown }) },
        }
      : each;
    const empty = node.each?.empty;
    if (empty === undefined) return [drawn];
    let some = `${list}.length > 0`;
    if (node.when !== undefined) {
      const tested = { ...own, indexed: false };
      const test = condition(node.when, tested, names);
      some = `${list}.some((${tested.item}${tested.indexed ? `, ${tested.index}` : ""}) => ${test})`;
    }
    const other = place(empty, scope, flow);
    // A list whose items leave stays until the last one has.
    return drawn === each
      ? [{ kind: "if", test: some, yes: [each], other }]
      : [
          drawn,
          {
            kind: "if",
            test: node.when === undefined ? `${list}.length === 0` : `!${some}`,
            yes: other,
            other: [],
          },
        ];
  };

  /** A node where it shows: its placeholder, its error or itself. */
  const self = (node: GenNode, scope: ScopeNames | undefined, flow: NodeFlow): View => {
    let view = element(node, scope, flow);
    if (node.error !== undefined) {
      const found = binding(node.error, scope, names);
      view = {
        kind: "if",
        test: condition(node.error, scope, names),
        yes: [
          {
            kind: "element",
            name: use("Alert"),
            props: [{ name: "color", value: text("destructive") }],
            children: [{ kind: "code", code: op("errorText", found.code) }],
          },
        ],
        other: [view],
      };
    }
    if (node.loading !== undefined) {
      view = {
        kind: "if",
        test: condition(node.loading, scope, names),
        yes: [{ kind: "element", name: use("Skeleton"), props: [], children: [] }],
        other: [view],
      };
    }
    return view;
  };

  /** What an event of `node` calls; `value` is the new value as code. */
  const calls = (
    node: GenNode,
    event: GenEvent,
    scope: ScopeNames | undefined,
    value?: string,
  ): Doc[] => {
    const handler = node.on[event];
    if (handler === undefined) return [];
    names.actions.add(handler.action);
    const call = member("actions", handler.action);
    const params = paramsOf(handler.params ?? {}, scope);
    if (value !== undefined)
      params.push(value === "value" || value.startsWith("...") ? value : `value: ${value}`);
    if (params.length === 0) return [`${call}()`];
    const shape = literal(handler.params ?? {}, compute(scope));
    if (value === undefined) return [[`${call}(`, shape, ")"]];
    return [[`${call}(`, objectOf(params), ")"]];
  };
  const compute = (scope: ScopeNames | undefined) => (value: JsonValue) =>
    isComputed(value) ? expression(value, scope, names).code : undefined;
  const paramsOf = (params: JsonObject, scope: ScopeNames | undefined): Doc[] =>
    Object.entries(params).map(([key, value]) => {
      const doc = literal(value, compute(scope));
      return doc === key ? key : [`${/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key)}: `, doc];
    });
  const objectOf = (entries: readonly Doc[]): Doc => [
    "{ ",
    ...entries.flatMap((entry, index) => (index === 0 ? [entry] : [", ", entry])),
    " }",
  ];

  const handler = (name: string, body: readonly Doc[], param?: string): Prop => {
    interactive = true;
    return { name, value: { kind: "handler", body, ...(param === undefined ? {} : { param }) } };
  };

  const dated = (type: PropType | undefined, node: GenNode, found: string): string =>
    type?.type === "string" &&
    type.format === "date" &&
    (node.component === "Calendar" || node.component === "DatePicker")
      ? `${op("toDay", found)} ?? undefined`
      : found;

  /** A node's own props but its state, by name: as written, bound, or a slot's elements. */
  const own = (
    node: GenNode,
    entry: CatalogComponent,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
  ): Map<string, Value> => {
    const out = new Map<string, Value>();
    for (const name of new Set([...Object.keys(node.props), ...Object.keys(node.bind)])) {
      if (name === entry.state || name === "children") continue;
      const written = node.props[name];
      const bound = node.bind[name];
      const type = entry.props[name]?.type;
      if (bound !== undefined) {
        const found = binding(bound, scope, names);
        out.set(
          name,
          code(
            dated(
              type,
              node,
              written === undefined || !found.missing
                ? found.code
                : orElse(found, flat(literal(written))),
            ),
          ),
        );
      } else if (typeof written === "string") {
        const date = dated(type, node, quote(written));
        out.set(name, date === quote(written) ? text(written) : code(date));
      } else if (written !== undefined) out.set(name, code(literal(written)));
    }
    const ref = out.get("ref");
    if (ref !== undefined) {
      if (ref.kind !== "text" || scope !== undefined || node.each !== undefined)
        issue(
          node,
          "props.ref",
          "A ref is one element's.",
          "Name it on a node that does not repeat.",
        );
      else {
        names.refs.add(ref.text);
        interactive = true;
        out.set("ref", code(member("refs?", ref.text)));
      }
    }
    for (const [slot, ids] of Object.entries(node.slots)) {
      out.set(slot, { kind: "view", views: filling(ids.flatMap((id) => place(id, scope, flow))) });
    }
    return out;
  };

  /** The state prop and what follows a change of it. */
  const stateProps = (
    node: GenNode,
    entry: CatalogComponent,
    emit: Emit,
    scope: ScopeNames | undefined,
  ): Prop[] => {
    const { state } = emit;
    const name = entry.state;
    if (state === undefined || name === undefined) return [];
    const out: Prop[] = [];
    const days = node.component === "Calendar" || node.component === "DatePicker";
    const range = days && node.props.mode === "range";
    const [prop, change] = range ? ["range", "onRangeChange"] : [state.prop ?? name, state.change];
    const as = (found: string) => (days ? op(range ? "toDays" : "toDay", found) : found);
    const bound = node.bind[name];
    const written = node.props[name];
    let write: string | undefined;
    if (bound !== undefined) {
      out.push({ name: prop, value: code(as(binding(bound, scope, names).code)), state: true });
      const ref = typeof bound === "string" ? bound : "ref" in bound ? bound.ref : undefined;
      write = ref === undefined ? undefined : pointerCode(ref, scope);
    } else if (written !== undefined) {
      const start = state.initial === undefined || range ? prop : state.initial;
      out.push({
        name: start,
        value: days
          ? code(as(flat(literal(written))))
          : typeof written === "string"
            ? text(written)
            : code(literal(written)),
      });
    } else if (node.component === "Tabs") {
      const first = firstTab(node);
      if (first !== undefined) out.push({ name: "defaultValue", value: text(first) });
    } else if (entry.props[name]?.required === true || node.component === "FilterBar") {
      issue(
        node,
        `bind.${name}`,
        `${entry.name} holds no state of its own.`,
        `Bind ${name} to the application's data.`,
        "unbound-state",
      );
    }
    const isOpen = ["open", "checked", "collapsed"].includes(name);
    const param = isOpen ? name : "value";
    const given = days ? op(range ? "fromDays" : "fromDay", param) : param;
    if (change !== undefined) {
      const body: Doc[] = [];
      if (write !== undefined) {
        names.set = true;
        body.push(`set(${write}, ${given})`);
      }
      // One of several is one text to an action, whatever the component's type allows.
      const single = node.component === "ToggleGroup" && node.props.type !== "multiple";
      body.push(...calls(node, "change", scope, single ? `String(${given})` : given));
      if (node.on.dismiss !== undefined && emit.on?.dismiss === undefined) {
        for (const call of calls(node, "dismiss", scope)) body.push([`if (!${param}) `, call]);
      }
      if (body.length > 0) out.push(handler(change, body, param));
    }
    if (state.closes !== undefined) {
      const body: Doc[] = [];
      if (write !== undefined) {
        names.set = true;
        body.push(`set(${write}, false)`);
      }
      body.push(...calls(node, "dismiss", scope));
      if (body.length > 0) out.push(handler(state.closes, body));
    }
    return out;
  };

  const firstTab = (node: GenNode): string | undefined => {
    if (typeof node.children === "string") return undefined;
    for (const id of node.children) {
      const child = tree.nodes.get(id);
      if (child?.component === "Tabs.trigger" && typeof child.props.value === "string")
        return child.props.value;
      const found = child === undefined ? undefined : firstTab(child);
      if (found !== undefined) return found;
    }
    return undefined;
  };

  /** The children of `node` that are parts it takes as data. */
  const partsOf = (node: GenNode, part: string): GenNode[] =>
    typeof node.children === "string"
      ? []
      : node.children.flatMap((id) => {
          const child = tree.nodes.get(id);
          return child?.component === `${node.component.split(".")[0]}.${part}` ? [child] : [];
        });

  const items = (
    owner: GenNode,
    emit: NonNullable<Emit["items"]>,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
    presses: Doc[],
  ): Value => ({
    kind: "list",
    items: partsOf(owner, emit.part).map((node): ListItem => {
      const entry = catalog.components.get(node.component) as CatalogComponent;
      const within = node.each === undefined ? scope : inner(node, scope);
      const props = own(node, entry, within, flow);
      const entries: [string, Value][] = Object.entries(emit.fixed ?? {}).flatMap(
        ([key, value]): [string, Value][] => (props.has(key) ? [] : [[key, text(value)]]),
      );
      let by = props.get(emit.by ?? "");
      if (emit.by === "id") {
        by =
          node.each === undefined || within === undefined
            ? text(node.id)
            : code(`String(${keyOf(node, within)})`);
        entries.push(["id", by]);
      }
      for (const [name, value] of props) entries.push([emit.rename?.[name] ?? name, value]);
      const nested = partsOf(node, emit.part);
      if (nested.length > 0) entries.push(["children", items(node, emit, within, flow, presses)]);
      if (node.on.press !== undefined && emit.press !== undefined && by !== undefined) {
        const same =
          by.kind === "text" ? quote(by.text) : by.kind === "code" ? String(by.code) : "''";
        const [call] = calls(node, "press", within);
        if (call !== undefined && (node.each === undefined || within === undefined)) {
          presses.push([`if (chosen.${emit.by} === ${same}) `, call]);
        } else if (call !== undefined && within !== undefined) {
          presses.push(
            `const ${within.item} = ${listOf(node, scope)}.find((${within.item}) => ${same} === chosen.${emit.by})`,
            [`if (${within.item} !== undefined) `, call],
          );
        }
      }
      const when = node.when === undefined ? undefined : condition(node.when, within, names);
      return {
        value: { kind: "object", entries },
        ...(when === undefined ? {} : { when }),
        ...(node.each === undefined || within === undefined
          ? {}
          : {
              each: {
                list: listOf(node, scope),
                item: within.item,
                index: within.indexed ? within.index : undefined,
              },
            }),
      };
    }),
  });

  const childrenOf = (node: GenNode, scope: ScopeNames | undefined, flow: NodeFlow): View[] => {
    if (node.bind.children !== undefined) {
      return [{ kind: "code", code: binding(node.bind.children, scope, names).code }];
    }
    if (typeof node.children === "string") {
      return node.children === "" ? [] : [{ kind: "text", text: node.children }];
    }
    return node.children.flatMap((id) => place(id, scope, flow));
  };

  const element = (node: GenNode, scope: ScopeNames | undefined, parent: NodeFlow): View => {
    const entry = catalog.components.get(node.component) as CatalogComponent;
    const emit = emitOf(node.component);
    const flow = flowOf(entry.flow, node.props);
    if (target !== "react" && MISSING[target].includes(node.component)) {
      issue(
        node,
        "component",
        `WeiUI for ${RUNTIME_NAMES[target]} has no ${node.component}.`,
        "Use another component, or a Block.",
        "not-in-runtime",
      );
      return { kind: "fragment", children: [] };
    }
    const props = own(node, entry, scope, flow);
    const box = layoutProps(node.layout, parent);
    for (const found of box.problems)
      issue(node, `layout.${found.path}`, found.message, found.hint);
    for (const [name, value] of Object.entries(box.own))
      if (!props.has(name)) props.set(name, code(literal(value as JsonValue)));

    // What goes on the element whatever it is.
    const attributes: Prop[] = [];
    if (node.show?.from !== undefined)
      attributes.push({ name: "data-wui-show-from", value: text(node.show.from) });
    if (node.show?.until !== undefined)
      attributes.push({ name: "data-wui-show-until", value: text(node.show.until) });
    if (node.live !== undefined) attributes.push({ name: "aria-live", value: text(node.live) });
    if (
      emit.boxless === true &&
      (attributes.length > 0 || box.item !== undefined || comes(node.motion))
    ) {
      issue(
        node,
        "",
        `${node.component} draws no element of its own.`,
        "Put layout, show, live and motion on what it holds, or on a Stack around it.",
      );
    }

    let view = written(node, entry, emit, scope, flow, props, attributes);
    if (node.on.submit !== undefined && emit.on?.submit === undefined) {
      interactive = true;
      view = {
        kind: "element",
        name: "form",
        props: [
          {
            name: "onSubmit",
            value: {
              kind: "handler",
              param: "event",
              body: ["event.preventDefault()", ...calls(node, "submit", scope)],
            },
          },
        ],
        children: [view],
      };
    }
    if (box.item !== undefined) {
      view = {
        kind: "element",
        name: use(box.item.component),
        props: [
          { name: "asChild", value: code("true") },
          ...Object.entries(box.item.props).map(([name, value]) => ({
            name,
            value: typeof value === "string" ? text(value) : code(String(value)),
          })),
        ],
        children: [view],
      };
    }
    if (node.motion?.shift === true) {
      view = { kind: "element", name: use("Shift", "motion"), props: [], children: [view] };
    }
    return view;
  };

  /** The component itself, by its form. */
  const written = (
    node: GenNode,
    entry: CatalogComponent,
    emit: Emit,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
    props: Map<string, Value>,
    attributes: readonly Prop[],
  ): View => {
    if (node.component === BLOCK) return block(node, scope, flow, attributes);
    const name = () => use(exportOf(node.component), emit.from);
    const take = (...keys: string[]): Prop[] =>
      keys.flatMap((key) => {
        const value = props.get(key);
        props.delete(key);
        return value === undefined ? [] : [{ name: key, value }];
      });
    const events = (skip: readonly GenEvent[] = []): Prop[] =>
      Object.entries(emit.on ?? {}).flatMap(([event, prop]): Prop[] => {
        if (skip.includes(event as GenEvent)) return [];
        const gives = emit.gives?.includes(event as GenEvent) === true;
        const param = emit.spreads === true ? "given" : "value";
        const value = emit.spreads === true ? "...given" : param;
        const body = calls(node, event as GenEvent, scope, gives ? value : undefined);
        return body.length === 0 ? [] : [handler(prop, body, gives ? param : undefined)];
      });
    /** The parts a component is written with around, or instead of, its children. */
    const inside = (parts: readonly InsideEmit[]): View[] =>
      parts.map((part) => ({
        kind: "element",
        name: use(part.as, emit.from),
        props: [],
        children: part.holds === true ? childrenOf(node, scope, flow) : inside(part.inside ?? []),
      }));
    const rest = (): Prop[] => [...props].map(([key, value]) => ({ name: key, value }));
    const at: Prop[] =
      node.at === undefined
        ? []
        : [{ name: "at", value: code(literal(node.at as JsonObject, compute(scope))) }];
    const fixed: Prop[] = Object.entries(emit.fixed ?? {}).map(([key, value]) => ({
      name: key,
      value: code(literal(value)),
    }));
    const drawn = (given: readonly Prop[], children: readonly View[]): View => ({
      kind: "element",
      name: name(),
      props: given,
      children,
    });

    switch (emit.form) {
      case "select": {
        const outer = take(
          ...[...props.keys()].filter((key) => /^(?:aria|data)-|^(?:role|title|id)$/.test(key)),
        );
        const placeholder = props.get("placeholder");
        props.delete("placeholder");
        const shown = chosen(node, scope, placeholder);
        return drawn(
          [...rest(), ...stateProps(node, entry, emit, scope)],
          [
            {
              kind: "element",
              name: use("SelectTrigger"),
              props: [...outer, ...attributes],
              children: [
                {
                  kind: "element",
                  name: use("SelectValue"),
                  props: shown === undefined ? [] : [{ name: "placeholder", value: shown }],
                  children: [],
                },
              ],
            },
            {
              kind: "element",
              name: use("SelectContent"),
              props: [],
              children: childrenOf(node, scope, flow),
            },
          ],
        );
      }
      case "media": {
        const picture = props.get("image");
        const image = take(...MEDIA_IMAGE).map((prop) => [prop.name, prop.value] as const);
        props.delete("image");
        if (image.length > 0 && !image.some(([key]) => key === "alt"))
          image.push(["alt", text("")]);
        interactive ||= picture !== undefined;
        const other: Value = image.length === 0 ? code("null") : { kind: "object", entries: image };
        const pictured = picture?.kind === "view" ? picture.views : undefined;
        const [lone] = pictured ?? [];
        const value: Value =
          pictured === undefined
            ? other
            : pictured.length === 1 && lone?.kind === "if" && lone.other.length === 0
              ? { kind: "draw", views: pictured, test: lone.test, other }
              : { kind: "draw", views: pictured };
        return drawn(
          [{ name: "image", value }, ...rest(), ...events(), ...attributes],
          childrenOf(node, scope, flow),
        );
      }
      case "load":
        return load(node, scope, flow, props, name);
      case "stepper":
        return drawn([...rest(), ...attributes], steps(node, scope, flow));
      case "virtual":
        return virtual(node, scope, flow, [...rest(), ...events(), ...attributes], name);
      case "chart":
        return chart(node, props, attributes, scope);
      case "messages": {
        const messages = childrenOf(node, scope, flow);
        return drawn(
          [{ name: "count", value: code(countOf(messages)) }, ...rest(), ...attributes],
          messages,
        );
      }
      case "confirmation": {
        const answers = (["approve", "deny", "edit"] as const).flatMap((part) => {
          const [answer] = partsOf(node, part);
          const body = answer === undefined ? [] : calls(answer, "press", scope);
          return body.length === 0 ? [] : [handler(`on${pascal(part)}`, body)];
        });
        return drawn([...rest(), ...answers, ...attributes], []);
      }
      case "source": {
        const link = take("linkTarget");
        const source: Value = {
          kind: "object",
          entries: [
            ...(props.has("type") ? [] : [["type", text("source")] as const]),
            ...(props.has("sourceId") ? [] : [["sourceId", text(node.id)] as const]),
            ...props,
          ],
        };
        return drawn([{ name: "source", value: source }, ...link, ...attributes], []);
      }
      default: {
        const presses: Doc[] = [];
        const data: Prop[] =
          emit.items === undefined || partsOf(node, emit.items.part).length === 0
            ? []
            : [{ name: emit.items.prop, value: items(node, emit.items, scope, flow, presses) }];
        const press: Prop[] =
          presses.length === 0 || emit.items?.press === undefined
            ? []
            : [handler(emit.items.press, presses, "chosen")];
        const children =
          emit.inside !== undefined
            ? inside(emit.inside)
            : emit.items === undefined && entry.children !== "none"
              ? childrenOf(node, scope, flow)
              : [];
        if (props.has("asChild")) {
          const [only] = children;
          if (children.length !== 1 || only?.kind !== "element")
            issue(
              node,
              "props.asChild",
              "asChild is its one child, always there.",
              "Give it one node without when, each, loading, error or motion; put those on this one.",
            );
        }
        const as = SPANS.has(node.component) ? props.get("as") : undefined;
        if (as?.kind === "text") {
          props.delete("as");
          const inner: View = { kind: "element", name: as.text, props: [], children };
          return drawn(
            [{ name: "asChild", value: code("true") }, ...rest(), ...at, ...attributes],
            [inner],
          );
        }
        return drawn(
          [
            ...fixed,
            ...rest(),
            ...data,
            ...at,
            ...stateProps(node, entry, emit, scope),
            ...events(),
            ...press,
            ...attributes,
          ],
          children,
        );
      }
    }
  };

  const block = (
    node: GenNode,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
    attributes: readonly Prop[],
  ): View => {
    const name = String(node.props.name ?? "");
    const component = pascal(name);
    blocks.set(component, name);
    const given = node.props.params;
    const params: Prop[] =
      typeof given === "object" && given !== null && !Array.isArray(given)
        ? Object.entries(given).map(([key, value]) => ({
            name: key,
            value: typeof value === "string" ? text(value) : code(literal(value, compute(scope))),
          }))
        : [];
    if (node.bind.params !== undefined) {
      params.push({
        name: "params",
        value: { kind: "spread", code: binding(node.bind.params, scope, names).code },
      });
    }
    for (const [slot, ids] of Object.entries(node.slots)) {
      const views = filling(ids.flatMap((id) => place(id, scope, flow)));
      params.push({ name: slot, value: { kind: "view", views } });
    }
    return {
      kind: "element",
      name: component,
      props: [...params, ...attributes],
      children: childrenOf(node, scope, flow),
    };
  };

  /** What a closed Select shows: the chosen item's text, found among its items. */
  const chosen = (
    node: GenNode,
    scope: ScopeNames | undefined,
    placeholder: Value | undefined,
  ): Value | undefined => {
    const bound = node.bind.value;
    const value =
      bound !== undefined
        ? binding(bound, scope, names).code
        : typeof node.props.value === "string"
          ? quote(node.props.value)
          : undefined;
    if (value === undefined) return placeholder;
    let fixed = "";
    const found: string[] = [];
    for (const item of partsOf(node, "item")) {
      const within = item.each === undefined ? scope : inner(item, scope);
      const id =
        item.bind.value !== undefined
          ? binding(item.bind.value, within, names).code
          : quote(String(item.props.value ?? ""));
      const label =
        item.bind.children !== undefined
          ? binding(item.bind.children, within, names).code
          : typeof item.children === "string"
            ? quote(item.children)
            : undefined;
      if (label === undefined) continue;
      if (item.each === undefined || within === undefined) {
        if (id === value)
          return typeof item.children === "string" ? text(item.children) : code(label);
        fixed += `${value} === ${id} ? ${label} : `;
      } else {
        const list = `${listOf(item, scope)}.find((${within.item}) => ${id} === ${value})`;
        found.push(
          label.startsWith(`${within.item}.`)
            ? `${list}?.${label.slice(within.item.length + 1)}`
            : `${listOf(item, scope)}.flatMap((${within.item}) => (${id} === ${value} ? [${label}] : []))[0]`,
        );
      }
    }
    const last =
      placeholder === undefined
        ? undefined
        : placeholder.kind === "text"
          ? quote(placeholder.text)
          : placeholder.kind === "code"
            ? String(placeholder.code)
            : undefined;
    const tail = [...found, ...(last === undefined ? [] : [last])].join(" ?? ");
    if (fixed === "" && tail === "") return undefined;
    return code(`${fixed}${tail === "" ? "undefined" : tail}`);
  };

  const load = (
    node: GenNode,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
    props: Map<string, Value>,
    name: () => string,
  ): View => {
    const state = props.get("state");
    const ready = (): View => {
      const children = childrenOf(node, scope, flow);
      const [only] = children;
      return children.length === 1 && only !== undefined ? only : { kind: "fragment", children };
    };
    if (state?.kind === "text" && state.text === "ready") return ready();
    const label = props.get("retryLabel");
    props.delete("retryLabel");
    const retry = calls(node, "press", scope);
    const given: Prop[] = [...props].map(([key, value]) => ({ name: key, value }));
    if (label !== undefined && retry.length > 0) {
      interactive = true;
      given.push({
        name: "retry",
        value: {
          kind: "object",
          entries: [
            ["label", label],
            ["onClick", { kind: "handler", body: retry }],
          ],
        },
      });
    }
    const other: View = { kind: "element", name: name(), props: given, children: [] };
    if (state?.kind !== "code") return other;
    return {
      kind: "if",
      test: `${String(state.code)} === 'ready'`,
      yes: [ready()],
      other: [other],
    };
  };

  const steps = (node: GenNode, scope: ScopeNames | undefined, flow: NodeFlow): View[] => {
    const all = partsOf(node, "step");
    const lists = all.filter((step) => step.each !== undefined || step.when !== undefined);
    if (lists.length > 0 && (all.length > 1 || all[0]?.when !== undefined)) {
      issue(
        node,
        "children",
        "Its steps are neither all written nor one list.",
        "Give one step with each, or every step as written.",
      );
      return [];
    }
    const entry = catalog.components.get("Stepper.step") as CatalogComponent;
    const step = (one: GenNode, within: ScopeNames | undefined, index: string): View => ({
      kind: "element",
      name: use("Step"),
      props: [
        ...[...own(one, entry, within, flow)].map(([key, value]) => ({ name: key, value })),
        { name: "index", value: code(index) },
      ],
      children: [],
    });
    const separator = (index: string): View => ({
      kind: "element",
      name: use("StepSeparator"),
      props: [{ name: "index", value: code(index) }],
      children: [],
    });
    const [only] = all;
    if (only?.each !== undefined) {
      const within = inner(only, scope);
      within.indexed = true;
      return [
        {
          kind: "each",
          list: listOf(only, scope),
          item: within.item,
          index: within.index,
          body: {
            kind: "fragment",
            key: keyOf(only, within),
            children: [
              {
                kind: "if",
                test: `${within.index} > 0`,
                yes: [separator(`${within.index} - 1`)],
                other: [],
              },
              step(only, within, within.index),
            ],
          },
        },
      ];
    }
    return all.flatMap((one, index) => [
      ...(index === 0 ? [] : [separator(String(index - 1))]),
      step(one, scope, String(index)),
    ]);
  };

  const virtual = (
    node: GenNode,
    scope: ScopeNames | undefined,
    flow: NodeFlow,
    given: readonly Prop[],
    name: () => string,
  ): View => {
    const child = Array.isArray(node.children) ? tree.nodes.get(node.children[0] ?? "") : undefined;
    if (child?.each === undefined || node.children.length !== 1) {
      issue(
        node,
        "children",
        "A VirtualList holds one child with each.",
        "Give it one repeated child.",
      );
      return { kind: "fragment", children: [] };
    }
    interactive = true;
    const within = { ...inner(child, scope), index: "index" };
    const list = listOf(child, scope);
    const body = self(child, within, flow);
    const row: View =
      child.when === undefined
        ? body
        : { kind: "if", test: condition(child.when, within, names), yes: [body], other: [] };
    const pointer = child.each.key === undefined ? undefined : parsePointer(child.each.key);
    const key =
      pointer === undefined
        ? undefined
        : pointer.length === 0
          ? `${list}[index]`
          : pointer
              .slice(1)
              .reduce(
                member,
                `${list}[index]?.${member("", pointer[0] as string).replace(/^\./, "")}`,
              );
    const view: View = {
      kind: "element",
      name: name(),
      props: [
        { name: "count", value: code(`${list}.length`) },
        ...(key === undefined
          ? []
          : [
              {
                name: "getKey",
                value: { kind: "handler", param: "index", body: [`${key} ?? index`] } as Value,
              },
            ]),
        ...given,
        {
          name: "children",
          value: {
            kind: "row",
            list,
            item: within.item,
            views: [row],
          },
        },
      ],
      children: [],
    };
    const empty = child.each.empty;
    return empty === undefined
      ? view
      : {
          kind: "if",
          test: `${list}.length > 0`,
          yes: [view],
          other: place(empty, scope, flow),
        };
  };

  const chart = (
    node: GenNode,
    props: Map<string, Value>,
    attributes: readonly Prop[],
    scope: ScopeNames | undefined,
  ): View => {
    const kind = node.props.kind;
    if (typeof kind !== "string" || node.bind.kind !== undefined) {
      issue(
        node,
        "bind.kind",
        "Which chart it is must be written.",
        "Give props.kind, and one Chart per kind with when.",
      );
    }
    const which = String(kind);
    props.delete("kind");
    if (["pie", "donut", "radar"].includes(which)) {
      props.delete("stacked");
      props.delete("showBrush");
      const x = String(node.props.xKey ?? "name");
      props.delete("xKey");
      if (which === "radar") props.set("angleKey", text(x));
      else {
        const [series] = Array.isArray(node.props.dataKeys) ? node.props.dataKeys : [];
        props.delete("dataKeys");
        const rows =
          node.bind.data === undefined
            ? flat(literal(node.props.data ?? []))
            : binding(node.bind.data, scope, names).code;
        props.set(
          "data",
          code(
            `${rows}.map((row) => ({ name: String(${member("row", x)}), value: ${member("row", String(series))} }))`,
          ),
        );
      }
    }
    return {
      kind: "element",
      name: use(CHARTS[which] ?? "BarChart", "chart"),
      props: [...[...props].map(([key, value]) => ({ name: key, value })), ...attributes],
      children: [],
    };
  };

  const root = tree.root === undefined ? [] : place(tree.root, undefined, flowOf(undefined, {}));
  const [only] = root;
  return {
    view: root.length === 1 && only !== undefined ? only : { kind: "fragment", children: root },
    names,
    imports,
    blocks,
    interactive: interactive || imports.has("motion"),
  };
}
