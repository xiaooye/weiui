/*
 * The markup helper: a family's canonical light-DOM HTML, printed from its anatomy (what the
 * consumer writes, which `scripts/generate.ts` reads off each family's render plan into
 * `scripts/anatomy.generated.ts`) and an example's data — labels, items, values, flags. The
 * behavior fixtures (`src/__tests__/fixtures.ts`), the README's example of each family and
 * `pnpm --filter @weiui/elements example <Family>` all print through it, so none of them writes a
 * tag, a `data-part` or a nesting rule of its own: when Core's blueprint changes, they follow.
 *
 * What the data says, and nothing else, is the example's: the text, the props (a root prop is
 * its attribute; a part prop its `data-*`; a complex value a property, set by script), and the
 * consumer's own attributes (`aria-label`, `name`, `id`), which go where the plan forwards them —
 * the native control the family upgrades, else the element itself.
 */

/** A plan element the consumer writes inside a part: a native control, a label, a slot's holder. */
export interface Inner {
  readonly tag: string;
  /** Its `data-part`, where nothing finds it by its tag. */
  readonly part?: string;
  /** Attributes it needs to be what it is without JavaScript (`type="checkbox"`). */
  readonly attrs?: Readonly<Record<string, string>>;
  /** The consumer's other attributes go here. */
  readonly forward?: true;
  /** Written only when the example gives it attributes: the plan renders it on a condition. */
  readonly optional?: true;
  /**
   * Written only while a root prop that is on by default is on, or is off (`["inline", false]`:
   * a block of code's `<pre>`), or while a part's has one value (`["narrow", "sheet"]`: the box a
   * menu's sheet is): the plan renders one element or another by it.
   */
  readonly given?: readonly [prop: string, on: boolean | string];
  /**
   * Written only while a part's prop has a value, or while it has none (`["href", false]`: an item
   * that leads nowhere is a button).
   */
  readonly having?: readonly [prop: string, has: boolean];
  readonly children?: readonly InnerNode[];
}

/**
 * A slot's place among a part's inner elements; `attrs`, what the content of a named slot the
 * consumer marks with `slot` carries (`aria-hidden` on an icon).
 */
export type InnerNode =
  Inner | { readonly slot: string; readonly attrs?: Readonly<Record<string, string>> };

