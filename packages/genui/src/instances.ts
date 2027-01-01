/*
 * A tree as it shows, framework-neutral: every node resolved against the data (its bindings read
 * and checked, its expressions computed, its `when` decided), every repeat expanded into one
 * instance per item. The renderer resolves nodes one by one with `resolveNode` and asks
 * `expandTree` only how many items each repeat may show; `toPlainText` and form submission walk
 * the whole expansion.
 *
 * Expansion is bounded twice: a repeat shows at most `maxItems` items, and a repeat stops adding
 * items once `maxRenderedNodes` instances are shown in all, so nested repeats cannot multiply past
 * the limit. Each cut is a `too-many-items` warning.
 */

import type { Catalog } from "./catalog/catalog";
import type { CatalogComponent } from "./catalog/types";
import { computeJson, type ExprContext, evaluate, formOf, truthy } from "./expr";
import { propOf } from "./fields";
import {
  type GenBinding,
  type GenError,
  type GenNode,
  type GenTree,
  genError,
  type JsonObject,
  type JsonValue,
} from "./format";
import { defineOwn, isPlainObject, parsePointer } from "./json";
import { cachedKeys, parseRef, type Resolved, resolveRef, type Scope } from "./refs";
import { BLOCK, checkValue } from "./validate";

/** What every node of one rendering reads: the data, the language, the user's unbound state. */
export interface RenderEnv {
  readonly data: JsonObject;
  readonly locale: string;
  readonly timeZone?: string;
  /** The value of an unbound state prop the user changed, by instance key. */
  readonly local?: (key: string, own: JsonValue | undefined) => JsonValue | undefined;
}

/** A node instance's identity: its id, and the keys of the items of the repeats around it. */
export function instanceKey(id: string, scope: Scope | undefined): string {
  const keys: string[] = [];
  for (let current = scope; current !== undefined; current = current.parent)
    keys.unshift(current.key);
  return keys.length === 0 ? id : `${id}@${keys.join("/")}`;
}

export function contextOf(env: RenderEnv, scope: Scope | undefined, catalog: Catalog): ExprContext {
  return {
    data: env.data,
    scope,
    locale: env.locale,
    ...(env.timeZone === undefined ? {} : { timeZone: env.timeZone }),
    maxString: catalog.limits.maxStringLength,
    ...(catalog.trusted ? { budget: Number.POSITIVE_INFINITY } : {}),
  };
}

/** A binding read: a data reference's value and path, or an expression's value (no path). */
export function readBinding(
  binding: GenBinding,
  scope: Scope | undefined,
  env: RenderEnv,
  catalog: Catalog,
): Resolved {
  const reference =
    typeof binding === "string"
      ? binding
      : formOf(binding) === "ref"
        ? (binding as { ref: string }).ref
        : undefined;
  if (reference !== undefined) {
    const ref = parseRef(reference);
    return ref === undefined
      ? { value: undefined, path: undefined }
      : resolveRef(ref, scope, env.data);
  }
  const value = evaluate(binding, contextOf(env, scope, catalog));
  return { value, path: undefined };
}

/** A node resolved where it shows: whether it shows, its props, its text, its state. */
export interface ResolvedNode {
  readonly shown: boolean;
  /** Its props, bound and computed values checked and in place. */
  readonly props: Readonly<Record<string, JsonValue>>;
  /** Its text, computed or as written; `undefined` when its children are nodes. */
  readonly text: string | undefined;
  readonly loading: boolean;
  /** The error that stands in its place: text, or `true` for the host's generic message. */
  readonly error: string | true | undefined;
  /** Where its state prop writes, when it is bound to data. */
  readonly statePath: readonly string[] | undefined;
}

const HIDDEN: ResolvedNode = {
  shown: false,
  props: {},
  text: undefined,
  loading: false,
  error: undefined,
  statePath: undefined,
};

/**
 * `node` resolved in `scope`: `when` decided, every binding read or computed and checked like a
 * prop (a value the prop refuses leaves the node's own), the state from data or the user's unbound
 * change, `loading` and `error` decided. Never throws.
 */
