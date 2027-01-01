import { AT_PROPS, canonicalJson, MOTION_WORDS, ROOM_SIZE_NAMES } from "@weiui/genui";
import {
  boxlessReason,
  type GenLayout,
  LAYOUT_MAX_LAYER,
  LAYOUT_MAX_SPAN,
  LAYOUT_MAX_UNITS,
} from "@weiui/genui/layout";
import {
  type Component,
  catalog,
  components,
  isComponent,
  notInCatalog,
  type Value,
} from "./catalog.js";
import {
  createDocument,
  type DesignNode,
  type Document,
  DocumentError,
  type Issue,
  isValue,
  isView,
  type Language,
  LIVE_FIELDS,
  revisionOf,
} from "./document.js";
import {
  type Command,
  childrenOf,
  type Editor,
  edit,
  LAYOUTS,
  type Layout,
  NODE_FIELDS,
  type NodeField,
  parentOf,
  refuse,
} from "./editor.js";
import type { Design } from "./file.js";
import {
  isTemplate,
  templateDocument,
  templateList,
  templateNames,
  templateTitle,
} from "./templates.js";

/*
 * What an agent edits a design through, with no browser: the same commands, the same checks and
 * the same history a person's edits go through. Everything in and out is plain JSON.
 */

export interface Refused {
  readonly ok: false;
  /** The revision the document is at, unchanged. */
  readonly revision: string;
  readonly issues: readonly Issue[];
}
export type Change =
  | { type: "added"; id: string; component: Component; parent?: string; index?: number }
  | { type: "removed"; id: string; component: Component }
  /**
   * The same node, another component now (a `replace`): its prop and layout changes follow as
   * their own entries.
   */
  | { type: "replaced"; id: string; before: Component; after: Component }
  /** `slot`: the parent's slot it fills now, when it fills one. */
  | { type: "moved"; id: string; parent: string; index: number; from: string; slot?: string }
  | { type: "prop"; id: string; key: string; before?: Value; after?: Value }
  | { type: "text"; id: string; before: string; after: string }
  /**
   * Its layout, either way absent when it has none. A command that moves a node where part of its
   * layout no longer holds (a `span` out of a Grid) removes that part: it shows here too.
   */
  | { type: "layout"; id: string; before?: GenLayout; after?: GenLayout }
  /** Its `at`, `show` or `motion`, or what a view says of it (`when`, `bind`…), either way absent when it has none. */
  | { type: "field"; id: string; field: NodeField | ViewField; before?: unknown; after?: unknown }
  | { type: "document"; key: "locale" | "root" | "data"; before?: string; after?: string };
/** What a node of a view says of its data and its actions. */
const VIEW_FIELDS = ["when", "each", "bind", "on", "loading", "error", "live"] as const;
export type ViewField = (typeof VIEW_FIELDS)[number];
export interface Applied {
  readonly ok: true;
  readonly editor: Editor;
  readonly revision: string;
  readonly changes: readonly Change[];
}

const failure = (path: string, message: string, hint: string, extra?: Partial<Issue>): Issue => ({
  code: "invalid-command",
  path,
  message,
  hint,
  severity: "error",
  ...extra,
});
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
/** What a prop's value may be written as (`isValue`), for a refusal. */
const VALUES =
  "booleans, strings, numbers, lists of them, lists of rows (objects of them and null) and a range { start, end }";
type Found = NonNullable<Issue["found"]>;
const foundIn = (value: unknown): Found =>
  value === null || value === undefined
    ? "null"
    : Array.isArray(value)
      ? "list"
      : typeof value === "string"
        ? "text"
        : typeof value === "number"
          ? "number"
          : typeof value === "boolean"
            ? "boolean"
            : "object";
const FOUND_WORDS: { readonly [found in Found]: string } = {
  object: "an object",
  list: "a list",
  null: "null",
  text: "text",
  number: "a number",
  boolean: "a boolean",
};
const isScalar = (value: unknown) =>
  typeof value === "boolean" || typeof value === "string" || Number.isFinite(value);
/**
 * Why `value` is no value of a prop (`isValue` says it is not), at the place in it that is wrong:
 * `at` goes on from the prop's path, to an item (`.1`) or a row's key (`.0.name`), as the catalog's
 * own paths into rows do (`nodes.<id>.props.data.0`). Rows are counted from 1 in the words.
 */
