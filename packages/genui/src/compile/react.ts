/* A built view printed as a React component in TypeScript. */

import type { Built, ListItem, Prop, Value, View } from "./build";
import {
  bracket,
  type Doc,
  group,
  hardline,
  indent,
  joinDocs,
  line,
  softline,
  whenBroken,
} from "./doc";
import { isName, property, quote } from "./expression";

export interface ReactOptions {
  readonly name: string;
  readonly package: string;
  readonly source: string;
  readonly locale: string | undefined;
  readonly model?: { readonly from: string; readonly data?: string; readonly actions?: string };
  readonly blocks: Readonly<Record<string, { readonly from: string; readonly export?: string }>>;
}

/** Text that JSX reads as written: no markup, no entity, no space it would drop. */
const isPlainText = (text: string) =>
  !/[{}<>&\n\r\t]/.test(text) && text.trim() === text && !/ {2}/.test(text);

/** An element on the line it is on, or in parentheses on lines of its own. */
const paren = (doc: Doc): Doc =>
  group(whenBroken("("), indent(softline, doc), softline, whenBroken(")"));

/** `views` as one expression: an element, a condition, a fragment around several. */
function asCode(views: readonly View[]): Doc {
  const [only] = views;
  if (only === undefined) return "null";
  if (views.length > 1) return paren(element("", [], views));
  switch (only.kind) {
    case "element":
      return paren(element(only.name, only.props, only.children));
    case "fragment":
      if (only.key === undefined && only.children.length <= 1) return asCode(only.children);
      return paren(fragment(only.key, only.children));
    case "text":
      return quote(only.text);
    case "code":
      return only.code;
    case "if":
      return [only.test, " ? ", asCode(only.yes), " : ", asCode(only.other)];
    case "each":
      return [
        `${only.list}.map((${only.item}${only.index === undefined ? "" : `, ${only.index}`}) => `,
        arrowBody([only.body]),
        ")",
      ];
  }
}

/** An arrow function's body: a condition on lines of its own. */
const arrowBody = (views: readonly View[]): Doc =>
  views.length === 1 && views[0]?.kind === "if" ? indent(hardline, asCode(views)) : asCode(views);

const fragment = (key: string | undefined, children: readonly View[]): Doc =>
  key === undefined
    ? element("", [], children)
    : element("Fragment", [{ name: "key", value: { kind: "code", code: key } }], children);

/** One child inside an element. */
function child(view: View): Doc {
  switch (view.kind) {
    case "element":
      return element(view.name, view.props, view.children);
    case "text":
      return isPlainText(view.text) ? view.text : ["{", quote(view.text), "}"];
    case "fragment":
      if (view.key !== undefined) return fragment(view.key, view.children);
      return joinDocs(view.children.map(child), hardline);
    default:
      return ["{", asCode([view]), "}"];
  }
}

function element(name: string, props: readonly Prop[], children: readonly View[]): Doc {
  const inner = children.filter(
    (view) => view.kind !== "fragment" || view.key !== undefined || view.children.length > 0,
  );
  // A function as children is written between the tags.
  const render = props.find((prop) => prop.name === "children");
  const given = props.filter((prop) => prop !== render).map(attribute);
  const body: Doc[] =
    render === undefined ? inner.map(child) : [["{", valueCode(render.value), "}"]];
  const open: Doc[] = [
    `<${name}`,
    ...(given.length === 0 ? [] : [indent(line, joinDocs(given, line))]),
  ];
  if (body.length === 0) return group(...open, given.length === 0 ? " />" : [line, "/>"]);
  const start = group(...open, given.length === 0 ? ">" : [softline, ">"]);
  const words = inner.length === 1 && (inner[0]?.kind === "text" || inner[0]?.kind === "code");
  return words
    ? group(start, indent(softline, body), softline, `</${name}>`)
    : [start, indent(hardline, joinDocs(body, hardline)), hardline, `</${name}>`];
}

