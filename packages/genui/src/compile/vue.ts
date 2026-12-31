/* A built view printed as a Vue single-file component. */

import type { Built, Prop, Value, View } from "./build";
import { type Doc, group, hardline, indent, joinDocs, line, mapText, softline } from "./doc";
import { quote } from "./expression";
import { SLOTS } from "./runtimes.generated";
import { attributeName } from "./table";
import {
  Guards,
  isPlainText,
  moduleParts,
  type PrintOptions,
  presenceItems,
  valueCode,
} from "./values";

type Element = Extract<View, { kind: "element" }>;

/** Models that keep their name; `value` is `modelValue`. */
const MODELS = new Set([
  "checked",
  "open",
  "collapsed",
  "inputValue",
  "page",
  "sizes",
  "selectedIds",
  "targetValues",
]);
const kebab = (name: string) => name.replace(/(?<=[a-z0-9])[A-Z]/g, "-$&").toLowerCase();

function eventOf(handler: string): string {
  const name = handler.slice(2);
  const model = name.endsWith("Change")
    ? `${name[0]?.toLowerCase()}${name.slice(1, -"Change".length)}`
    : undefined;
  if (model === "value") return "update:modelValue";
  return model !== undefined && MODELS.has(model) ? `update:${model}` : kebab(name);
}