export interface PartAnatomy {
  /** The plan's name of the part (`AccordionTrigger`). */
  readonly name: string;
  /**
   * The tag the part is written on; `{prop}` in it is the prop's value (`h{headingLevel}`). Empty
   * where the part is the consumer's own element, any tag (a tooltip's trigger): the example gives
   * it as the part's one child, `part("trigger", {}, tag("button", {}, "Save"))`.
   */
  readonly tag: string;
  /** The element the plan renders around it, which the consumer writes too (a heading). */
  readonly holder?: string;
  /** The part it sits in, by its `data-part`: from the specification, or the part it reads. */
  readonly parent?: string;
  /** The parts that may come between it and its parent, one at a time (a menu's group). */
  readonly via?: readonly string[];
  /** Its props, each to its attribute; those read from the text it holds; the defaults a tag uses. */
  readonly props: Readonly<Record<string, string>>;
  readonly text?: readonly string[];
  readonly defaults?: Readonly<Record<string, string | number | boolean>>;
  readonly attrs?: Readonly<Record<string, string>>;
  readonly inner?: readonly InnerNode[];
  /** A part written as HTML: its classes, and the attributes each flag prop writes while set. */
  readonly classes?: readonly string[];
  readonly when?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export interface Anatomy {
  /** Its component (`Accordion`) and tag (`wui-accordion`). */
  readonly name: string;
  readonly tag: string;
  /** The subpath its `define…()` is imported from. */
  readonly file: string;
  /** Root props and models, each to its attribute; complex ones are properties only. */
  readonly attributes: Readonly<Record<string, string>>;
  readonly properties: readonly string[];
  /** The root's own element where the element cannot stand in for it (a `<button>`, a `<form>`). */
  readonly own?: Inner;
  /**
   * Where the own element's tag is a prop's value (`h{level}`, a heading's): each such prop's
   * default. The example's value picks the tag, and the tag says it: no attribute is written.
   */
  readonly tagged?: Readonly<Record<string, string | number>>;
  readonly inner?: readonly InnerNode[];
  readonly parts: Readonly<Record<string, PartAnatomy>>;
  /** A component written as HTML, with no element: its top part (its parts are the others). */
  readonly visual?: PartAnatomy;
}

/* ── An example, as data ─────────────────────────────────────────────────────────────────────── */

type Value = string | number | boolean | null | undefined | readonly unknown[] | object;
/**
 * Props and attributes of a node, by name: a prop by its name in Core (`activationMode`), an
 * attribute of the consumer's as it is written (`aria-label`). `$host` holds attributes for the
 * element itself where the plan forwards the others to a control; `$slots` the content of named
 * slots.
 */
export type Props = Readonly<Record<string, Value>> & {
  readonly $host?: Readonly<Record<string, Value>>;
  readonly $slots?: Readonly<Record<string, Child>>;
};
export type Child = string | Node | null | undefined | false | readonly Child[];

export type Node =
  | { readonly $: "family"; readonly name: string; readonly props: Props; readonly children: Child }
  | { readonly $: "part"; readonly name: string; readonly props: Props; readonly children: Child }
  | {
      readonly $: "tag";
      readonly name: string;
      readonly props: Readonly<Record<string, Value>>;
      readonly children: Child;
    }
  | { readonly $: "raw"; readonly html: string };

/** A family's element (`family("Tabs", { value: "profile" }, …)`). */
export const family = (name: string, props: Props = {}, ...children: Child[]): Node => ({
  $: "family",
  name,
  props,
  children,
});
/** A part of the family around it, by its `data-part` (`part("trigger", { value: "a" }, "A")`). */
export const part = (name: string, props: Props = {}, ...children: Child[]): Node => ({
  $: "part",
  name,
  props,
  children,
});
/** Plain HTML of the page's own (`tag("button", {}, "After")`). */
export const tag = (
  name: string,
  props: Readonly<Record<string, Value>> = {},
  ...children: Child[]
): Node => ({ $: "tag", name, props, children });

/* ── Printing ────────────────────────────────────────────────────────────────────────────────── */

/** Attributes the browser reads on these elements: a root prop of that name is written there. */
export const NATIVE: Readonly<Record<string, readonly string[]>> = {
  input: [
    "accept",
    "checked",
    "disabled",
    "form",
    "max",
    "maxLength",
    "min",
    "minLength",
    "multiple",
    "name",
    "pattern",
    "placeholder",
    "readOnly",
    "required",
    "step",
    "type",
    "value",
  ],
  textarea: [
    "disabled",
    "form",
    "maxLength",
    "minLength",
    "name",
    "placeholder",
    "readOnly",
    "required",
    "rows",
  ],
  select: ["disabled", "form", "multiple", "name", "required"],
  button: ["disabled", "form", "name", "type", "value"],
  // No `dialog`: its `open` is never the consumer's to write. The element that holds one opens it
  // itself (`showModal()`, from its own `open`), so a root's `open` stays on the element.
  a: ["download", "href", "hreflang", "rel", "target"],
};
const VOID = new Set(["input", "img", "br", "hr"]);

const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
const escapeText = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const quote = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Properties a printed example sets by script: on the element of each `id`. */
export type Assignments = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

export interface Printed {
  /** The HTML, with no whitespace between tags (as a server renderer emits it). */
  readonly html: string;
  readonly properties: Assignments;
}

/** A day as an HTML date string (`2025-03-14`): how an attribute writes it. */
const dayText = (day: Date) =>
  `${String(day.getFullYear()).padStart(4, "0")}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

class Printer {
  readonly properties: Record<string, Record<string, unknown>> = {};
  constructor(readonly anatomies: Readonly<Record<string, Anatomy>>) {}

  #attributes(attributes: Readonly<Record<string, Value>>): string {
    let out = "";
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null || value === false) continue;
      // A list of words or numbers is written as an attribute does it: its items, by spaces.
      const text = Array.isArray(value)
        ? value.join(" ")
        : value instanceof Date
          ? dayText(value)
          : String(value);
      out += value === true ? ` ${name}` : ` ${name}="${quote(text)}"`;
    }
    return out;
  }

  #open(name: string, attributes: Readonly<Record<string, Value>>, body: string): string {
    const attrs = this.#attributes(attributes);
    return VOID.has(name) ? `<${name}${attrs}>` : `<${name}${attrs}>${body}</${name}>`;
  }

  /** Children, printed; `within` is the family around them and the part they sit in. */
  children(child: Child, within: Within | undefined): string {
    if (child === null || child === undefined || child === false) return "";
    if (typeof child === "string") return escapeText(child);
    if (Array.isArray(child))
      return (child as readonly Child[]).map((each) => this.children(each, within)).join("");
    return this.node(child as Node, within);
  }

  node(node: Node, within: Within | undefined): string {
    switch (node.$) {
      case "raw":
        return node.html;
      case "tag":
        return this.#open(node.name, node.props, this.children(node.children, within));
      case "family":
        return this.#family(node, within);
      case "part":
        return this.#part(node, within);
    }
  }

  #family(node: Extract<Node, { $: "family" }>, around: Within | undefined): string {
    const anatomy = this.anatomies[node.name];
    if (anatomy === undefined) throw new Error(`no element family "${node.name}"`);
    if (anatomy.visual !== undefined)
      return this.#plain(anatomy.visual, node.props, node.children, {
        anatomy,
        part: undefined,
        outer: around,
      });
    const host: Record<string, Value> = { ...node.props.$host };
    const rest: Record<string, Value> = {};
    const set: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(node.props)) {
      if (name === "$host" || name === "$slots") continue;
      // A complex value (a date, an object, a function) is a property, whatever its attribute.
      const complex =
        typeof value === "function" ||
        (typeof value === "object" &&
          value !== null &&
          !Array.isArray(value) &&
          !(value instanceof Date)) ||
        (Array.isArray(value) && value.some((each) => typeof each === "object" && each !== null));
      if (anatomy.properties.includes(name) || (complex && name in anatomy.attributes))
        set[name] = value;
      // A complex value the family takes nowhere: a prop Core renamed or dropped (`items`, now
      // `options`). Said here, not printed as "[object Object]".
      else if (complex) throw new Error(`${node.name} has no prop "${name}" to set`);
      else rest[name] = value;
    }
    const within: Within = { anatomy, part: undefined, outer: around };
    let own = anatomy.own;
    if (own !== undefined && anatomy.tagged !== undefined) {
      const tagged = anatomy.tagged;
      own = {
        ...own,
        tag: own.tag.replace(/\{(\w+)\}/g, (_, prop: string) => {
          const value = rest[prop] ?? tagged[prop];
          delete rest[prop];
          return String(value);
        }),
      };
    }
    const body = this.#body(
      own ? [own] : (anatomy.inner ?? [{ slot: "default" }]),
      rest,
      anatomy.attributes,
      host,
      node.children,
      node.props,
      within,
      `<${anatomy.tag}>`,
      own,
    );
    if (Object.keys(set).length > 0) {
      const id = host.id;
      if (typeof id !== "string")
        throw new Error(`<${anatomy.tag}> is given properties: give it an id ($host)`);
      this.properties[id] = { ...this.properties[id], ...set };
    }
    return this.#open(anatomy.tag, host, body);
  }

  /** A part of a component written as HTML: its tag, classes and the attributes its props write. */
  #plain(spec: PartAnatomy, props: Props, children: Child, within: Within): string {
    const attributes: Record<string, Value> = {};
    const classes = [...(spec.classes ?? [])];
    for (const [name, value] of Object.entries(props)) {
      if (name === "$host" || name === "$slots") continue;
      if (spec.when?.[name] !== undefined) {
        if (value) Object.assign(attributes, spec.when[name]);
      } else if (spec.props[name] !== undefined) attributes[spec.props[name]] = value;
      else if (name === "class") classes.push(String(value));
      else if (/[A-Z]/.test(name)) throw new Error(`${spec.name} has no prop "${name}"`);
      else attributes[name] = value;
    }
    return this.#open(
      spec.tag,
      {
        ...(classes.length === 0 ? {} : { class: classes.join(" ") }),
        ...spec.attrs,
        ...attributes,
      },
      this.children(children, within),
    );
  }

  #part(node: Extract<Node, { $: "part" }>, around: Within | undefined): string {
    // The part is the nearest element's whose family has it (a sidebar's item in its submenu).
    let within = around;
    while (within !== undefined && within.anatomy.parts[node.name] === undefined)
      within = within.outer;
    within ??= around;
    if (within === undefined) throw new Error(`part "${node.name}" outside any element`);
    const { anatomy } = within;
    const spec = anatomy.parts[node.name];
    if (spec === undefined)
      throw new Error(
        `<${anatomy.tag}> has no part "${node.name}" (${Object.keys(anatomy.parts)})`,
      );
    if (anatomy.visual !== undefined) return this.#plain(spec, node.props, node.children, within);
    if (
      spec.parent !== undefined &&
      within.part !== spec.parent &&
      !(within.part !== undefined && spec.via?.includes(within.part))
    )
      throw new Error(
        `<${anatomy.tag}>: "${node.name}" sits in its "${spec.parent}", not in ${within.part ? `"${within.part}"` : "the element"}`,
      );
    const marked: Record<string, Value> = { ...node.props.$host };
    const rest: Record<string, Value> = {};
    const texts: Child[] = [];
    for (const [name, value] of Object.entries(node.props)) {
      if (name === "$host" || name === "$slots") continue;
      if (spec.text?.includes(name)) texts.push(String(value));
      else if (spec.props[name] !== undefined && !nativeInside(spec, name))
        marked[spec.props[name]] = value;
      else if (spec.props[name] !== undefined) rest[name] = value;
      else if (/[A-Z]/.test(name))
        throw new Error(`<${anatomy.tag}> "${node.name}" has no prop "${name}"`);
      else rest[name] = value;
    }
    if (spec.tag === "") {
      // The consumer's own element: its one child, marked as the part.
      const given: Child[] = [];
      const flat = (each: Child): void => {
        if (Array.isArray(each)) for (const inner of each as readonly Child[]) flat(inner);
        else if (each !== null && each !== undefined && each !== false) given.push(each);
      };
      flat(node.children);
      const [child] = given;
      if (
        given.length !== 1 ||
        typeof child !== "object" ||
        child === null ||
        !("$" in child) ||
        child.$ !== "tag"
      )
        throw new Error(
          `<${anatomy.tag}> "${node.name}" is the consumer's element: give it as one tag`,
        );
      return this.node(
        {
          ...child,
          props: { ...child.props, "data-part": node.name, ...spec.attrs, ...marked, ...rest },
        },
        { anatomy, part: node.name, outer: within.outer },
      );
    }
    const prop = (name: string) =>
      node.props[name] ?? anatomy.parts[node.name]?.defaults?.[name] ?? "";
    const name = spec.tag.replace(/\{(\w+)\}/g, (_, key: string) => String(prop(key)));
    const inside: Within = { anatomy, part: node.name, outer: within.outer };
    const body = this.#body(
      spec.inner ?? [{ slot: "default" }],
      rest,
      {},
      marked,
      [...texts, node.children],
      { ...spec.defaults, ...node.props },
      inside,
      `<${anatomy.tag}> "${node.name}"`,
    );
    let html = this.#open(name, { "data-part": node.name, ...spec.attrs, ...marked }, body);
    if (spec.holder !== undefined) {
      const holder = spec.holder.replace(/\{(\w+)\}/g, (_, key: string) => String(prop(key)));
      html = `<${holder}>${html}</${holder}>`;
    }
    return html;
  }

  /**
   * A part's body: its inner elements in the plan's order, its slots filled with the example's
   * content. `rest` are the consumer's attributes and root props: each prop of `attributes` goes
   * to the element (`host`), unless a printed native control reads it; the rest to the element
   * the plan forwards to. `props` are the example's, `own` the element's own element (a button's
   * `<button>`), if any.
   */
  #body(
    nodes: readonly InnerNode[],
    rest: Readonly<Record<string, Value>>,
    attributes: Readonly<Record<string, string>>,
    host: Record<string, Value>,
    children: Child,
    props: Props,
    within: Within,
    where: string,
    own?: Inner,
  ): string {
    const slots = props.$slots;
    const content = (slot: string) =>
      this.children(slot === "default" ? children : slots?.[slot], within);
    const filled = (slot: string) => content(slot) !== "";
    const holds = (each: InnerNode): boolean =>
      "slot" in each ? filled(each.slot) : (each.children ?? []).some(holds);
    // An element the plan renders by a prop: written while the example has it so.
    const chosen = (each: Inner) =>
      (each.given === undefined || (props[each.given[0]] ?? true) === each.given[1]) &&
      (each.having === undefined || (props[each.having[0]] !== undefined) === each.having[1]);
    const choosing = new Set<string>();
    // The forward element the consumer's attributes go to: the first one printed.
    const forwards: Inner[] = [];
    const find = (list: readonly InnerNode[]) => {
      for (const each of list)
        if (!("slot" in each)) {
          if (each.given !== undefined) choosing.add(each.given[0]);
          if (!chosen(each)) continue;
          if (each.forward && (!each.optional || Object.keys(rest).length > 0)) forwards.push(each);
          find(each.children ?? []);
        }
    };
    find(nodes);
    const target = forwards[0];
    const placed = new Map<Inner, Record<string, Value>>();
    for (const [name, value] of Object.entries(rest)) {
      const attribute = attributes[name];
      const native = target !== undefined && (NATIVE[target.tag] ?? []).includes(name);
      // A prop on by default is turned off in words: an absent attribute would leave it on.
      if (attribute !== undefined && !native)
        host[attribute] = value === false && choosing.has(name) ? "false" : value;
      else if (target !== undefined)
        placed.set(target, {
          ...placed.get(target),
          [attribute === undefined ? name : name.toLowerCase()]: value,
        });
      else if (attribute === undefined && /[A-Z]/.test(name))
        throw new Error(`${where} has no prop "${name}"`);
      else host[name] = value;
    }
    const used = new Set<string>();
    // A named slot's content, marked with `slot` where no element of the plan holds it but the
    // element itself, its own element or the element it forwards to.
    const marked = (slot: string, attrs?: Readonly<Record<string, string>>) => {
      const inner = content(slot);
      return slot === "default" || inner === ""
        ? inner
        : this.#open("span", { slot: kebab(slot), ...attrs }, inner);
    };
    const print = (list: readonly InnerNode[], held = false): string =>
      list
        .map((each) => {
          if ("slot" in each) {
            if (used.has(each.slot)) return "";
            used.add(each.slot);
            return held ? content(each.slot) : marked(each.slot, each.attrs);
          }
          const given = placed.get(each);
          const wanted =
            chosen(each) &&
            (each === target || (!each.optional && (each.forward === true || holds(each))));
          if (!wanted) return "";
          // A textarea's value is its text, as the page shows it before any script.
          const text =
            each.tag === "textarea" && each === target && typeof rest.value === "string"
              ? escapeText(rest.value)
              : "";
          // In a plan element the consumer writes, a slot's content goes in unmarked (an alert's
          // icon in its `icon` part). In the element's own element (a button's `<button>`) and in
          // the one it forwards to (a clickable chip's `<button>`), where several slots meet, the
          // element reads a named slot off the children by their `slot` (render.ts, `marking`):
          // marked there, as in the element itself.
          return this.#open(
            each.tag,
            { ...each.attrs, ...(each.part ? { "data-part": each.part } : {}), ...given },
            text + print(each.children ?? [], each !== own && each !== target),
          );
        })
        .join("");
    let html = print(nodes);
    // Content for a slot the plan keeps nowhere the consumer writes: at the end, marked.
    if (!used.has("default")) html += content("default");
    for (const slot of Object.keys(slots ?? {})) if (!used.has(slot)) html += marked(slot);
    return html;
  }
}

