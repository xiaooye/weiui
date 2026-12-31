/*
 * A built view printed as a function for WeiUI Elements: a tree of `h(tag, props, …children)`
 * (`@weiui/genui/dom`), which `mount` puts in a page and keeps up to date. The markup is that of the
 * Elements package itself: its own printer writes each family's elements and parts, with a mark
 * where a value or a condition of the view goes, and what it wrote is read back as calls.
 */

import { anatomies } from "./anatomy.generated";
import type { Built, Prop, Value, View } from "./build";
import { type Doc, group, hardline, indent, joinDocs, line, softline } from "./doc";
import { keyOf, quote } from "./expression";
import {
  type Anatomy,
  type Child,
  family,
  type InnerNode,
  NATIVE,
  type Node,
  type PartAnatomy,
  part,
  printMarkup,
  tag,
} from "./markup.generated";
import { attributeName } from "./table";
import { arrow, Guards, moduleParts, not, type PrintOptions, valueCode } from "./values";

type Element = Extract<View, { kind: "element" }>;
interface Place {
  readonly family: string;
  readonly part?: string;
}

/** Each export's place in the markup: a family's element, or a part in one. */
const places: ReadonlyMap<string, Place> = (() => {
  const out = new Map<string, Place>();
  for (const [name, anatomy] of Object.entries(anatomies)) {
    if (!out.has(name)) out.set(name, { family: name });
    if (!out.has(anatomy.name)) out.set(anatomy.name, { family: name });
  }
  for (const [name, anatomy] of Object.entries(anatomies))
    for (const [marker, own] of Object.entries(anatomy.parts))
      if (!out.has(own.name)) out.set(own.name, { family: name, part: marker });
  // The one family whose element has its part's name.
  const step = Object.entries(anatomies.Step?.parts ?? {}).find(([, own]) => own.name === "Step");
  out.set("Stepper", { family: "Step" });
  if (step !== undefined) out.set("Step", { family: "Step", part: step[0] });
  return out;
})();

/** Events a family's element names otherwise than the rest do. */
const EVENTS: Readonly<Record<string, string>> = {
  onReachEnd: "reachEnd",
  "PromptInput.onSubmit": "prompt-submit",
};
const kebab = (name: string) => name.replace(/(?<=[a-z0-9])[A-Z]/g, "-$&").toLowerCase();

const [OPEN, CLOSE] = ["\uE000", "\uE001"];
const MARK = /\uE000(\d+)\uE001/;
const raw = (html: string): Node => ({ $: "raw", html });

const slotsIn = (nodes: readonly InnerNode[] = []): string[] =>
  nodes.flatMap((node) => ("slot" in node ? [node.slot] : slotsIn(node.children)));

interface Read {
  readonly tag: string;
  readonly attributes: Map<string, string | true>;
  readonly children: (Read | string)[];
}
const VOID = new Set(["input", "img", "br", "hr"]);
const plain = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