function misshapen(value: unknown): { at: string; found: Found; message: string; hint: string } {
  if (Array.isArray(value)) {
    const rows = value.some(isRecord);
    for (const [index, item] of value.entries()) {
      if (rows && isRecord(item)) {
        const bad = Object.entries(item).find(([, cell]) => cell !== null && !isScalar(cell));
        if (!bad) continue;
        const key = bad[0].slice(0, 40);
        const found = foundIn(bad[1]);
        return {
          at: `.${index}.${key}`,
          found,
          message: `Row ${index + 1}: "${key}" holds ${FOUND_WORDS[found]}: a record is flat.`,
          hint: `Give "${key}" text, a number, true or false, or null.`,
        };
      }
      if (!rows && isScalar(item)) continue;
      const found = foundIn(item);
      return rows
        ? {
            at: `.${index}`,
            found,
            message: `Item ${index + 1} is ${FOUND_WORDS[found]} among rows: a list holds rows or plain values, not both.`,
            hint: "Make every item a row { key: value }.",
          }
        : {
            at: `.${index}`,
            found,
            message: `Item ${index + 1} is ${FOUND_WORDS[found]}: a list holds text, numbers, true or false, or rows.`,
            hint: "Write it as one of them.",
          };
    }
  }
  const found = foundIn(value);
  if (isRecord(value) && ("start" in value || "end" in value))
    return {
      at: "",
      found,
      message: "A range is { start, end }, both dates written as text.",
      hint: 'Write { "start": "2026-01-01", "end": "2026-01-31" }.',
    };
  return {
    at: "",
    found,
    message: `The value is ${FOUND_WORDS[found]}: a prop holds ${VALUES}.`,
    hint: isRecord(value)
      ? "Put rows in a list: [{ … }]."
      : "Leave value out to go back to the default.",
  };
}
/**
 * A `prop` command whose value no prop holds: the prop's own issue, at the document's path into it,
 * as the catalog would give it (`apply` leaves that path as it is).
 */
function refusedValue(raw: Readonly<Record<string, unknown>>): Issue {
  const id = String(raw.id);
  const { at, found, message, hint } = misshapen(raw.value);
  return {
    code: "invalid-prop",
    path: `nodes.${id}.props.${String(raw.key)}${at}`,
    message,
    hint,
    severity: "error",
    nodeId: id,
    found,
  };
}
const NODE_KEYS = ["id", "component", "props", "children", "slot", "layout", ...NODE_FIELDS];
const TYPES = [
  "insert",
  "graft",
  "move",
  "remove",
  "wrap",
  "unwrap",
  "replace",
  "text",
  "prop",
  "layout",
  "field",
  "data",
  "select",
  "load",
  "undo",
  "redo",
];
/** The commands a writer sends, as `readCommand` below accepts them. */
export const COMMANDS = {
  insert:
    '{ "type": "insert", "component", "at": { "parent", "index" }, "id"?, "props"?, "text"? }: name it with id so later commands of the batch can refer to it',
  graft:
    '{ "type": "graft", "at": { "parent", "index" }, "root", "nodes": [{ "id", "component", "props"?, "children"?, "slot"? }] }: adds a subtree whose top node is root; ids the document has are renamed (a suffix), consistently',
  move: '{ "type": "move", "id", "at": { "parent", "index" } }: index counts the parent\'s slots before the node is taken out',
  remove: '{ "type": "remove", "id" }: the node and everything under it',
  wrap: '{ "type": "wrap", "ids", "layout": "row" | "column" | "grid", "columns"?, "id"? }: puts sibling nodes, in document order, into a new Stack (row or column) or Grid where the first of them was; name it with id',
  unwrap:
    '{ "type": "unwrap", "id" }: the container\'s children take its place, in order, and the container goes',
  replace:
    '{ "type": "replace", "id", "component", "props"? }: the node becomes another component in place (a Stack into a Grid, a Button into a Link): its id, children or text, place and slot stay; props, when given, are its props (else it keeps those the new component has too, with values it takes); layout keys the new component does not take go. The root may become another container. Refused, with the components it could become, when its parent does not take the new one or the new one does not take its children or text',
  text: '{ "type": "text", "id", "value" }',
  prop: '{ "type": "prop", "id", "key", "value"? }: value is JSON of the field\'s type; without value the field goes back to its default',
  layout: `{ "type": "layout", "id", "layout": { …keys to set } | null }: the node's box; each key given is set, a key set to null is removed, layout null removes them all. width/height: "hug" (its content's size), "fill" (the space its parent gives that way) or L; minWidth, maxWidth, minHeight, maxHeight: L; align: start | center | end | stretch, itself across its parent's axis; span: { columns?, rows? }, 1-${LAYOUT_MAX_SPAN} cells of its Grid parent; position: "absolute", out of flow, with inset { top?, bottom?, start?, end? } of L and layer 0-${LAYOUT_MAX_LAYER}; on a Stack or Grid only, padding (L or { top?, bottom?, start?, end? }). How a Stack or Grid places its children is not its layout but its props, set with prop commands: { "type": "prop", "id": "row", "key": "alignItems", "value": "center" }, { "type": "prop", "id": "row", "key": "justifyContent", "value": "space-between" } (a Grid places each child in its cell with justifyItems and alignItems); describe gives each prop's values. A length L is written two ways only: a whole number of spacing units, 0-${LAYOUT_MAX_UNITS} (one unit is --wui-spacing-1, 4px by default: 100 is 400px), or a whole percentage of the parent, "0%"-"100%"; never px, rem or CSS`,
  field: `{ "type": "field", "id", "field": "at" | "show" | "motion", "value": { … } | null }: sets the field whole, null removes it. Layout follows the width of the room a node stands in, by size: ${ROOM_SIZE_NAMES.join(", ")} (from 400, 640, 768, 1024, 1280, 1536, 2048px up). at, on a Stack or Grid: { "md": { "direction": "row" }, … }, props from a size up, over the node's own (${Object.entries(
    AT_PROPS,
  )
    .filter(([name]) => isComponent(name))
    .map(([name, props]) => `${name}: ${props.join(", ")}`)
    .join(
      "; ",
    )}). show: { "from"?: size, "until"?: size }, shown only from, or only below, a size. motion: { ${Object.entries(
    MOTION_WORDS,
  )
    .map(([key, words]) => `"${key}"?: ${words.join(" | ")}`)
    .join(
      ", ",
    )}, "appear"?: true, "shift"?: true (on a Stack or Grid: children glide when reordered) }`,
  load: '{ "type": "load", "doc" }: replaces the whole document',
} as const;

