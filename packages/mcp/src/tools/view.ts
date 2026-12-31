import { checkDocument, type Issue, isComponent } from "@weiui/composer-engine";
import {
  createPatchStream,
  EXPRESSION_OPS,
  GEN_OPS,
  type GenDocumentInput,
  type GenNodeInput,
  toDocument,
  validateDocument,
} from "@weiui/genui";
import { type CompileOptions, compileView, EXTENSIONS, type Runtime } from "@weiui/genui/compile";
import { AT_PROPS, createViewCatalog, MOTION_WORDS, ROOM_SIZE_NAMES } from "@weiui/genui/host";
import type { CheckUsageOutput } from "./check-usage.js";

/*
 * A view: a screen an application writes as a document, with its data, lists, conditions, actions
 * and motion (docs/design/views.md). The design tools take one as they take a design: it is read by
 * the same ids, edited all or nothing, and checked against the catalog of a view.
 */

const catalog = createViewCatalog();

/** Fields only a view has: a design is still, and holds none of them. */
const LIVE = ["when", "each", "bind", "on", "loading", "error"] as const;

/** Whether a document says something a design does not: it is read as a view. */
export function isView(raw: unknown): raw is GenDocumentInput {
  if (typeof raw !== "object" || raw === null || !("nodes" in raw) || !Array.isArray(raw.nodes))
    return false;
  if (!("root" in raw) || !("version" in raw)) return false;
  return raw.nodes.some(
    (node) =>
      typeof node === "object" &&
      node !== null &&
      (LIVE.some((field) => node[field] !== undefined) ||
        (catalog.components.has(node.component) && !isComponent(node.component))),
  );
}
const errorsOf = (issues: readonly { readonly severity: string }[]) =>
  issues.filter((issue) => issue.severity === "error") as unknown as readonly Issue[];

export function checkView(raw: GenDocumentInput) {
  const result = validateDocument(raw, catalog, { mode: "strict" });
  return result.ok && result.tree
    ? { ok: true as const, document: { ...toDocument(result.tree), version: raw.version } }
    : { ok: false as const, issues: errorsOf(result.errors) };
}

const OPERATIONS = {
  add: '{ "op": "add", "node": { "id", "component", … }, "parent"?, "index"? }',
  set: '{ "op": "set", "id", "prop", "value" }: null removes the prop',
  text: '{ "op": "text", "id", "text" }',
  bind: '{ "op": "bind", "id", "prop", "path" }: path is a data reference, null unbinds; a computed prop is set with the node',
  on: '{ "op": "on", "id", "event", "action", "params"? }: action null removes the handler',
  field:
    '{ "op": "field", "id", "field", "value" }: field is when, each, loading, error, live, slot, layout, at, show or motion; null removes it',
  child: '{ "op": "child", "id", "child", "index"? }',
  move: '{ "op": "move", "from", "path" }: moves a value within data, as JSON Patch does',
  remove: '{ "op": "remove", "id" }: the node and everything under it',
  data: '{ "op": "data", "path", "value" }: sample data; an application gives its own',
  root: '{ "op": "root", "id" }',
} as const;

/** What a view may say: the fields a design lacks, the operations, the components asked for. */
export function describeView(names?: readonly string[]) {
  const all = [...catalog.components.values()];
  const unknown = names?.find((name) => !catalog.components.has(name));
  if (unknown !== undefined)
    return {
      ok: false as const,
      issues: [
        {
          code: "unknown-component" as const,
          path: "components",
          message: `"${unknown}" is not in the catalog of a view.`,
          hint: "Ask for listed names.",
          severity: "error" as const,
          allowed: all.map((entry) => entry.name),
        },
      ],
    };
  return {
    ok: true as const,
    fields: {
      bind: 'prop (or "children", a text) → a data reference, or an expression',
      when: "shown while true",
      each: '{ "in": reference, "as"?, "key"?, "empty"?: node id }: once per item',
      on: "event → { action, params? }: press, change, submit, more, dismiss, as the component has",
      loading: "a placeholder while true",
      error: "an error in its place",
      live: "polite | assertive",
      at: { sizes: ROOM_SIZE_NAMES, props: AT_PROPS },
      show: '{ "from"?: size, "until"?: size }',
      motion: {
        ...MOTION_WORDS,
        appear: "true: also when first shown",
        stagger: "with each: ms between items, 0-80",
        shift: "true, on a Stack, Grid, List or Block: children glide when reordered",
      },
    },
    references:
      '"/path" from the data, "0/field" the item of the nearest each, "1/…" the one around it, "$name/field" a named one, "0#" its index',
    expressions: `{ "ref" }, { "op", "args", "options"? }, { "literal" }; op: ${EXPRESSION_OPS.join(", ")}`,
    attributes: "Any node also takes data-*, aria-*, role, title, id and lang as props.",
    operations: OPERATIONS,
    ...(names
      ? {
          components: Object.fromEntries(
            names.map((name) => {
              const entry = catalog.components.get(name) as (typeof all)[number];
              const { props, children, slots, events, state, parent, description } = entry;
              return [
                name,
                {
                  description,
                  props,
                  children,
                  ...(Object.keys(slots).length ? { slots: Object.keys(slots) } : {}),
                  ...(events.length ? { events } : {}),
                  ...(state ? { state } : {}),
                  ...(parent ? { parent } : {}),
                },
              ];
            }),
          ),
        }
      : { components: all.map((entry) => entry.name) }),
  };
}