export function resolveNode(
  node: GenNode,
  entry: CatalogComponent | undefined,
  scope: Scope | undefined,
  env: RenderEnv,
  catalog: Catalog,
): ResolvedNode {
  if (node.when !== undefined && !truthy(readBinding(node.when, scope, env, catalog).value)) {
    return HIDDEN;
  }
  const props: Record<string, JsonValue> = {};
  for (const [key, value] of Object.entries(node.props)) defineOwn(props, key, value);
  let text = typeof node.children === "string" ? node.children : undefined;
  let statePath: readonly string[] | undefined;
  for (const [prop, binding] of Object.entries(node.bind)) {
    const read = readBinding(binding, scope, env, catalog);
    if (prop === "children") {
      if (typeof read.value === "string") text = read.value.slice(0, catalog.limits.maxTextLength);
      else if (typeof read.value === "number" && Number.isFinite(read.value))
        text = String(read.value);
      continue;
    }
    const def = propOf(entry, prop, catalog);
    if (def === undefined) continue;
    if (prop === entry?.state && read.path !== undefined) statePath = read.path;
    if (read.value === undefined || read.value === null) continue;
    // The application's own data is what its components take: given as it is.
    if (catalog.trusted) {
      defineOwn(props, prop, read.value);
      continue;
    }
    const checked = checkValue(
      read.value,
      def.type,
      catalog,
      `nodes.${node.id}.bind.${prop}`,
      node.id,
    );
    if ("value" in checked) defineOwn(props, prop, checked.value);
  }
  if (node.component === BLOCK) {
    const written = node.props.params;
    const bound = node.bind.params === undefined ? undefined : props.params;
    props.params = {
      ...(isPlainObject(written)
        ? (computeJson(written, contextOf(env, scope, catalog)) as object)
        : {}),
      ...(isPlainObject(bound) ? bound : {}),
    } as JsonObject;
  }
  if (catalog.trusted && node.at !== undefined)
    props.at = computeJson(node.at as JsonObject, contextOf(env, scope, catalog));
  const state = entry?.state;
  if (state !== undefined && statePath === undefined && env.local !== undefined) {
    const local = env.local(instanceKey(node.id, scope), node.props[state]);
    if (local !== undefined) defineOwn(props, state, local);
  }
  const loading =
    node.loading !== undefined && truthy(readBinding(node.loading, scope, env, catalog).value);
  let error: string | true | undefined;
  if (node.error !== undefined) {
    const value = readBinding(node.error, scope, env, catalog).value;
    if (typeof value === "string" && value.trim() !== "")
      error = value.slice(0, catalog.limits.maxStringLength);
    else if (typeof value !== "string" && truthy(value)) error = true;
  }
  return { shown: true, props, text, loading, error, statePath };
}

/** The list a repeat shows, where it is, and its items' keys. */
export interface RepeatList {
  readonly items: readonly JsonValue[] | undefined;
  readonly path: readonly string[] | undefined;
  readonly keys: readonly string[];
  readonly keyPointer: readonly string[] | undefined;
}

export function readList(node: GenNode, scope: Scope | undefined, env: RenderEnv): RepeatList {
  const each = node.each;
  const ref = each === undefined ? undefined : parseRef(each.in);
  const keyPointer =
    each?.key === undefined ? undefined : each.key === "" ? [] : parsePointer(each.key);
  if (ref === undefined) return { items: undefined, path: undefined, keys: [], keyPointer };
  const found = resolveRef(ref, scope, env.data);
  if (!Array.isArray(found.value) || found.path === undefined) {
    return { items: undefined, path: found.path, keys: [], keyPointer };
  }
  return {
    items: found.value,
    path: found.path,
    keys: cachedKeys(found.value, keyPointer),
    keyPointer,
  };
}

/** The scope of the item with `key` of a repeat. */
export function itemScope(
  node: GenNode,
  key: string,
  keyPointer: readonly string[] | undefined,
  parent: Scope | undefined,
): Scope | undefined {
  const list = node.each === undefined ? undefined : parseRef(node.each.in);
  if (list === undefined) return undefined;
  return { parent, name: node.each?.as, list, key, keyPointer };
}

/** One node as it shows: resolved, with its children's instances. */
export interface Instance {
  readonly node: GenNode;
  readonly key: string;
  readonly scope: Scope | undefined;
  readonly resolved: ResolvedNode;
  readonly children: readonly Instance[];
  readonly slots: Readonly<Record<string, readonly Instance[]>>;
}