/**
 * A command as written by anyone: its shape is checked here, its meaning by `refuse` and `edit`. In
 * a `view` a prop holds any JSON its component takes, and a node its data and actions.
 */
function readCommand(raw: unknown, view: boolean): Command | Issue {
  const holds = (value: unknown) => view || isValue(value);
  const nodeKeys = view ? [...NODE_KEYS, ...LIVE_FIELDS] : NODE_KEYS;
  if (!isRecord(raw) || typeof raw.type !== "string" || !TYPES.includes(raw.type))
    return failure("type", "Not a command.", "Write { type, … }.", { allowed: TYPES });
  const { type, id, at } = raw;
  const known = (keys: readonly string[]) => {
    const extra = Object.keys(raw).find((key) => key !== "type" && !keys.includes(key));
    return extra === undefined
      ? undefined
      : failure(extra, `${type} has no "${extra}".`, "Leave it out.", { allowed: keys });
  };
  const needId = () =>
    typeof id === "string" ? undefined : failure("id", "id is a node id.", "Give a node's id.");
  const needAt = () =>
    isRecord(at) && typeof at.parent === "string" && typeof at.index === "number"
      ? undefined
      : failure("at", "at is { parent, index }.", "Give the parent's id and the slot, from 0.");
  let issue: Issue | undefined;
  if (type === "undo" || type === "redo") issue = known([]);
  else if (type === "data")
    issue =
      known(["value"]) ??
      (raw.value === null || isRecord(raw.value)
        ? undefined
        : failure("value", "value is an object, or null.", "Give the data whole, or null."));
  else if (type === "select" || type === "remove") issue = known(["id"]) ?? needId();
  else if (type === "unwrap") issue = known(["id"]) ?? needId();
  else if (type === "replace")
    issue =
      known(["id", "component", "props"]) ??
      needId() ??
      (typeof raw.component === "string"
        ? undefined
        : failure("component", "component is a name.", "Give a component of the catalog.", {
            allowed: components,
          })) ??
      (raw.props === undefined || (isRecord(raw.props) && Object.values(raw.props).every(holds))
        ? undefined
        : failure(
            "props",
            `props holds ${VALUES}.`,
            "Leave props out to keep those the new component has too.",
          ));
  else if (type === "move") issue = known(["id", "at"]) ?? needId() ?? needAt();
  else if (type === "wrap")
    issue =
      known(["ids", "layout", "columns", "id"]) ??
      (Array.isArray(raw.ids) &&
      raw.ids.length > 0 &&
      raw.ids.every((each) => typeof each === "string")
        ? undefined
        : failure("ids", "ids is a list of node ids.", "Name the sibling nodes to wrap.")) ??
      (LAYOUTS.includes(raw.layout as Layout)
        ? undefined
        : failure("layout", "layout is what to wrap them in.", "Write one of these.", {
            allowed: LAYOUTS,
          })) ??
      (raw.columns === undefined || typeof raw.columns === "number"
        ? undefined
        : failure("columns", "columns is a number.", "Leave it out to have one chosen.")) ??
      (id === undefined ? undefined : needId());
  else if (type === "layout")
    issue =
      known(["id", "layout"]) ??
      needId() ??
      (raw.layout === null || isRecord(raw.layout)
        ? undefined
        : failure(
            "layout",
            "layout is an object of the keys to set, or null.",
            'Write { "width": "fill" }; a key set to null is removed, layout null removes them all.',
          ));
  else if (type === "load")
    issue =
      known(["doc"]) ??
      (isRecord(raw.doc) ? undefined : failure("doc", "doc is a document.", "Give the document."));
  else if (type === "text")
    issue =
      known(["id", "value"]) ??
      needId() ??
      (typeof raw.value === "string"
        ? undefined
        : failure("value", "value is the text.", "Write a string."));
  else if (type === "prop")
    issue =
      known(["id", "key", "value"]) ??
      needId() ??
      (typeof raw.key === "string"
        ? undefined
        : failure("key", "key is a field's name.", "Give one of the component's fields.")) ??
      (raw.value === undefined || holds(raw.value) ? undefined : refusedValue(raw));
  else if (type === "field")
    issue =
      known(["id", "field", "value"]) ??
      needId() ??
      ((NODE_FIELDS as readonly unknown[]).includes(raw.field)
        ? undefined
        : failure("field", "field is at, show or motion.", "Name one of the three.", {
            allowed: NODE_FIELDS,
          })) ??
      (raw.value === null || isRecord(raw.value)
        ? undefined
        : failure("value", "value is an object, or null.", "Give the field whole, or null."));
  else if (type === "graft") {
    const { nodes } = raw;
    const bad = Array.isArray(nodes)
      ? nodes.findIndex(
          (node) =>
            !isRecord(node) ||
            typeof node.id !== "string" ||
            typeof node.component !== "string" ||
            Object.keys(node).some((key) => !nodeKeys.includes(key)) ||
            !(
              node.props === undefined ||
              (isRecord(node.props) && Object.values(node.props).every(holds))
            ) ||
            !(
              node.children === undefined ||
              typeof node.children === "string" ||
              (Array.isArray(node.children) && node.children.every((id) => typeof id === "string"))
            ) ||
            !(node.slot === undefined || typeof node.slot === "string") ||
            !(node.layout === undefined || isRecord(node.layout)) ||
            NODE_FIELDS.some((field) => !(node[field] === undefined || isRecord(node[field]))),
        )
      : -1;
    issue =
      known(["at", "root", "nodes"]) ??
      needAt() ??
      (typeof raw.root === "string"
        ? undefined
        : failure("root", "root is the id of the subtree's top node.", "Name one of the nodes.")) ??
      (Array.isArray(nodes) && nodes.length > 0
        ? undefined
        : failure("nodes", "nodes is a list of design nodes.", "Give the subtree's nodes.")) ??
      (bad === -1
        ? undefined
        : failure(
            `nodes.${bad}`,
            "A node is { id, component, props?, children?, slot?, layout?, at?, show?, motion? }.",
            "Write it as a document's node.",
            { allowed: nodeKeys },
          ));
  } else {
    const { props, text, locale } = raw;
    issue =
      known(["component", "at", "locale", "id", "props", "text"]) ??
      (typeof raw.component === "string"
        ? undefined
        : failure("component", "component is a name.", "Give a component of the catalog.", {
            allowed: components,
          })) ??
      needAt() ??
      (id === undefined ? undefined : needId()) ??
      (text === undefined || typeof text === "string"
        ? undefined
        : failure("text", "text is a string.", "Write a string, or leave it out.")) ??
      (locale === undefined || locale === "en" || locale === "zh"
        ? undefined
        : failure("locale", "locale names the placeholder's language.", "Leave it out.", {
            allowed: ["en", "zh"],
          })) ??
      (props === undefined || (isRecord(props) && Object.values(props).every(holds))
        ? undefined
        : failure("props", `props holds ${VALUES}.`, "Leave the rest out."));
  }
  return issue ?? (raw as Command);
}