function attribute({ name, value }: Prop): Doc {
  if (value.kind === "spread") return `{...${value.code}}`;
  if (value.kind === "text") {
    return /["\\&\n\r]/.test(value.text)
      ? `${name}={${quote(value.text)}}`
      : `${name}="${value.text}"`;
  }
  if (value.kind === "code" && value.code === "true") return name;
  const [only] = value.kind === "view" ? value.views : [];
  if (value.kind === "view" && value.views.length === 1 && only?.kind === "element") {
    const drawn = element(only.name, only.props, only.children);
    return group(`${name}={`, indent(softline, drawn), softline, "}");
  }
  if (value.kind === "code" && typeof value.code === "string") {
    return group(`${name}={`, indent(softline, value.code), softline, "}");
  }
  return [`${name}={`, valueCode(value), "}"];
}

function valueCode(value: Value): Doc {
  switch (value.kind) {
    case "text":
      return quote(value.text);
    case "code":
      return value.code;
    case "spread":
      return value.code;
    case "view":
      return asCode(value.views);
    case "object":
      return bracket(
        "{",
        value.entries.map(([key, item]) => property(key, valueCode(item))),
        "}",
        line,
      );
    case "list":
      return listCode(value.items);
    case "handler": {
      const [only] = value.body;
      const params = value.param ?? "";
      if (value.body.length === 1 && only !== undefined && !starts(only, "if ")) {
        return [`(${params}) => `, only];
      }
      return [`(${params}) => {`, indent(hardline, joinDocs(value.body, hardline)), hardline, "}"];
    }
    case "render":
      if (value.before.length === 0) return [`(${value.params}) => `, arrowBody(value.views)];
      return [
        `(${value.params}) => {`,
        indent(hardline, joinDocs([...value.before, ["return ", asCode(value.views)]], hardline)),
        hardline,
        "}",
      ];
  }
}

const starts = (doc: Doc, text: string): boolean =>
  typeof doc === "string"
    ? doc.startsWith(text)
    : Array.isArray(doc) && doc[0] !== undefined && starts(doc[0] as Doc, text);

function listCode(items: readonly ListItem[]): Doc {
  const map = (item: ListItem): Doc => {
    const { each } = item;
    if (each === undefined) return valueCode(item.value);
    const params = `${each.item}${each.index === undefined ? "" : `, ${each.index}`}`;
    return item.when === undefined
      ? [`${each.list}.map((${params}) => (`, valueCode(item.value), "))"]
      : [
          `${each.list}.flatMap((${params}) => (${item.when} ? [`,
          valueCode(item.value),
          "] : []))",
        ];
  };
  const [only] = items;
  if (items.length === 1 && only?.each !== undefined) return map(only);
  return bracket(
    "[",
    items.map((item): Doc => {
      if (item.each !== undefined) return ["...", map(item)];
      return item.when === undefined ? map(item) : [`...(${item.when} ? [`, map(item), "] : [])"];
    }),
    "]",
    softline,
  );
}

const usesFragment = (view: View): boolean => {
  switch (view.kind) {
    case "fragment":
      return view.key !== undefined || view.children.some(usesFragment);
    case "element":
      return (
        view.children.some(usesFragment) ||
        view.props.some(
          ({ value }) =>
            (value.kind === "view" || value.kind === "render") && value.views.some(usesFragment),
        )
      );
    case "if":
      return view.yes.some(usesFragment) || view.other.some(usesFragment);
    case "each":
      return usesFragment(view.body);
    default:
      return false;
  }
};

export function reactModule(built: Built, options: ReactOptions): Doc {
  const { names } = built;
  const imports: { from: string; type: boolean; names: string[] }[] = [];
  if (usesFragment(built.view)) imports.push({ from: "react", type: false, names: ["Fragment"] });
  if (names.ops.size > 0)
    imports.push({ from: `${options.package}/genui/ops`, type: false, names: [...names.ops] });
  for (const [sub, used] of built.imports) {
    imports.push({
      from: `${options.package}/react${sub === "" ? "" : `/${sub}`}`,
      type: false,
      names: [...used],
    });
  }
  const modules = new Map<string, string[]>();
  for (const [component, block] of built.blocks) {
    const found = options.blocks[block];
    if (found === undefined) continue;
    const exported = found.export ?? component;
    const name = exported === component ? component : `${exported} as ${component}`;
    modules.set(found.from, [...(modules.get(found.from) ?? []), name]);
  }
  for (const [from, used] of modules) imports.push({ from, type: false, names: used });

  const { model } = options;
  const props: [string, string, string?][] = [];
  const types: string[] = [];
  const typed = (name: string) => {
    types.push(name);
    return name;
  };
  if (names.data) {
    props.push([
      "data",
      model === undefined
        ? "// biome-ignore lint/suspicious/noExplicitAny: compiled without a model"
        : "",
      model === undefined ? "any" : typed(model.data ?? "Data"),
    ]);
  }
  if (names.actions.size > 0) {
    const used = [...names.actions].sort().map(quote).join(" | ");
    props.push([
      "actions",
      "",
      model === undefined
        ? `Readonly<Record<${used}, (params?: Readonly<Record<string, unknown>>) => void>>`
        : `Pick<${typed(model.actions ?? "Actions")}, ${used}>`,
    ]);
  }
  if (names.set) props.push(["set", "", "(pointer: string, value: unknown) => void"]);
  const fixedLocale = names.locale && options.locale !== undefined;
  if (names.locale && !fixedLocale) props.push(["locale?", "", "string"]);
  if (names.timeZone) props.push(["timeZone?", "", "string"]);
  if (types.length > 0 && model !== undefined)
    imports.push({ from: model.from, type: true, names: types });

  // Packages, then the application's own aliases and files; each by name.
  const rank = (from: string) => (from.startsWith(".") ? 2 : /^[@~]\//.test(from) ? 1 : 0);
  imports.sort(
    (a, b) => rank(a.from) - rank(b.from) || (a.from < b.from ? -1 : a.from > b.from ? 1 : 0),
  );
  const importLines = imports.map(({ from, type, names: used }) =>
    group(
      bracket(type ? "import type {" : "import {", [...new Set(used)].sort(), "}", line),
      ` from ${quote(from)}`,
    ),
  );

  const parameters = props.map(([name]) =>
    name === "locale?" ? "locale = 'en'" : name.replace("?", ""),
  );
  const signature: Doc =
    props.length === 0
      ? `export function ${options.name}() {`
      : [
          `export function ${options.name}(`,
          bracket("{", parameters, "}", line),
          `: ${options.name}Props) {`,
        ];
  const top = asCode([built.view]);
  return [
    `// Generated by ${options.package} from ${options.source}: do not edit.`,
    hardline,
    ...(built.interactive ? ["'use client'", hardline] : []),
    hardline,
    ...(importLines.length === 0 ? [] : [joinDocs(importLines, hardline), hardline, hardline]),
    ...(props.length === 0
      ? []
      : [
          `export interface ${options.name}Props {`,
          indent(
            hardline,
            joinDocs(
              props.flatMap(([name, note = "", type = "unknown"]) => [
                ...(note === "" ? [] : [note]),
                `readonly ${name}: ${type}`,
              ]),
              hardline,
            ),
          ),
          hardline,
          "}",
          hardline,
          hardline,
        ]),
    signature,
    indent(
      hardline,
      ...(fixedLocale ? [`const locale = ${quote(options.locale as string)}`, hardline] : []),
      ["return ", top],
    ),
    hardline,
    "}",
    hardline,
  ];
}

export const isComponentName = (name: string): boolean => isName(name) && /^[A-Z]/.test(name);