const inQuotes = (doc: Doc): Doc =>
  mapText(doc, (text) => text.replace(/&(?=[#\w])/g, "&amp;").replace(/"/g, "&quot;"));
const bound = (name: string, doc: Doc): Doc =>
  typeof doc === "string"
    ? group(`${name}="`, indent(softline, inQuotes(doc)), softline, '"')
    : [`${name}="`, inQuotes(doc), '"'];

export function vueModule(built: Built, options: PrintOptions): Doc {
  const drawn = (): Doc => {
    options.refuse(
      "A Vue template takes no elements inside a list given as data.",
      "Leave the icon out, or use a component whose items are its children.",
    );
    return "undefined";
  };

  const guards = new Guards();

  function attribute(prop: Prop, form: boolean): Doc {
    const { value } = prop;
    const name =
      prop.state === true && prop.name === "value" ? "modelValue" : attributeName(prop.name);
    if (value.kind === "spread") return bound("v-bind", value.code);
    if (value.kind === "text") {
      return `${name}="${value.text.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`;
    }
    if (value.kind === "code" && value.code === "true") return name;
    if (value.kind === "handler" && /^on[A-Z]/.test(name)) {
      const body = form ? value.body.slice(1) : value.body;
      const param = form ? undefined : value.param;
      const [only] = body;
      const event = `@${eventOf(name)}${form ? ".prevent" : ""}`;
      return param === undefined && body.length === 1 && only !== undefined
        ? bound(event, [only])
        : [
            `${event}="`,
            inQuotes(valueCode({ kind: "handler", body, ...(param ? { param } : {}) }, drawn)),
            '"',
          ];
    }
    // A listener is checked under the conditions around it; another function is not.
    return bound(`:${name}`, valueCode(guards.value(name, value), drawn));
  }

  /** `<name …>`, with directives ahead of its props. */
  function tag(
    name: string,
    directives: readonly Doc[],
    attributes: readonly Doc[],
    body: readonly Doc[],
    words = false,
  ): Doc {
    const given = [...directives, ...attributes];
    const open: Doc[] = [
      `<${name}`,
      ...(given.length === 0 ? [] : [indent(line, joinDocs(given, line))]),
    ];
    if (body.length === 0) return group(...open, given.length === 0 ? " />" : [line, "/>"]);
    const start = group(...open, given.length === 0 ? ">" : [softline, ">"]);
    return words
      ? group(start, indent(softline, body), softline, `</${name}>`)
      : [start, indent(hardline, joinDocs(body, hardline)), hardline, `</${name}>`];
  }

  function element(view: Element, directives: readonly Doc[] = []): Doc {
    const slots: Doc[] = [];
    const attributes: Doc[] = [];
    let row: Extract<Value, { kind: "row" }> | undefined;
    for (const prop of view.props) {
      const { name, value } = prop;
      const slot: readonly View[] | undefined =
        value.kind === "view"
          ? value.views
          : SLOTS[view.name]?.includes(name) !== true
            ? undefined
            : value.kind === "text"
              ? [{ kind: "text", text: value.text }]
              : value.kind === "code" && typeof value.code === "string"
                ? [{ kind: "code", code: value.code }]
                : undefined;
      if (value.kind === "row") row = value;
      else if (slot !== undefined) {
        // A slot with nothing in it is not given at all: the component leaves its place out.
        const [only] = slot;
        const lone = slot.length === 1 && only?.kind === "if" && only.other.length === 0;
        slots.push(
          tag(
            "template",
            lone ? [bound("v-if", only.test), `#${name}`] : [`#${name}`],
            [],
            children(lone ? only.yes : slot),
          ),
        );
      } else attributes.push(attribute(prop, view.name === "form"));
    }
    if (row !== undefined) {
      // A row whose item is gone draws nothing: a list of one, or of none.
      const rows: View = {
        kind: "each",
        list: `${row.list}.slice(index, index + 1)`,
        item: row.item,
        index: undefined,
        body:
          row.views.length === 1
            ? (row.views[0] as View)
            : { kind: "fragment", children: row.views },
      };
      return tag(view.name, directives, [...attributes, 'v-slot="{ index }"'], [child(rows)]);
    }
    const inner = children(view.children);
    const words =
      view.children.length === 1 && ["text", "code"].includes(view.children[0]?.kind ?? "");
    // Beside named slots, the rest is the default one's.
    return tag(
      view.name,
      directives,
      attributes,
      [...slots, ...inner],
      words && slots.length === 0,
    );
  }

  /** `views` where one directive has to hold them all. */
  function under(views: readonly View[], directives: readonly Doc[]): Doc {
    const [only] = views;
    return views.length === 1 && only?.kind === "element"
      ? element(only, directives)
      : tag("template", directives, [], children(views));
  }

  function conditions(view: Extract<View, { kind: "if" }>, directive = "v-if"): Doc[] {
    if (view.yes.length === 0 && view.other.length > 0)
      return conditions(
        { ...view, test: `!(${view.test})`, yes: view.other, other: [] },
        directive,
      );
    const first = guards.within(view.test, () => under(view.yes, [bound(directive, view.test)]));
    const [next] = view.other;
    if (next === undefined) return [first];
    return view.other.length === 1 && next.kind === "if"
      ? [first, ...conditions(next, "v-else-if")]
      : [first, under(view.other, ["v-else"])];
  }

  function each(view: Extract<View, { kind: "each" }>): Doc {
    const directive = bound(
      "v-for",
      `${view.index === undefined ? view.item : `(${view.item}, ${view.index})`} in ${view.list}`,
    );
    // The key goes where the loop is.
    let key: string | undefined;
    const unkeyed = (body: View): View => {
      if (body.kind === "if") return { ...body, yes: body.yes.map(unkeyed) };
      if (body.kind === "fragment") {
        key = body.key;
        return { kind: "fragment", children: body.children };
      }
      if (body.kind !== "element") return body;
      const own = body.props.find((prop) => prop.name === "key");
      if (own?.value.kind === "code") key = String(own.value.code);
      return { ...body, props: body.props.filter((prop) => prop !== own) };
    };
    const body = unkeyed(view.body);
    return under(body.kind === "fragment" ? body.children : [body], [
      directive,
      bound(":key", key ?? "0"),
    ]);
  }

  function presence(view: Extract<View, { kind: "presence" }>): Doc {
    const { items, getKey, scope, body } = presenceItems(view);
    return tag(
      "PresenceGroup",
      [],
      [
        ...view.motion.map((prop) => attribute(prop, false)),
        bound(":items", items),
        ...(getKey === undefined ? [] : [bound(":getKey", getKey)]),
        ...(scope === "" ? [] : [bound("v-slot", `{ ${scope} }`)]),
      ],
      children([body]),
    );
  }

  function child(view: View): Doc {
    switch (view.kind) {
      case "element":
        return element(view);
      case "text":
        return isPlainText(view.text)
          ? view.text
          : ["{{ ", quote(view.text).replace(/\}\}/g, "}\\u007d"), " }}"];
      case "code":
        return `{{ ${view.code} }}`;
      case "if":
        return joinDocs(conditions(view), hardline);
      case "each":
        return each(view);
      case "presence":
        return presence(view);
      case "fragment":
        return joinDocs(children(view.children), hardline);
    }
  }
  const children = (views: readonly View[]): Doc[] =>
    views.filter((view) => view.kind !== "fragment" || view.children.length > 0).map(child);

  const parts = moduleParts(built, options, "vue");
  const script: Doc[] = [
    ...parts.imports,
    ...(parts.imports.length === 0 || !parts.hasProps ? [] : [""]),
    ...(parts.hasProps
      ? [
          parts.interface("export "),
          "",
          ["const ", parts.parameters, ` = defineProps<${options.name}Props>()`],
        ]
      : []),
    ...(parts.fixedLocale === undefined ? [] : [parts.fixedLocale]),
  ];
  return [
    `<!-- ${parts.note} -->`,
    hardline,
    '<script setup lang="ts">',
    hardline,
    joinDocs(script, hardline),
    hardline,
    "</script>",
    hardline,
    hardline,
    "<template>",
    indent(hardline, joinDocs(children([built.view]), hardline)),
    hardline,
    "</template>",
    hardline,
  ];
}