/**
 * A batch of commands, all or nothing: one refused command leaves the document as it was, and a
 * batch that applies takes one step of the history. `base` is the revision the writer read; when
 * the document has moved on since, nothing is applied and the writer reads again.
 */
export function apply(
  state: Editor,
  commands: readonly unknown[],
  base?: string,
): Applied | Refused {
  const revision = revisionOf(state.doc);
  const refused = (issues: readonly Issue[]): Refused => ({ ok: false, revision, issues });
  const reading = state.host ? { host: true } : {};
  if (base !== undefined && base !== revision)
    return refused([
      {
        code: "stale-revision",
        path: "base",
        message: `The document is at revision ${revision}, not ${base}.`,
        hint: "Read it again and write the commands for what it holds now.",
        severity: "error",
      },
    ]);
  let next = state;
  let selected: string | undefined;
  for (const [index, raw] of commands.entries()) {
    const at = (issue: Issue): Issue => ({
      ...issue,
      path: `commands.${index}.${issue.path}`,
      command: index,
    });
    const command = readCommand(raw, state.host === true && isView(next.doc));
    // A value of no shape a prop holds is the prop's issue: its path is the document's own.
    if ("code" in command)
      return refused([
        command.code === "invalid-command" ? at(command) : { ...command, command: index },
      ]);
    if ((command.type === "undo" || command.type === "redo") && commands.length > 1)
      return refused([
        at(failure("type", `${command.type} is not part of a batch.`, "Send it alone.")),
      ]);
    const issue = refuse(next.doc, command, reading);
    if (issue) return refused([at(issue)]);
    try {
      next = edit(next, command);
    } catch (error) {
      if (!(error instanceof DocumentError)) throw error;
      // The document the command would leave is invalid: paths are the document's own.
      return refused(error.issues.map((item) => ({ ...item, command: index })));
    }
    if (command.type === "select") selected = command.id;
  }
  const done = (editor: Editor): Applied => ({
    ok: true,
    editor,
    revision: revisionOf(editor.doc),
    changes: diff(state.doc, editor.doc),
  });
  const single = commands.length === 1 && isRecord(commands[0]) ? commands[0].type : undefined;
  if (next.doc === state.doc || single === "undo" || single === "redo") return done(next);
  // A person's selection stays where it was unless the batch says otherwise or removes it.
  const keep = [selected, state.selected].find(
    (id) => id !== undefined && next.doc.nodes.some((node) => node.id === id),
  );
  return done({
    doc: next.doc,
    selected: keep ?? next.doc.root,
    past: [...state.past.slice(-79), { doc: state.doc, selected: state.selected }],
    future: [],
    ...reading,
  });
}