/** Whether a part's prop is read off the native control it forwards to (a radio's `value`). */
function nativeInside(spec: PartAnatomy, name: string): boolean {
  const forward = (list: readonly InnerNode[]): Inner | undefined => {
    for (const each of list)
      if (!("slot" in each)) {
        if (each.forward && !each.optional) return each;
        const found = forward(each.children ?? []);
        if (found) return found;
      }
    return undefined;
  };
  const control = forward(spec.inner ?? []);
  return control !== undefined && (NATIVE[control.tag] ?? []).includes(name);
}

interface Within {
  readonly anatomy: Anatomy;
  /** The part of it the node sits in, by its `data-part`. */
  readonly part: string | undefined;
  /** The element around it, whose parts may sit inside it too. */
  readonly outer: Within | undefined;
}

/** Prints an example over the anatomies given: its HTML and the properties to set by script. */
export function printMarkup(
  anatomies: Readonly<Record<string, Anatomy>>,
  ...example: Child[]
): Printed {
  const printer = new Printer(anatomies);
  return { html: printer.children(example, undefined), properties: printer.properties };
}

/** An example as a page writes it: the HTML, indented, and the script that sets its properties. */
/** A value as the page's script writes it: a date, a map, a function as the source they are. */
function source(value: unknown): string {
  if (value instanceof Date) return `new Date(${JSON.stringify(dayText(value))})`;
  if (value instanceof Map) return `new Map(${source([...value])})`;
  if (typeof value === "function") return String(value);
  if (Array.isArray(value)) return `[${value.map(source).join(", ")}]`;
  if (typeof value === "object" && value !== null)
    return `{ ${Object.entries(value)
      .filter(([, each]) => each !== undefined)
      .map(
        ([key, each]) =>
          `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${source(each)}`,
      )
      .join(", ")} }`;
  return JSON.stringify(value) ?? "undefined";
}

