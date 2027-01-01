/*
 * What every runtime's output shares: a prop's value as a JavaScript expression, the imports, the
 * props the component takes. A printer gives how it writes elements inside an expression.
 */

import { escapeRegExp } from "../regexp";
import type { Built, ListItem, Value, View } from "./build";
import { bracket, type Doc, group, hardline, indent, joinDocs, line, softline } from "./doc";
import { property, quote } from "./expression";
import type { Runtime } from "./table";

export interface PrintOptions {
  readonly name: string;
  readonly package: string;
  readonly source: string;
  readonly locale: string | undefined;
  readonly model?: { readonly from: string; readonly data?: string; readonly actions?: string };
  readonly blocks: Readonly<Record<string, { readonly from: string; readonly export?: string }>>;
  /** Notes what the target has no form for. */
  readonly refuse: (message: string, hint: string) => void;
}

/** Text a template reads as written: no markup, no entity, no space it would drop. */
export const isPlainText = (text: string) =>
  !/[{}<>&\n\r\t]/.test(text) && text.trim() === text && !/ {2}/.test(text);

const starts = (doc: Doc, text: string): boolean =>
  typeof doc === "string"
    ? doc.startsWith(text)
    : Array.isArray(doc) && doc[0] !== undefined && starts(doc[0] as Doc, text);

/** `(params) => body`: one call on the line, more on lines of their own. */
export function arrow(params: string, body: readonly Doc[]): Doc {
  const [only] = body;
  if (body.length === 1 && only !== undefined && !starts(only, "if ")) {
    return [`(${params}) => `, only];
  }
  return [`(${params}) => {`, indent(hardline, joinDocs(body, hardline)), hardline, "}"];
}

/** A value as an expression; `drawn` writes elements in one, where the target can. */
export function valueCode(value: Value, drawn: (value: Value) => Doc): Doc {
  switch (value.kind) {
    case "text":
      return quote(value.text);
    case "code":
    case "spread":
      return value.code;
    case "object":
      return bracket(
        "{",
        value.entries.map(([key, item]) => property(key, valueCode(item, drawn))),
        "}",
        line,
      );
    case "list":
      return listCode(value.items, drawn);
    case "handler":
      return arrow(value.param ?? "", value.body);
    default:
      return drawn(value);
  }
}

