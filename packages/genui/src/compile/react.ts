/* A built view printed as a React component in TypeScript. */

import { type Built, keyed, type Prop, type Value, type View } from "./build";
import { type Doc, group, hardline, indent, joinDocs, line, softline, whenBroken } from "./doc";
import { isName, quote } from "./expression";
import { Guards, isPlainText, moduleParts, not, type PrintOptions, valueCode } from "./values";

const guards = new Guards();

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
    case "presence":
      return paren(presence(only));
    case "fragment":
      if (only.key === undefined && only.children.length <= 1) return asCode(only.children);
      return paren(fragment(only.key, only.children));
    case "text":
      return quote(only.text);
    case "code":
      return only.code;
    case "if":
      return [
        only.test,
        " ? ",
        guards.within(only.test, () => asCode(only.yes)),
        " : ",
        asCode(only.other),
      ];
    case "each":
      return [
        `${only.list}.map((${only.item}${only.index === undefined ? "" : `, ${only.index}`}) => `,
        arrowBody(guards.views([only.body])),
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

/** What comes and goes, by being rendered or not. */
function presence({ motion, body, when, each }: Extract<View, { kind: "presence" }>): Doc {
  const conditional = (test: string | undefined, view: View): View =>
    test === undefined || test === "true" ? view : { kind: "if", test, yes: [view], other: [] };
  return element("PresenceGroup", motion, [
    each === undefined
      ? conditional(when?.test, body)
      : { kind: "each", ...each, body: conditional(each.test, keyed(body, each.key)) },
  ]);
}

/** One child inside an element. */
function child(view: View): Doc {
  switch (view.kind) {
    case "element":
      return element(view.name, view.props, view.children);
    case "presence":
      return presence(view);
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
    render === undefined ? inner.map(child) : [["{", valueCode(render.value, drawn), "}"]];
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

function attribute({ name, value: given }: Prop): Doc {
  const value = guards.value(name, given);
  if (value.kind === "spread") return `{...${value.code}}`;
  if (value.kind === "text") {
    return /["\\&\n\r]/.test(value.text)
      ? `${name}={${quote(value.text)}}`
      : `${name}="${value.text}"`;
  }
  if (value.kind === "code" && value.code === "true") return name;
  const [only] = value.kind === "view" ? value.views : [];
  if (value.kind === "view" && value.views.length === 1 && only?.kind === "element") {
    const inner = element(only.name, only.props, only.children);
    return group(`${name}={`, indent(softline, inner), softline, "}");
  }
  if (value.kind === "code" && typeof value.code === "string") {
    return group(`${name}={`, indent(softline, value.code), softline, "}");
  }
  return [`${name}={`, valueCode(value, drawn), "}"];
}

/** Elements inside an expression. */
function drawn(value: Value): Doc {
  if (value.kind === "view") return asCode(value.views);
  if (value.kind === "draw") {
    // The condition stays inside as well: the function is where the value is read.
    const draw: Doc = ["() => ", arrowBody(guards.views(value.views))];
    if (value.test === undefined || value.other === undefined) return draw;
    return [value.test, " ? ", draw, " : ", valueCode(value.other, drawn)];
  }
  if (value.kind !== "row") return "undefined";
  const test = guards.needed([value.list, value.views]);
  return [
    "({ index }) => {",
    indent(
      hardline,
      joinDocs(
        [
          ...(test === undefined ? [] : [`if (${not(test)}) return null`]),
          `const ${value.item} = ${value.list}[index]`,
          `if (${value.item} === undefined) return null`,
          [
            "return ",
            test === undefined
              ? asCode(value.views)
              : guards.within(test, () => asCode(value.views)),
          ],
        ],
        hardline,
      ),
    ),
    hardline,
    "}",
  ];
}

const usesFragment = (view: View): boolean => {
  switch (view.kind) {
    case "fragment":
      return view.key !== undefined || view.children.some(usesFragment);
    case "element":
      return (
        view.children.some(usesFragment) ||
        view.props.some(({ value }) => "views" in value && value.views.some(usesFragment))
      );
    case "if":
      return view.yes.some(usesFragment) || view.other.some(usesFragment);
    case "each":
      return usesFragment(view.body);
    case "presence":
      return (view.each !== undefined && view.body.kind !== "element") || usesFragment(view.body);
    default:
      return false;
  }
};

export function reactModule(built: Built, options: PrintOptions): Doc {
  const parts = moduleParts(
    built,
    options,
    "react",
    usesFragment(built.view) ? [{ from: "react", type: false, names: ["Fragment"] }] : [],
  );
  return [
    `// ${parts.note}`,
    hardline,
    ...(built.interactive ? ["'use client'", hardline] : []),
    hardline,
    ...(parts.imports.length === 0 ? [] : [joinDocs(parts.imports, hardline), hardline, hardline]),
    ...(parts.hasProps ? [parts.interface("export "), hardline, hardline] : []),
    ...(parts.hasProps
      ? [`export function ${options.name}(`, parts.parameters, `: ${options.name}Props) {`]
      : [`export function ${options.name}() {`]),
    indent(hardline, ...(parts.fixedLocale === undefined ? [] : [parts.fixedLocale, hardline]), [
      "return ",
      asCode([built.view]),
    ]),
    hardline,
    "}",
    hardline,
  ];
}

export const isComponentName = (name: string): boolean => isName(name) && /^[A-Z]/.test(name);