export interface Expansion {
  /** The root's instance, if it shows. */
  readonly root: Instance | undefined;
  /** For each repeat (by the key of its place, `instanceKey(id, outer scope)`): items it may read. */
  readonly caps: ReadonlyMap<string, number>;
  /** For each repeat (keyed as `caps`): how many of its items show (`when` decides each). */
  readonly shown: ReadonlyMap<string, number>;
  /** Instances shown in all. */
  readonly count: number;
  readonly errors: readonly GenError[];
}

/** `tree` expanded against `env`, within the catalog's limits. Never throws. */
export function expandTree(tree: GenTree, catalog: Catalog, env: RenderEnv): Expansion {
  const rootNode = tree.root === undefined ? undefined : tree.nodes.get(tree.root);
  return expandNode(tree, catalog, env, rootNode, undefined);
}

/** One node of `tree` where it shows, with all that is in it. */
export function expandNode(
  tree: GenTree,
  catalog: Catalog,
  env: RenderEnv,
  start: GenNode | undefined,
  scope: Scope | undefined,
): Expansion {
  const caps = new Map<string, number>();
  const shown = new Map<string, number>();
  const errors: GenError[] = [];
  let count = 0;
  const { maxItems, maxRenderedNodes } = catalog.limits;

  const one = (node: GenNode, scope: Scope | undefined): Instance | undefined => {
    const entry = catalog.components.get(node.component);
    const resolved = resolveNode(node, entry, scope, env, catalog);
    if (!resolved.shown) return undefined;
    count++;
    const settled = !resolved.loading && resolved.error === undefined;
    const children =
      settled && typeof node.children !== "string"
        ? node.children.flatMap((id) => place(id, scope))
        : [];
    const slots: Record<string, Instance[]> = {};
    if (settled) {
      for (const [slot, ids] of Object.entries(node.slots)) {
        slots[slot] = ids.flatMap((id) => place(id, scope));
      }
    }
    return { node, key: instanceKey(node.id, scope), scope, resolved, children, slots };
  };

  const place = (id: string, scope: Scope | undefined): Instance[] => {
    const node = tree.nodes.get(id);
    if (node === undefined) return [];
    if (node.each === undefined) {
      const instance = one(node, scope);
      return instance === undefined ? [] : [instance];
    }
    const list = readList(node, scope, env);
    const items = list.items ?? [];
    const out: Instance[] = [];
    let index = 0;
    for (; index < items.length; index++) {
      if (index >= maxItems || count >= maxRenderedNodes) {
        errors.push(
          genError(
            "too-many-items",
            `nodes.${node.id}.each`,
            `${items.length} items, of which ${index} are shown: ${
              index >= maxItems
                ? `a repeat shows at most ${maxItems}`
                : `the interface shows at most ${maxRenderedNodes} nodes`
            }.`,
            "Show fewer items at once: page the list, or summarize it.",
            node.id,
            "warning",
          ),
        );
        break;
      }
      const inner = itemScope(node, list.keys[index] ?? `i:${index}`, list.keyPointer, scope);
      const instance = inner === undefined ? undefined : one(node, inner);
      if (instance !== undefined) out.push(instance);
    }
    caps.set(instanceKey(node.id, scope), index);
    shown.set(instanceKey(node.id, scope), out.length);
    if (out.length === 0 && node.each.empty !== undefined) {
      const empty = tree.nodes.get(node.each.empty);
      const instance = empty === undefined ? undefined : one(empty, scope);
      if (instance !== undefined) return [instance];
    }
    return out;
  };

  const root = start === undefined ? undefined : one(start, scope);
  return { root, caps, shown, count, errors };
}

/** Every instance under `instance`, itself first, in reading order. */
export function* walkInstances(instance: Instance): Generator<Instance> {
  yield instance;
  for (const child of instance.children) yield* walkInstances(child);
  for (const fillers of Object.values(instance.slots))
    for (const child of fillers) yield* walkInstances(child);
}

export function findInstance(root: Instance | undefined, key: string): Instance | undefined {
  if (root === undefined) return undefined;
  for (const instance of walkInstances(root)) if (instance.key === key) return instance;
  return undefined;
}