/** The ids of `sequence` that are out of order against `order`: the fewest that explain it. */
function displaced(sequence: readonly string[], order: ReadonlyMap<string, number>) {
  const ranks = sequence.map((id) => order.get(id) ?? -1);
  const length = ranks.map(() => 1);
  const previous = ranks.map(() => -1);
  let last = -1;
  for (let i = 0; i < ranks.length; i++) {
    for (let j = 0; j < i; j++) {
      if ((ranks[j] ?? 0) < (ranks[i] ?? 0) && (length[j] ?? 0) + 1 > (length[i] ?? 0)) {
        length[i] = (length[j] ?? 0) + 1;
        previous[i] = j;
      }
    }
    if (last === -1 || (length[i] ?? 0) > (length[last] ?? 0)) last = i;
  }
  const kept = new Set<number>();
  for (let i = last; i !== -1; i = previous[i] ?? -1) kept.add(i);
  return sequence.filter((_, index) => !kept.has(index));
}

/** What changed between two documents, by node id. */
export function diff(before: Document, after: Document): Change[] {
  const changes: Change[] = [];
  if (before === after) return changes;
  for (const key of ["locale", "root"] as const) {
    if (before[key] !== after[key])
      changes.push({ type: "document", key, before: before[key], after: after[key] });
  }
  if (canonicalJson(before.data ?? null) !== canonicalJson(after.data ?? null)) {
    // Only how it begins: data may be long, and is read in the document itself.
    const shown = (data: Document["data"]) =>
      data === undefined ? {} : { text: canonicalJson(data).slice(0, 60) };
    const [was, is] = [shown(before.data).text, shown(after.data).text];
    changes.push({
      type: "document",
      key: "data",
      ...(was === undefined ? {} : { before: was }),
      ...(is === undefined ? {} : { after: is }),
    });
  }
  const old = new Map(before.nodes.map((node) => [node.id, node]));
  const now = new Map(after.nodes.map((node) => [node.id, node]));
  // A node of the same id is the same node, of another component too (a `replace`).
  const same = (id: string) => old.has(id) && now.has(id);
  const oldParent = new Map<string, string>();
  for (const node of before.nodes) for (const id of childrenOf(node)) oldParent.set(id, node.id);
  // A node that changed slot under the same parent moved too.
  const reslotted = (id: string) => old.get(id)?.slot !== now.get(id)?.slot;
  for (const node of before.nodes) {
    if (!same(node.id)) changes.push({ type: "removed", id: node.id, component: node.component });
  }
  const moved = new Set<string>();
  for (const node of after.nodes) {
    const children = childrenOf(node);
    const stayed = children.filter((id) => same(id) && oldParent.get(id) === node.id);
    const previous = old.get(node.id);
    const order = new Map((previous ? childrenOf(previous) : []).map((id, index) => [id, index]));
    for (const id of displaced(stayed, order)) moved.add(id);
    for (const id of children) {
      if (same(id) && (oldParent.get(id) !== node.id || reslotted(id))) moved.add(id);
    }
  }
  for (const node of after.nodes) {
    const parent = parentOf(after, node.id);
    const index = parent ? childrenOf(parent).indexOf(node.id) : undefined;
    const previous = old.get(node.id);
    if (!previous) {
      changes.push({
        type: "added",
        id: node.id,
        component: node.component,
        ...(parent ? { parent: parent.id, index } : {}),
      });
      continue;
    }
    if (previous.component !== node.component)
      changes.push({
        type: "replaced",
        id: node.id,
        before: previous.component,
        after: node.component,
      });
    if (parent && index !== undefined && moved.has(node.id))
      changes.push({
        type: "moved",
        id: node.id,
        parent: parent.id,
        index,
        from: oldParent.get(node.id) ?? "",
        ...(node.slot === undefined ? {} : { slot: node.slot }),
      });
    for (const key of new Set([
      ...Object.keys(previous.props ?? {}),
      ...Object.keys(node.props ?? {}),
    ])) {
      const was = previous.props?.[key];
      const is = node.props?.[key];
      if (JSON.stringify(was) !== JSON.stringify(is))
        changes.push({
          type: "prop",
          id: node.id,
          key,
          ...(was === undefined ? {} : { before: was }),
          ...(is === undefined ? {} : { after: is }),
        });
    }
    if (canonicalJson(previous.layout ?? null) !== canonicalJson(node.layout ?? null))
      changes.push({
        type: "layout",
        id: node.id,
        ...(previous.layout ? { before: previous.layout } : {}),
        ...(node.layout ? { after: node.layout } : {}),
      });
    for (const field of [...NODE_FIELDS, ...VIEW_FIELDS]) {
      if (canonicalJson(previous[field] ?? null) !== canonicalJson(node[field] ?? null))
        changes.push({
          type: "field",
          id: node.id,
          field,
          ...(previous[field] ? { before: previous[field] } : {}),
          ...(node[field] ? { after: node[field] } : {}),
        });
    }
    if (typeof previous.children === "string" || typeof node.children === "string") {
      const was = typeof previous.children === "string" ? previous.children : "";
      const is = typeof node.children === "string" ? node.children : "";
      if (was !== is) changes.push({ type: "text", id: node.id, before: was, after: is });
    }
  }
  return changes;
}