/** The printer's own markup, read back: well-formed, every special character escaped. */
function read(html: string): (Read | string)[] {
  const root: Read = { tag: "", attributes: new Map(), children: [] };
  const stack = [root];
  for (const [token] of html.matchAll(/<[^>]*>|[^<]+/g)) {
    const top = stack[stack.length - 1] as Read;
    if (!token.startsWith("<")) top.children.push(plain(token));
    else if (token.startsWith("</")) stack.pop();
    else {
      const [, name = "", rest = ""] = /^<([^\s>]+)([\s\S]*?)\/?>$/.exec(token) ?? [];
      const attributes = new Map<string, string | true>();
      for (const [, key = "", , value] of rest.matchAll(/\s([^\s=]+)(="([^"]*)")?/g))
        attributes.set(key, value === undefined ? true : plain(value));
      const node: Read = { tag: name, attributes, children: [] };
      top.children.push(node);
      if (!VOID.has(name)) stack.push(node);
    }
  }
  return root.children;
}

export function elementsModule(built: Built, options: PrintOptions): Doc {
  const marks: Doc[] = [];
  const mark = (doc: Doc) => `${OPEN}${marks.push(doc) - 1}${CLOSE}`;
  const used = new Set<string>();
  const guards = new Guards();
  let usesNode = false;
  let calling = false;

  const drawn = (value: Value): Doc => {
    if (value.kind !== "row") {
      options.refuse(
        "An element takes no elements inside a list given as data.",
        "Leave the icon out, or use a component whose items are its children.",
      );
      return "undefined";
    }
    usesNode = true;
    const test = guards.needed([value.list, value.views]);
    const [only] = value.views;
    const row = () => (only === undefined ? "null" : asCode(calls(print([only]))[0]));
    const shown = test === undefined ? row() : guards.within(test, row);
    const nothing = "return document.createTextNode('')";
    return [
      "({ index }: { index: number }) => {",
      indent(
        hardline,
        joinDocs(
          [
            ...(test === undefined ? [] : [`if (${not(test)}) ${nothing}`]),
            `const ${value.item} = ${value.list}[index]`,
            `if (${value.item} === undefined) ${nothing}`,
            "return toNode(",
          ],
          hardline,
        ),
        indent(hardline, shown),
        hardline,
        ")",
      ),
      hardline,
      "}",
    ];
  };

  const print = (views: readonly View[]): string =>
    printMarkup(anatomies, ...views.map((view) => toChild(view))).html;

  function toChild(view: View): Child {
    switch (view.kind) {
      case "text":
        return view.text;
      case "code":
        return mark(view.code);
      case "fragment":
        return view.key === undefined
          ? view.children.map(toChild)
          : [raw(`<x-with key="${mark(view.key)}">`), view.children.map(toChild), raw("</x-with>")];
      case "if":
        return [
          raw(`<x-if test="${mark(view.test)}"><x-yes>`),
          guards.within(view.test, () => view.yes.map(toChild)),
          raw("</x-yes><x-no>"),
          view.other.map(toChild),
          raw("</x-no></x-if>"),
        ];
      case "each":
        return [
          raw(
            `<x-each list="${mark(view.list)}" item="${mark(`${view.item}${view.index === undefined ? "" : `, ${view.index}`}`)}">`,
          ),
          guards.views([view.body]).map(toChild),
          raw("</x-each>"),
        ];
      case "presence": {
        const motion = valueCode(
          { kind: "object", entries: view.motion.map(({ name, value }) => [name, value]) },
          drawn,
        );
        const { each, when } = view;
        const key = each === undefined ? "" : ` key="${mark(each.key)}"`;
        const body: Child = [
          raw(`<x-with motion="${mark(motion)}"${key}>`),
          toChild(view.body),
          raw("</x-with>"),
        ];
        const test = each === undefined ? when?.test : each.test;
        const shown: Child =
          test === undefined || test === "true"
            ? body
            : [
                raw(`<x-if test="${mark(test)}"><x-yes>`),
                body,
                raw("</x-yes><x-no></x-no></x-if>"),
              ];
        if (each === undefined) return shown;
        const params = `${each.item}${each.index === undefined ? "" : `, ${each.index}`}`;
        return [
          raw(`<x-each list="${mark(each.list)}" item="${mark(params)}">`),
          shown,
          raw("</x-each>"),
        ];
      }
      case "element":
        return toElement(view);
    }
  }

  /** A handler as the listener of the event it is: the new value is the event's `detail`. */
  const listener = (value: Extract<Value, { kind: "handler" }>): Doc => {
    if (value.param === undefined) return arrow("", value.body);
    if (value.param === "event") return arrow("event: Event", value.body);
    const { param } = value;
    return arrow(`{ detail: ${param} }: CustomEvent`, value.body);
  };

  /** The part `view` stands for first, looking into conditions and lists. */
  const partIn = (view: View | undefined): PartAnatomy | undefined => {
    if (view === undefined) return undefined;
    if (view.kind === "if") return partIn(view.yes[0]);
    if (view.kind === "each" || view.kind === "presence") return partIn(view.body);
    if (view.kind === "fragment") return partIn(view.children[0]);
    const place = view.kind === "element" ? places.get(view.name) : undefined;
    return place?.part === undefined ? undefined : anatomies[place.family]?.parts[place.part];
  };

  /** Children, those that sit in a part the view does not name (a speed dial's menu) put in it. */
  function held(views: readonly View[], anatomy: Anatomy | undefined, within?: string): Child[] {
    const out: Child[] = [];
    let run: { parent: string; list: Child[] } | undefined;
    for (const view of views) {
      const parent = partIn(view)?.parent;
      const needs =
        parent !== undefined &&
        parent !== within &&
        within === undefined &&
        anatomy?.parts[parent] !== undefined;
      if (!needs) {
        run = undefined;
        out.push(toChild(view));
        continue;
      }
      if (run?.parent !== parent) {
        run = { parent, list: [] };
        out.push(part(parent, {}, run.list));
      }
      run.list.push(toChild(view));
    }
    return out;
  }

  function toElement(view: Element): Child {
    if (view.name === "Shift")
      return [
        raw(`<x-with shift="${mark("true")}">`),
        view.children.map(toChild),
        raw("</x-with>"),
      ];
    if (view.name === "span") return tag("span", {}, ...view.children.map(toChild));
    if (view.name === "form") {
      const [prop] = view.props;
      const submit = prop?.value.kind === "handler" ? mark(listener(prop.value)) : "";
      return tag("form", { "@submit": submit }, ...view.children.map(toChild));
    }
    if (built.blocks.has(view.name)) {
      const params = valueCode(
        {
          kind: "object",
          entries: view.props.flatMap(({ name, value }) =>
            value.kind === "spread"
              ? []
              : value.kind === "view"
                ? [[name, { kind: "code", code: several(read(print(value.views))) }] as const]
                : [[name, value] as const],
          ),
        },
        drawn,
      );
      return [
        raw(`<x-block name="${mark(view.name)}" params="${mark(params)}">`),
        view.children.map(toChild),
        raw("</x-block>"),
      ];
    }
    const place = places.get(view.name);
    const anatomy = place === undefined ? undefined : anatomies[place.family];
    if (place === undefined || anatomy === undefined) {
      options.refuse(`WeiUI Elements has no ${view.name}.`, "Use another component.");
      return "";
    }
    used.add(place.family);
    const spec = place.part === undefined ? undefined : anatomy.parts[place.part];
    const host: Record<string, string> = {};
    const props: Record<string, string | number | boolean> = {};
    const slots: Record<string, Child> = {};
    const places_ = slotsIn(
      spec === undefined ? (anatomy.own ? [anatomy.own] : anatomy.inner) : spec.inner,
    );
    const named = spec === undefined ? anatomy.attributes : spec.props;
    let handed = false;
    for (const prop of view.props) {
      const value = guards.value(prop.name, prop.value);
      const name = attributeName(prop.name);
      if (name === "asChild") handed = true;
      else if (name === "key") host.key = mark(valueCode(value, drawn));
      else if (value.kind === "row") host[".content"] = mark(drawn(value));
      else if (value.kind === "view") slots[name] = value.views.map(toChild);
      else if (value.kind === "handler" && /^on[A-Z]/.test(name)) {
        const event = EVENTS[`${place.family}.${name}`] ?? EVENTS[name] ?? kebab(name.slice(2));
        host[`@${event}`] = mark(listener(value));
      } else if (name.startsWith("data-wui-") || name === "aria-live") {
        host[name] = value.kind === "text" ? value.text : mark(valueCode(value, drawn));
      } else if (value.kind === "text") {
        if (!(name in named) && places_.includes(name)) slots[name] = value.text;
        else props[name] = value.text;
      } else {
        // A function of the element is typed by no property: it says what it takes.
        const code =
          value.kind === "handler" && value.param === "index"
            ? arrow("index: number", value.body)
            : valueCode(value, drawn);
        const flat = typeof code === "string" ? code : undefined;
        const literal = flat === "true" ? true : flat === "false" ? false : Number(flat);
        const property =
          spec === undefined &&
          (prop.state === true ||
            anatomy.properties.includes(name) ||
            flat === undefined ||
            /^(?:[[{]|toDays?\()/.test(flat));
        if (property) host[`.${name}`] = mark(code);
        else if (typeof literal === "boolean" || !Number.isNaN(literal)) props[name] = literal;
        else if (!(name in named) && places_.includes(name)) slots[name] = mark(code);
        else props[name] = mark(code);
      }
    }
    const given = {
      ...props,
      ...(Object.keys(host).length === 0 ? {} : { $host: host }),
      ...(Object.keys(slots).length === 0 ? {} : { $slots: slots }),
    };
    if (place.part === undefined)
      return family(place.family, given, ...held(view.children, anatomy));

    // Elements has no `asChild`: the part is written as itself, holding what its one child holds;
    // one with no element of its own is that child's own element.
    const [only] = view.children;
    const merged = handed || spec?.tag === "";
    if (merged && only?.kind === "element") {
      const own = anatomies[places.get(only.name)?.family ?? ""]?.own;
      const taken: Record<string, string | number | boolean> = {};
      const heard: Record<string, string> = {};
      for (const { name, value } of only.props) {
        const native = own !== undefined && NATIVE[own.tag]?.includes(name) === true;
        const guarded = guards.value(name, value);
        if (guarded.kind === "handler" && name === "onClick")
          heard["@click"] = mark(listener(guarded));
        else if (!native && !/^(aria|data)-/.test(name)) continue;
        else if (value.kind === "text") taken[name.toLowerCase()] = value.text;
        else if (value.kind === "code") taken[name.toLowerCase()] = mark(value.code);
      }
      const inner = only.children.map(toChild);
      return spec?.tag === ""
        ? part(
            place.part,
            given,
            tag(own?.tag ?? "button", { ...own?.attrs, ...taken, ...heard }, ...inner),
          )
        : part(place.part, { ...given, $host: { ...host, ...taken, ...heard } }, ...inner);
    }
    return part(place.part, given, ...held(view.children, anatomy, place.part));
  }

  /* ── What was printed, as calls ───────────────────────────────────────────────────────────── */

  const text = (value: string): Doc[] =>
    value
      .split(/(\uE000\d+\uE001)/)
      .filter((piece) => piece !== "")
      .map((piece) => {
        const found = MARK.exec(piece);
        return found === null ? quote(piece) : (marks[Number(found[1])] as Doc);
      });
  const attributeCode = (value: string | true): Doc => {
    if (value === true) return "true";
    const pieces = text(value);
    if (pieces.length === 1) return /^\d+(\.\d+)?$/.test(value) ? value : (pieces[0] as Doc);
    if (pieces.length === 0) return "''";
    return `\`${value.replace(/[\\`]|\$\{/g, "\\$&").replace(/\uE000(\d+)\uE001/g, (_, at: string) => `\${${String(marks[Number(at)])}}`)}\``;
  };

  const asCode = (doc: Doc | undefined): Doc => doc ?? "null";
  const several = (nodes: readonly (Read | string)[], more?: ReadonlyMap<string, Doc>): Doc => {
    const docs = calls(nodes, more);
    return docs.length === 0
      ? "null"
      : docs.length === 1
        ? (docs[0] as Doc)
        : ["[", indent(softline, joinDocs(docs, [",", line])), softline, "]"];
  };

  /** Each node as a call; `more` are props the elements among them take besides. */
  function calls(
    nodes: readonly (Read | string)[] | string,
    more: ReadonlyMap<string, Doc> = new Map(),
  ): Doc[] {
    const list = typeof nodes === "string" ? read(nodes) : nodes;
    return list.flatMap((node): Doc[] => {
      if (typeof node === "string") return text(node);
      const { attributes, children } = node;
      const own = (name: string) => attributeCode(attributes.get(name) ?? "");
      switch (node.tag) {
        case "x-with": {
          const with_ = new Map(more);
          for (const [name, value] of attributes) with_.set(name, attributeCode(value));
          return calls(children, with_);
        }
        case "x-if": {
          const [yes, no] = children as [Read, Read];
          return [
            [own("test"), " ? ", several(yes.children, more), " : ", several(no.children, more)],
          ];
        }
        case "x-each":
          return [[own("list"), ".map((", own("item"), ") => ", several(children, more), ")"]];
        case "x-block":
          return [
            [
              own("name"),
              "(",
              own("params"),
              ...calls(children).flatMap((doc) => [", ", doc]),
              ")",
            ],
          ];
      }
      // An element that only holds a slot is there while there is something in it.
      const [only] = children;
      if (
        attributes.has("slot") &&
        children.length === 1 &&
        typeof only === "object" &&
        only.tag === "x-if" &&
        (only.children[1] as Read).children.length === 0
      ) {
        const inner: Read = { ...node, children: (only.children[0] as Read).children };
        return [
          [
            attributeCode(only.attributes.get("test") ?? ""),
            " ? ",
            ...calls([inner], more),
            " : null",
          ],
        ];
      }
      calling = true;
      const props = [
        ...[...more].map(([name, doc]): [string, Doc] => [name, doc]),
        ...[...attributes].map(([name, value]): [string, Doc] => [name, attributeCode(value)]),
      ].map(([name, doc]): Doc => [`${keyOf(name)}: `, doc]);
      const name = MARK.test(node.tag) ? attributeCode(node.tag) : quote(node.tag);
      const inner = calls(children);
      if (props.length === 0 && inner.length === 0) return [["h(", name, ")"]];
      const head: Doc =
        props.length === 0
          ? "null"
          : group("{", indent(line, joinDocs(props, [",", line])), line, "}");
      if (inner.length === 0) return [group("h(", name, ", ", head, ")")];
      return [
        group("h(", indent(softline, joinDocs([name, head, ...inner], [",", line])), softline, ")"),
      ];
    });
  }

  let body: Doc = "null";
  try {
    body = several(read(print([built.view])));
  } catch (error) {
    options.refuse(
      `Elements' markup has no place for part of it: ${(error as Error).message}.`,
      "Leave that part out, or use another component.",
    );
  }
  const defined = [...used].sort().map((name) => anatomies[name] as Anatomy);
  const parts = moduleParts(built, options, "elements", [
    {
      from: `${options.package}/genui/dom`,
      type: false,
      names: [...(calling ? ["h"] : []), "type ViewChild", ...(usesNode ? ["toNode"] : [])],
    },
    ...defined.map(({ name, file }) => ({
      from: `${options.package}/elements/${file}`,
      type: false,
      names: [`define${name}`],
    })),
  ]);
  return [
    `// ${parts.note}`,
    hardline,
    hardline,
    joinDocs(parts.imports, hardline),
    hardline,
    hardline,
    joinDocs(
      defined.map(({ name }) => `define${name}()`),
      hardline,
    ),
    hardline,
    hardline,
    ...(parts.hasProps ? [parts.interface("export "), hardline, hardline] : []),
    ...(parts.hasProps
      ? [
          `export function ${options.name}(`,
          parts.parameters,
          `: ${options.name}Props): ViewChild {`,
        ]
      : [`export function ${options.name}(): ViewChild {`]),
    indent(hardline, ...(parts.fixedLocale === undefined ? [] : [parts.fixedLocale, hardline]), [
      "return ",
      body,
    ]),
    hardline,
    "}",
    hardline,
  ];
}

export type { Prop };