function listCode(items: readonly ListItem[], drawn: (value: Value) => Doc): Doc {
  const map = (item: ListItem): Doc => {
    const { each } = item;
    const value = valueCode(item.value, drawn);
    if (each === undefined) return value;
    const params = `${each.item}${each.index === undefined ? "" : `, ${each.index}`}`;
    return item.when === undefined
      ? [`${each.list}.map((${params}) => (`, value, "))"]
      : [`${each.list}.flatMap((${params}) => (${item.when} ? [`, value, "] : []))"];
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

/** `test` turned about. */
export const not = (test: string): string => (test.includes(" ") ? `!(${test})` : `!${test}`);

/** What a condition that holds says is there: `isTrue(data.art)`, of a test that needs all of it. */
const truths = (test: string): string[] =>
  / \|\| | \? /.test(test) ? [] : (test.match(/(?<!!)\bisTrue\([\w$.]+\)/g) ?? []);

/**
 * The conditions around what is being written. TypeScript forgets inside a function what a condition
 * around it says of a property, so a function that reads one is given it again.
 */
export class Guards {
  private held: string[] = [];

  /** `run` where `test` holds. */
  within<T>(test: string, run: () => T): T {
    const before = this.held;
    this.held = [...new Set([...before, ...truths(test)])];
    try {
      return run();
    } finally {
      this.held = before;
    }
  }

  /** The conditions `content` reads the values of, as one; handlers in it have their own. */
  needed(content: unknown): string | undefined {
    if (this.held.length === 0) return undefined;
    const text = JSON.stringify(content, (_, each) => (each?.kind === "handler" ? null : each));
    const tests = this.held.filter((test) => {
      const path = escapeRegExp(test.slice("isTrue(".length, -1));
      return new RegExp(`(?<![\\w$.])${path}(?![\\w$])`).test(text);
    });
    return tests.length === 0 ? undefined : tests.join(" && ");
  }

  /** What a function draws, under the conditions it needs. */
  views(views: readonly View[]): readonly View[] {
    const [only] = views;
    // A condition of its own that says so already is enough.
    const lone = views.length === 1 && only?.kind === "if" && only.other.length === 0;
    const own = lone ? truths(only.test) : [];
    const test = this.needed(views)
      ?.split(" && ")
      .filter((each) => !own.includes(each))
      .join(" && ");
    if (test === undefined || test === "") return views;
    if (!lone) return [{ kind: "if", test, yes: views, other: [] }];
    const rest = / \|\| | \?\?? /.test(only.test) ? `(${only.test})` : only.test;
    return [{ ...only, test: `${test} && ${rest}` }];
  }

  /** A function given as a prop, each statement of it under the conditions it needs. */
  value(name: string, value: Value): Value {
    if (value.kind === "object")
      return {
        ...value,
        entries: value.entries.map(([key, each]) => [key, this.value(key, each)] as const),
      };
    if (value.kind !== "handler" || this.held.length === 0) return value;
    const body = value.body.map((statement): Doc => {
      const test = this.needed(statement);
      if (test === undefined) return statement;
      return /^on[A-Z]/.test(name)
        ? [`if (${test}) `, statement]
        : [test, " ? ", statement, ` : ${value.param ?? "undefined"}`];
    });
    return { ...value, body };
  }
}

export interface Import {
  readonly from: string;
  readonly type: boolean;
  readonly names: readonly string[];
}

/** The component's own parts of a module: its imports, its props' types, what it takes. */
export function moduleParts(
  built: Built,
  options: PrintOptions,
  target: Runtime,
  extra: readonly Import[] = [],
) {
  const { names } = built;
  const imports: Import[] = [...extra];
  if (names.ops.size > 0)
    imports.push({ from: `${options.package}/genui/ops`, type: false, names: [...names.ops] });
  if (target !== "elements") {
    for (const [sub, used] of built.imports) {
      imports.push({
        from: `${options.package}/${target}${sub === "" ? "" : `/${sub}`}`,
        type: false,
        names: [...used],
      });
    }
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
  const props: [name: string, note: string, type: string][] = [];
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
  if (names.refs.size > 0) {
    if (target !== "react")
      options.refuse("A ref by name is React's.", "Give the node an id, or use a Block.");
    const used = [...names.refs].sort().map(quote).join(" | ");
    props.push([
      "refs?",
      "// biome-ignore lint/suspicious/noExplicitAny: a ref of whichever element it is given",
      `Readonly<Partial<Record<${used}, Ref<any>>>>`,
    ]);
    imports.push({ from: "react", type: true, names: ["Ref"] });
  }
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
  return {
    imports: imports
      .filter((each) => each.names.length > 0)
      .map(({ from, type, names: used }) =>
        group(
          bracket(type ? "import type {" : "import {", [...new Set(used)].sort(), "}", line),
          ` from ${quote(from)}`,
        ),
      ),
    hasProps: props.length > 0,
    parameters: bracket(
      "{",
      props.map(([name]) => (name === "locale?" ? "locale = 'en'" : name.replace("?", ""))),
      "}",
      line,
    ),
    /** The props' interface, with what `before` puts ahead of its name. */
    interface: (before: string): Doc => [
      `${before}interface ${options.name}Props {`,
      indent(
        hardline,
        joinDocs(
          props.flatMap(([name, note, type]) => [
            ...(note === "" ? [] : [note]),
            `readonly ${name}: ${type}`,
          ]),
          hardline,
        ),
      ),
      hardline,
      "}",
    ],
    fixedLocale: fixedLocale ? `const locale = ${quote(options.locale as string)}` : undefined,
    note: `Generated by ${options.package} from ${options.source}: do not edit.`,
  };
}

/** The items a presence group shows and what each is drawn from, for Vue and Svelte. */
export function presenceItems(view: Extract<View, { kind: "presence" }>) {
  const { each, when } = view;
  if (each !== undefined) {
    const params = `${each.item}${each.index === undefined ? "" : `, ${each.index}`}`;
    const both = each.index === undefined ? `{ ${each.item} }` : `{ ${params} }`;
    return each.test === undefined
      ? {
          items: each.list,
          getKey: `(${params}) => ${each.key}`,
          scope: `item: ${each.item}${each.index === undefined ? "" : `, index: ${each.index}`}`,
          body: view.body,
        }
      : {
          items: `${each.list}.flatMap((${params}) => (${each.test} ? [${both}] : []))`,
          getKey: `(${both}) => ${each.key}`,
          scope: `item: ${both}`,
          body: view.body,
        };
  }
  const keep = when?.keep ?? [];
  const test = when?.test ?? "true";
  const kept = keep.length === 0 ? "true" : `{ ${keep.join(", ")} }`;
  return {
    items: test === "true" ? `[${kept}]` : `${test} ? [${kept}] : []`,
    getKey: undefined,
    scope: keep.length === 0 ? "" : `item: ${kept}`,
    // Tested again on what was kept: its fields are then known to be there.
    body:
      test === "true"
        ? view.body
        : ({ kind: "if", test, yes: [view.body], other: [] } satisfies View),
  };
}