export interface View {
  readonly ok: true;
  readonly revision: string;
  /** The ancestors of the first node, outermost first. */
  readonly path: readonly { id: string; component: Component }[];
  /** The node and what is under it, depth first. */
  readonly nodes: readonly DesignNode[];
  /** Nodes whose children are named but not included: read them with their own id. */
  readonly cut: readonly string[];
}

/** One node and `depth` levels under it, so a writer need not read the whole document. */
export function inspect(doc: Document, id: string = doc.root, depth = Infinity): View | Refused {
  const all = new Map(doc.nodes.map((node) => [node.id, node]));
  const revision = revisionOf(doc);
  if (!all.has(id))
    return {
      ok: false,
      revision,
      issues: [failure("id", `"${id}" is not a node.`, `Read from the root, "${doc.root}".`)],
    };
  const path: { id: string; component: Component }[] = [];
  for (let parent = parentOf(doc, id); parent; parent = parentOf(doc, parent.id)) {
    path.unshift({ id: parent.id, component: parent.component });
  }
  const nodes: DesignNode[] = [];
  const cut: string[] = [];
  const visit = (key: string, level: number) => {
    const node = all.get(key);
    if (!node) return;
    nodes.push(node);
    const children = childrenOf(node);
    if (level >= depth && children.length) cut.push(key);
    else for (const child of children) visit(child, level + 1);
  };
  visit(id, 0);
  return { ok: true, revision, path, nodes, cut };
}