export function pageOf(printed: Printed): string {
  let depth = 0;
  const lines: string[] = [];
  for (const token of printed.html.match(/<[^<>]+>|[^<]+/g) ?? []) {
    const closing = token.startsWith("</");
    const opening =
      token.startsWith("<") && !closing && !VOID.has(token.slice(1).split(/[\s>]/)[0] ?? "");
    if (closing) depth -= 1;
    const last = lines[lines.length - 1];
    // Text, and the tag closing right after it, stay on their opening tag's line.
    if (
      !token.startsWith("<") ||
      (closing && last !== undefined && !last.trimEnd().endsWith(">"))
    ) {
      lines[lines.length - 1] = `${last ?? ""}${token}`;
    } else if (
      closing &&
      last !== undefined &&
      /^\s*<[^/][^>]*>$/.test(last) &&
      !last.includes("</")
    ) {
      lines[lines.length - 1] = `${last}${token}`;
    } else lines.push(`${"  ".repeat(Math.max(depth, 0))}${token}`);
    if (opening) depth += 1;
  }
  const script = Object.entries(printed.properties).flatMap(([id, values]) =>
    Object.entries(values)
      .filter(([, value]) => value !== undefined)
      .map(
        ([name, value]) =>
          `  document.getElementById(${JSON.stringify(id)}).${name} = ${source(value)};`,
      ),
  );
  if (script.length > 0) lines.push('<script type="module">', ...script, "</script>");
  return lines.join("\n");
}
