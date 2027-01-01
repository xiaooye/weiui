/* A built view printed as a Svelte 5 component. */

import type { Built, Prop, Value, View } from "./build";
import { type Doc, group, hardline, indent, joinDocs, line, softline } from "./doc";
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

/** Components whose one child is their own element: given to it by a `child` snippet. */
const hands = (view: Element): boolean =>
  view.name === "Shift" ||
  view.name === "TooltipTrigger" ||
  view.props.some(({ name, value }) => name === "asChild" && value.kind === "code");

export function svelteModule(built: Built, options: PrintOptions): Doc {
  const drawn = (): Doc => {
    options.refuse(
      "A Svelte component takes no elements inside a list given as data.",
      "Leave the icon out, or use a component whose items are its children.",
    );
    return "undefined";
  };
  const guards = new Guards();
  /** Snippets the elements of the block being written need declared ahead of them. */
  let ahead: { name: string; doc: Doc }[] = [];

  const block = (open: string, body: readonly Doc[], close: string): Doc[] => [
    open,
    indent(hardline, joinDocs(body, hardline)),
    hardline,
    close,
  ];
  const snippet = (head: string, body: readonly Doc[]): Doc =>
    block(`{#snippet ${head}}`, body, "{/snippet}");

  /** `views` in a block of their own, the snippets they need first. */
  function inside(views: readonly View[], handed: boolean): Doc[] {
    const outer = ahead;
    ahead = [];
    const body = children(views, handed);
    const own = ahead.map(({ doc }) => doc);
    ahead = outer;
    return [...own, ...body];
  }
  /** The content of a component: a snippet declared right in one would be a prop of it. */
  function content(views: readonly View[]): Doc[] {
    const outer = ahead;
    ahead = [];
    const body = children(views, false);
    const own = ahead.length;
    ahead = outer;
    return own === 0 ? body : [snippet("children()", again(views, false))];
  }

  /** The same in a snippet, a function of its own: what it reads is tested in it again. */
  const again = (views: readonly View[], handed: boolean) => inside(guards.views(views), handed);

  function attribute({ name: given, value: written }: Prop): Doc {
    const value = guards.value(given, written);
    const name = attributeName(given);
    if (value.kind === "spread") return `{...${value.code}}`;
    if (value.kind === "text") {
      return /["{}&\n\r]/.test(value.text)
        ? `${name}={${quote(value.text)}}`
        : `${name}="${value.text}"`;
    }
    if (value.kind === "code" && value.code === "true") return name;
    const own = name === "onClick" || name === "onSubmit" ? name.toLowerCase() : name;
    if (value.kind === "code" && typeof value.code === "string") {
      if (value.code === own) return `{${own}}`;
      return group(`${own}={`, indent(softline, value.code), softline, "}");
    }
    return [`${own}={`, valueCode(value, drawn), "}"];
  }

  function element(view: Element, handed: boolean): Doc {
    const inner: Doc[] = [];
    const attributes: Doc[] = handed ? ["{...props}"] : [];
    for (const prop of view.props) {
      const { name, value } = prop;
      if (name === "asChild" || name === "key") continue;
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
      if (value.kind === "row") inner.push(row(value));
      else if (slot !== undefined) {
        const [only] = slot;
        if (slot.length === 1 && only?.kind === "if" && only.other.length === 0) {
          // Given only while there is something in it: declared ahead of the element.
          let named = name;
          for (let n = 2; ahead.some((each) => each.name === named); n++) named = `${name}${n}`;
          ahead.push({ name: named, doc: snippet(`${named}()`, again(slot, false)) });
          attributes.push(`${name}={${only.test} ? ${named} : undefined}`);
        } else inner.push(snippet(`${name}()`, again(slot, false)));
      } else {
        // A form's own handlers are the page's; a component's keep their names.
        const own =
          view.name !== "form" && name === "onSubmit" ? { ...prop, name: " onSubmit" } : prop;
        const doc = attribute(own);
        attributes.push(own === prop ? doc : trimmed(doc));
      }
    }
    if (hands(view)) inner.push(snippet("child({ props })", again(view.children, true)));
    else if (view.name === "form") inner.push(...inside(view.children, false));
    else inner.push(...content(view.children));

    const open: Doc[] = [
      `<${view.name}`,
      ...(attributes.length === 0 ? [] : [indent(line, joinDocs(attributes, line))]),
    ];
    if (inner.length === 0) return group(...open, attributes.length === 0 ? " />" : [line, "/>"]);
    const start = group(...open, attributes.length === 0 ? ">" : [softline, ">"]);
    const words =
      inner.length === 1 &&
      view.children.length === 1 &&
      ["text", "code"].includes(view.children[0]?.kind ?? "");
    return words
      ? group(start, indent(softline, inner), softline, `</${view.name}>`)
      : [start, indent(hardline, joinDocs(inner, hardline)), hardline, `</${view.name}>`];
  }

  const row = (value: Extract<Value, { kind: "row" }>): Doc => {
    const test = guards.needed([value.list, value.views]);
    const body = (): Doc[] => [
      `{@const ${value.item} = ${value.list}[index]}`,
      block(`{#if ${value.item} !== undefined}`, inside(value.views, false), "{/if}"),
    ];
    return snippet(
      "children({ index })",
      test === undefined ? body() : [block(`{#if ${test}}`, guards.within(test, body), "{/if}")],
    );
  };

  function condition(view: Extract<View, { kind: "if" }>, handed: boolean, word = "{#if"): Doc[] {
    const [next] = view.other;
    const body = [
      `${word} ${view.test}}`,
      indent(
        hardline,
        joinDocs(
          guards.within(view.test, () => inside(view.yes, handed)),
          hardline,
        ),
      ),
      hardline,
    ];
    if (next === undefined) return [...body, "{/if}"];
    if (view.other.length === 1 && next.kind === "if")
      return [...body, ...condition(next, handed, "{:else if")];
    return [
      ...body,
      "{:else}",
      indent(hardline, joinDocs(inside(view.other, handed), hardline)),
      hardline,
      "{/if}",
    ];
  }

  function presence(view: Extract<View, { kind: "presence" }>): Doc {
    const { items, getKey, scope, body } = presenceItems(view);
    const motion: Prop[] = [
      ...view.motion,
      { name: "items", value: { kind: "code", code: items } },
      ...(getKey === undefined
        ? []
        : [{ name: "getKey", value: { kind: "code", code: getKey } } satisfies Prop]),
    ];
    const attributes = motion.map(attribute);
    return [
      group("<PresenceGroup", indent(line, joinDocs(attributes, line)), softline, ">"),
      indent(
        hardline,
        snippet(`children({ ${scope === "" ? "" : `${scope}, `}props })`, inside([body], true)),
      ),
      hardline,
      "</PresenceGroup>",
    ];
  }

  function child(view: View, handed: boolean): Doc {
    switch (view.kind) {
      case "element":
        return element(view, handed);
      case "text":
        return isPlainText(view.text) ? view.text : ["{", quote(view.text), "}"];
      case "code":
        return `{${view.code}}`;
      case "if":
        return condition(view, handed);
      case "each": {
        const key = keyIn(view.body);
        const head = `{#each ${view.list} as ${view.item}${view.index === undefined ? "" : `, ${view.index}`}${key === undefined ? "" : ` (${key})`}}`;
        return block(head, inside([view.body], false), "{/each}");
      }
      case "presence":
        return presence(view);
      case "fragment":
        return joinDocs(children(view.children, handed), hardline);
    }
  }
  const children = (views: readonly View[], handed: boolean): Doc[] =>
    views
      .filter((view) => view.kind !== "fragment" || view.children.length > 0)
      .map((view) => child(view, handed));

  const body = inside([built.view], false);
  const parts = moduleParts(built, options, "svelte");
  const script: Doc[] = [
    ...parts.imports,
    ...(parts.imports.length === 0 || !parts.hasProps ? [] : [""]),
    ...(parts.hasProps
      ? [parts.interface(""), "", ["let ", parts.parameters, `: ${options.name}Props = $props()`]]
      : []),
    ...(parts.fixedLocale === undefined ? [] : [parts.fixedLocale]),
  ];
  return [
    `<!-- ${parts.note} -->`,
    hardline,
    '<script lang="ts">',
    hardline,
    joinDocs(script, hardline),
    hardline,
    "</script>",
    hardline,
    hardline,
    joinDocs(body, hardline),
    hardline,
  ];
}

/** The key a list's body carries. */
function keyIn(view: View): string | undefined {
  if (view.kind === "if") return view.yes[0] === undefined ? undefined : keyIn(view.yes[0]);
  if (view.kind === "fragment") return view.key;
  if (view.kind !== "element") return undefined;
  const key = view.props.find((prop) => prop.name === "key")?.value;
  return key?.kind === "code" ? String(key.code) : undefined;
}

const trimmed = (doc: Doc): Doc =>
  typeof doc === "string"
    ? doc.trimStart()
    : Array.isArray(doc)
      ? [trimmed(doc[0] as Doc), ...doc.slice(1)]
      : doc;