/**
 * What may be written: each component's fields, what it holds (`node`: exactly one child), which
 * children it accepts, the part it sits in, the parts it requires, its slots, the field a person
 * changes and, for an opt-in component, the risk a host takes on by allowing it (`optIn`), its
 * status when not stable (`preview`, `ecosystem`), `reactOnly` when only React code can hold
 * it, `flow` for a container that lays out its children (what their `layout` resolves against:
 * `stack`, along its `direction`; `grid`, in cells) and `noLayout`, why a node of it takes no
 * `layout`, for one that has no box of its own. Asked for everything, also the registry components a design cannot hold, each with the reason.
 */
export function describe(names?: readonly string[]) {
  const unknown = names?.find((name) => !isComponent(name));
  if (unknown !== undefined)
    return {
      ok: false as const,
      issues: [
        failure("names", `"${unknown}" is not in the design catalog.`, "Ask for listed names.", {
          allowed: components,
        }),
      ],
    };
  return {
    ok: true as const,
    components: Object.fromEntries(
      (names ?? components).filter(isComponent).map((name) => {
        const { description, kind, fields, children, accepts, parent, slots, state } =
          catalog[name];
        const { requires, optIn, reactOnly, status, part, flow } = catalog[name];
        const noLayout = boxlessReason(name);
        return [
          name,
          {
            description,
            kind,
            fields,
            children,
            accepts,
            ...(parent ? { parent } : {}),
            ...(Object.keys(slots).length ? { slots } : {}),
            ...(state ? { state } : {}),
            ...(requires ? { requires } : {}),
            // A part shares its owner's risk: said once, on the owner.
            ...(optIn && !part ? { optIn } : {}),
            // A part shares its owner's status too.
            ...(status !== "stable" && !part ? { status } : {}),
            ...(reactOnly ? { reactOnly } : {}),
            ...(flow ? { flow } : {}),
            ...(noLayout ? { noLayout } : {}),
          },
        ];
      }),
    ),
    ...(names ? {} : { notInCatalog }),
  };
}

/** The designs a writer may start from, with what each holds, in `locale`. */
export function templates(locale: Language = "en") {
  return { ok: true as const, templates: templateList(locale) };
}

/**
 * A new design: blank, or built from a template in `locale`. Named `name`, else the template's
 * title, else "Untitled".
 */
export function startDesign(
  options: { template?: string; locale?: Language; name?: string } = {},
): { ok: true; design: Design; revision: string } | { ok: false; issues: readonly Issue[] } {
  const { template, locale = "en", name } = options;
  if (template !== undefined && !isTemplate(template))
    return {
      ok: false,
      issues: [
        failure("template", `"${template}" is not a template.`, "Name one, or leave it out.", {
          allowed: templateNames,
        }),
      ],
    };
  const document = template ? templateDocument(template, locale) : createDocument(locale, "blank");
  const title = template
    ? templateTitle(template, locale)
    : locale === "zh"
      ? "未命名"
      : "Untitled";
  return {
    ok: true,
    design: { name: name?.trim() || title, document },
    revision: revisionOf(document),
  };
}
