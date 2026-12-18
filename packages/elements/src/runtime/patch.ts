/*
 * Writing onto a consumer's node in place: Core's attributes, listeners, classes and style,
 * diffed against what was written before, with what the consumer wrote kept apart. An element
 * never creates, replaces or moves a consumer's node; what it writes it can take off again, and
 * what the consumer wrote under it stays readable (`consumerAttribute`): Core may overwrite an
 * attribute a prop is read from, and the prop still reads the consumer's. A node is written by
 * one element: the one whose part it is.
 */

/** Props as an element writes them: attribute and style values, and listeners. */
export interface Props {
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly style?: Readonly<Record<string, unknown>>;
  readonly listeners?: Readonly<Record<string, (event: Event) => void>>;
}

/** What was written on one node, so the next write can diff and the last can undo. */
interface Written {
  /** Attribute → the text last written (`null`: removed). */
  readonly a: Map<string, string | null>;
  /** Attribute → the consumer's text before the first write (`null`: absent). */
  readonly o: Map<string, string | null>;
  /** Classes added that the node did not have. */
  readonly c: Set<string>;
  readonly s: Set<string>;
  readonly h: Map<string, (event: Event) => void>;
  readonly b: Map<string, EventListener>;
}

/** While a listener an element bound runs (`depth`), the updates asked for wait (`queue`). */
export const held = { depth: 0, queue: new Set<() => void>() };

/** The marker of a node an element made itself (an icon, a count, a message). */
export const GENERATED = "data-wui-generated";

const records = new WeakMap<Element, Written>();

/** Whether the attribute's value now is the one last written: a write, not the consumer's change. */
export function isOwnWrite(node: Element, name: string): boolean {
  const written = records.get(node);
  return written?.a.has(name) === true && written.a.get(name) === node.getAttribute(name);
}

/** A change to `name` that was not a write: the consumer's, which is now its value. */
export function noteConsumerChange(node: Element, name: string): void {
  const written = records.get(node);
  if (written?.a.has(name) && written.a.get(name) !== node.getAttribute(name))
    written.o.set(name, node.getAttribute(name));
}

/** The attribute as the consumer wrote it, whatever an element wrote over it since. */
export function consumerAttribute(node: Element, name: string): string | null {
  const written = records.get(node);
  return written?.o.has(name) ? (written.o.get(name) ?? null) : node.getAttribute(name);
}

/** The text an attribute value is written as: `null` removes it. */
function textOf(name: string, value: unknown): string | null {
  // An ARIA state is a word, not a boolean attribute: "false" says something absence does not.
  if (name.startsWith("aria-") && typeof value === "boolean") return String(value);
  if (value === false || value === null || value === undefined) return null;
  return value === true ? "" : String(value);
}

/**
 * Writes `props` and `classes` onto `node`, diffing against what was written before. `after` runs
 * after each listener it binds (the element brings itself up to date).
 */
export function patch(
  node: Element,
  props: Props,
  classes: readonly string[],
  after: () => void,
): void {
  let written = records.get(node);
  if (written === undefined) {
    written = {
      a: new Map(),
      o: new Map(),
      c: new Set(),
      s: new Set(),
      h: new Map(),
      b: new Map(),
    };
    records.set(node, written);
  }
  const attributes = props.attributes ?? {};
  for (const [name, value] of Object.entries(attributes)) {
    // A field's value and a checkbox's checked state are live properties: their attributes are
    // the defaults a form resets to, and stay the consumer's.
    if (name === "value" && /^(input|textarea|select)$/.test(node.localName)) {
      const text = value === undefined || value === null || value === false ? "" : String(value);
      if ((node as HTMLInputElement).value !== text) (node as HTMLInputElement).value = text;
      continue;
    }
    // A checkbox's mixed state has no attribute at all: it is the property only.
    if ((name === "checked" || name === "indeterminate") && node.localName === "input") {
      const on = value === true || value === "" || value === "true";
      if ((node as HTMLInputElement)[name] !== on) (node as HTMLInputElement)[name] = on;
      continue;
    }
    // Core saying nothing of an attribute (`undefined`) leaves the consumer's: an input's
    // `required` stays when its field writes none.
    if (value === undefined) {
      if (written.a.has(name)) restore(node, written, name);
      continue;
    }
    const text = textOf(name, value);
    if (!written.o.has(name)) written.o.set(name, node.getAttribute(name));
    written.a.set(name, text);
    if (text === null) node.removeAttribute(name);
    else if (node.getAttribute(name) !== text) node.setAttribute(name, text);
  }
  for (const name of [...written.a.keys()]) if (!(name in attributes)) restore(node, written, name);

  const wanted = new Set(classes.filter((each) => each !== ""));
  for (const name of wanted)
    if (!node.classList.contains(name)) {
      node.classList.add(name);
      written.c.add(name);
    }
  for (const name of [...written.c])
    if (!wanted.has(name)) {
      written.c.delete(name);
      node.classList.remove(name);
    }

  const css = (node as HTMLElement).style;
  const style = props.style ?? {};
  for (const property of new Set([...written.s, ...Object.keys(style)])) {
    const value = style[property];
    if (value === undefined || value === null) {
      if (written.s.delete(property)) css.removeProperty(property);
    } else {
      if (css.getPropertyValue(property) !== String(value))
        css.setProperty(property, String(value));
      written.s.add(property);
    }
  }

  const listeners = props.listeners ?? {};
  for (const [type, handler] of Object.entries(listeners)) {
    written.h.set(type, handler);
    if (written.b.has(type)) continue;
    const bound: EventListener = (event) => {
      // What the listener changes renders once it is done, as in the other runtimes: a node it
      // takes away (a clear button that clears) is still on the page while it runs.
      held.depth += 1;
      try {
        written.h.get(type)?.(event);
      } finally {
        held.depth -= 1;
      }
      if (held.depth === 0) {
        const waiting = [...held.queue];
        held.queue.clear();
        for (const update of waiting) update();
      }
      after();
    };
    node.addEventListener(type, bound);
    written.b.set(type, bound);
  }
  for (const [type, bound] of [...written.b])
    if (!(type in listeners)) {
      node.removeEventListener(type, bound);
      written.b.delete(type);
    }
}

function restore(node: Element, written: Written, name: string) {
  const original = written.o.get(name) ?? null;
  written.a.delete(name);
  written.o.delete(name);
  if (original === null) node.removeAttribute(name);
  else if (node.getAttribute(name) !== original) node.setAttribute(name, original);
}

/** Takes the listeners written on `node` off; with `restore`, its attributes, classes and style. */
export function unpatch(node: Element, again: boolean): void {
  const written = records.get(node);
  if (written === undefined) return;
  for (const [type, bound] of written.b) node.removeEventListener(type, bound);
  written.b.clear();
  if (!again) return;
  for (const name of [...written.a.keys()]) restore(node, written, name);
  for (const name of written.c) node.classList.remove(name);
  for (const property of written.s) (node as HTMLElement).style.removeProperty(property);
  records.delete(node);
}