/**
 * One item of a collection (a Combobox's choices, a tree's items, a Splitter's panels) as it shows
 * now: the component takes its items as data, so its parts are read, not rendered.
 */
export interface CollectedItem {
  readonly key: string;
  /** The item's node, whose `children` a panel renders. */
  readonly id: string;
  readonly scope?: Scope;
  readonly props: Readonly<Record<string, JsonValue>>;
  readonly text?: string;
  readonly children: readonly string[];
  /** The items in it: of the same part (a tree's branch), or of the part it holds (a menu group's). */
  readonly items: readonly CollectedItem[];
  /** What fills its slots, by name. */
  readonly slots?: Readonly<Record<string, readonly string[]>>;
}

/**
 * The instances of `component` (a part) directly in `instance`, a repeat's included, each with the
 * items of `inner` in it: of the same part by default (a tree's branch), or of the part a group
 * holds (a menu group's items). One that is loading or failed is left out: it is no item yet.
 */
export function collectItems(
  instance: Instance,
  component: string,
  inner: string = component,
): CollectedItem[] {
  const out: CollectedItem[] = [];
  for (const child of instance.children) {
    const { node, resolved } = child;
    if (node.component !== component || resolved.loading || resolved.error !== undefined) continue;
    out.push({
      key: child.key,
      id: node.id,
      ...(child.scope === undefined ? {} : { scope: child.scope }),
      props: resolved.props,
      ...(resolved.text === undefined ? {} : { text: resolved.text }),
      children: typeof node.children === "string" ? [] : node.children,
      items: collectItems(child, inner),
      ...(Object.keys(node.slots).length === 0 ? {} : { slots: node.slots }),
    });
  }
  return out;
}

/** One control a form found invalid. */
export interface InvalidControl {
  readonly key: string;
  readonly nodeId: string;
  readonly name: string;
  readonly reason: "required" | "invalid";
}

export interface CollectedForm {
  /**
   * The values of the controls inside: by `name`, else by id. A control inside a repeat (within
   * the form) gives a list of its items' values, in order.
   */
  readonly values: JsonObject;
  readonly invalid: readonly InvalidControl[];
}

function isEmptyValue(value: JsonValue | undefined): boolean {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    value === false ||
    (Array.isArray(value) && value.length === 0)
  );
}

/**
 * The values of the controls inside `form` and which of them stop it submitting: a control that is
 * required (or in a required Field) and empty, or marked invalid (its `invalid` prop, or an
 * `error` on its Field).
 */
export function collectForm(form: Instance, catalog: Catalog): CollectedForm {
  const values: JsonObject = {};
  const invalid: InvalidControl[] = [];
  const depth = (scope: Scope | undefined) => {
    let n = 0;
    for (let current = scope; current !== undefined; current = current.parent) n++;
    return n;
  };
  const base = depth(form.scope);
  const visit = (instance: Instance, field: Instance | undefined) => {
    const entry = catalog.components.get(instance.node.component);
    const props = instance.resolved.props;
    const inField = entry?.component === "Field" && entry.part === undefined ? instance : field;
    if (entry?.state !== undefined && entry.kind === "control") {
      const value = props[entry.state] ?? null;
      const name =
        typeof props.name === "string" && props.name !== "" ? props.name : instance.node.id;
      if (depth(instance.scope) > base) {
        const list = Array.isArray(values[name]) ? (values[name] as JsonValue[]) : [];
        defineOwn(values, name, [...list, value]);
      } else defineOwn(values, name, value);
      const fieldProps = inField?.resolved.props ?? {};
      const required = props.required === true || fieldProps.required === true;
      if (required && isEmptyValue(value)) {
        invalid.push({ key: instance.key, nodeId: instance.node.id, name, reason: "required" });
      } else if (
        props.invalid === true ||
        (typeof fieldProps.error === "string" && fieldProps.error !== "")
      ) {
        invalid.push({ key: instance.key, nodeId: instance.node.id, name, reason: "invalid" });
      }
    }
    for (const child of instance.children) visit(child, inField);
    for (const fillers of Object.values(instance.slots))
      for (const child of fillers) visit(child, inField);
  };
  visit(form, undefined);
  return { values, invalid };
}

/** Whether a value is a plain JSON object: for callers that read `values`. */
export const isRecord = isPlainObject;