/** One node of a view and `depth` levels under it. */
export function readView(
  document: GenDocumentInput,
  revision: string,
  id?: string,
  depth = Infinity,
) {
  const all = new Map(document.nodes.map((node) => [node.id, node]));
  const start = id ?? document.root;
  if (!all.has(start))
    return {
      ok: false as const,
      revision,
      issues: [
        {
          code: "invalid-command" as const,
          path: "id",
          message: `"${start}" is not a node.`,
          hint: `Read from the root, "${document.root}".`,
          severity: "error" as const,
        },
      ],
    };
  const nodes: GenNodeInput[] = [];
  const cut: string[] = [];
  const visit = (key: string, level: number) => {
    const node = all.get(key);
    if (node === undefined) return;
    nodes.push(node);
    const children = Array.isArray(node.children) ? node.children : [];
    if (level >= depth && children.length > 0) cut.push(key);
    else
      for (const child of children) {
        visit(child, level + 1);
        const empty = all.get(child)?.each?.empty;
        if (empty !== undefined) visit(empty, level + 1);
      }
  };
  visit(start, 0);
  return { ok: true as const, view: true as const, revision, nodes, cut };
}

/** Operations applied all or nothing, the result checked as a whole. */
export function editView(document: GenDocumentInput, commands: readonly unknown[]) {
  const stream = createPatchStream(catalog, { initial: document });
  for (const [index, command] of commands.entries()) {
    const known =
      typeof command === "object" &&
      command !== null &&
      "op" in command &&
      (GEN_OPS as readonly unknown[]).includes(command.op);
    if (!known)
      return {
        ok: false as const,
        issues: [
          {
            code: "invalid-command" as const,
            path: `commands.${index}`,
            message: "Not an operation of a view.",
            hint: "A view takes { op, … }: describe_design with view: true lists them.",
            severity: "error" as const,
            command: index,
            allowed: GEN_OPS,
          },
        ],
      };
    stream.apply(command);
  }
  const tree = stream.end();
  const issues = errorsOf(tree.errors);
  if (issues.length > 0) return { ok: false as const, issues };
  return checkView({ ...toDocument(tree), version: document.version });
}

/** What is wrong with a design or a view given as JSON; `undefined` when `code` is no such text. */
export function documentWarnings(code: string): CheckUsageOutput["warnings"] | undefined {
  if (!code.trimStart().startsWith("{")) return undefined;
  let raw: unknown;
  try {
    raw = JSON.parse(code);
  } catch {
    return undefined;
  }
  if (typeof raw !== "object" || raw === null) return undefined;
  // A design file holds its document; a bare one is the document.
  const document = "document" in raw ? raw.document : raw;
  if (typeof document !== "object" || document === null || !("nodes" in document)) return undefined;
  const issues = isView(document)
    ? errorsOf(validateDocument(document, catalog).errors)
    : checkDocument(document).issues;
  const lines = code.split("\n");
  return issues.map((issue) => {
    const at = lines.findIndex(
      (line) => issue.nodeId !== undefined && new RegExp(`"id":\\s*"${issue.nodeId}"`).test(line),
    );
    return {
      line: Math.max(0, at) + 1,
      code: issue.code,
      message: `${issue.path}: ${issue.message}`,
      suggestion: issue.hint,
    } as unknown as CheckUsageOutput["warnings"][number];
  });
}

/** The view as the code of one runtime: the compiler of `@weiui/genui/compile`. */
export function exportView(
  document: GenDocumentInput,
  options: Pick<CompileOptions, "name" | "model" | "blocks"> & { runtime?: Runtime },
) {
  const { runtime = "react", ...rest } = options;
  const named: Record<string, { from: string; export?: string }> = { ...rest.blocks };
  for (const node of document.nodes) {
    const name = node.component === "Block" ? node.props?.name : undefined;
    // A block nobody placed is imported from a file of its name.
    if (typeof name === "string") named[name] ??= { from: `./${name}` };
  }
  const { code, issues, components } = compileView(document, {
    ...rest,
    blocks: named,
    target: runtime,
  });
  const errors = errorsOf(issues);
  return errors.length > 0
    ? { ok: false as const, issues: errors }
    : { ok: true as const, code, components, file: `${options.name}${EXTENSIONS[runtime]}` };
}
