/*
 * The whole runtime of a visual element: a component with no behavior (a card, a badge, a stack),
 * whose element only writes what its blueprint says on the consumer's own nodes — its classes,
 * its `data-*` and its other attributes, from the element's scalar attributes. It shares nothing
 * with the core the interactive elements ship (`element.ts`): a page that uses only visual
 * elements downloads this file and each one's few lines.
 *
 * The element is the component's root, or holds the root the consumer writes in it where only a
 * real one will do (a heading's `<h2>`); its parts are the consumer's nodes marked `data-part`. It
 * makes no node, moves none, and keeps every class, attribute and style the consumer wrote.
 */
import { report } from "@weiui/core/internal/notice";

declare const process: { env: { NODE_ENV?: string } };

/** `HTMLElement` in a page; under Node a bare class, so that importing defines and touches nothing. */
const Base: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/**
 * A prop: its kind (1 boolean, 2 string, 4 number, 6 a number where it reads as one, else the
 * string, 12 a number or, of several words, the list of them, 16 an object, as JSON) and its value while its attribute is
 * absent: `null` for a flag whose `false` is not the same as leaving it out.
 */
export type VisualProp = readonly [kind: 1 | 2 | 4 | 6 | 12 | 16, absent?: unknown];

/** Writes one part: `node` is the consumer's, `host` the element, whose props are its properties. */
export type VisualRender = (node: HTMLElement, host: never) => void;

/** A visual component's plan, compiled. */
export interface VisualFamily {
  /** Its `data-wui-component`. */
  readonly t: string;
  /** Every `data-part` it finds among the consumer's nodes (the interactive elements read it too). */
  readonly k: readonly string[];
  /** Its props, by property: each a property of the element and an attribute in kebab case. */
  readonly p: Readonly<Record<string, VisualProp>>;
  /**
   * Where the root is an element the consumer writes inside (a heading's `<h2>`): the tags it may
   * have, as a pattern, and the prop the tag gives while its attribute is absent.
   */
  readonly o?: readonly [tags: string, prop: string];
  /** Writes the root. */
  readonly r: VisualRender;
  /** Writes each part, by its `data-part`; the attributes of the parts that their props are. */
  readonly parts?: Readonly<Record<string, VisualRender>>;
  readonly a?: readonly string[];
  /** Writes each of its children marked with one of its named `slot`s. */
  readonly s?: Readonly<Record<string, VisualRender>>;
}

/** Scoped overrides supplied by connectDefaults, without importing the scope observer. */
export const variants = new WeakMap<Element, Readonly<Record<string, unknown>>>();
/** What an element wrote on a node, so that only that is taken off: classes, attributes, styles. */
const wrote = new WeakMap<Element, [string[], Set<string>, Set<string>]>();

const absent = (value: unknown) => value === null || value === undefined || value === false;

/**
 * Writes the plan's classes, attributes and styles on `node`, beside the consumer's: what it wrote
 * before and writes no more is taken off, and nothing else is. A value that is absent (`null`,
 * `undefined`, `false`) is not written. `under` are the attributes the consumer's own win over (a
 * `role`).
 */
export function put(
  node: HTMLElement,
  classes: readonly unknown[],
  attributes: Readonly<Record<string, unknown>> = {},
  under: Readonly<Record<string, unknown>> = {},
  style: Readonly<Record<string, unknown>> = {},
): void {
  const [had, set, styled] = wrote.get(node) ?? [[], new Set<string>(), new Set<string>()];
  const now = classes.filter((each): each is string => typeof each === "string" && each !== "");
  for (const each of had) if (!now.includes(each)) node.classList.remove(each);
  for (const each of now) node.classList.add(each);
  for (const [name, value] of Object.entries({ ...under, ...attributes })) {
    // The consumer's own attribute stands where the plan writes under it.
    if (!(name in attributes) && node.hasAttribute(name) && !set.has(name)) continue;
    if (absent(value)) {
      if (set.delete(name)) node.removeAttribute(name);
    } else {
      set.add(name);
      if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
    }
  }
  for (const [name, value] of Object.entries(style))
    if (absent(value)) {
      if (styled.delete(name)) node.style.removeProperty(name);
    } else {
      styled.add(name);
      if (node.style.getPropertyValue(name) !== String(value))
        node.style.setProperty(name, String(value));
    }
  wrote.set(node, [now, set, styled]);
}

const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();

/** Whether something in `host` is marked with its slot `name`. */
export const slotted = (host: Element, name: string): boolean =>
  Array.from(host.children).some((child) => child.slot === name);

/** The element that owns a node marked as `part`: the nearest `wui-*` around it that finds that part. */
function ownerOf(node: Element, part: string): Element | null {
  let nearest: Element | null = null;
  for (let up = node.parentElement; up; up = up.parentElement)
    if (up.localName.startsWith("wui-")) {
      nearest ??= up;
      const known = (customElements.get(up.localName) as { family?: VisualFamily } | undefined)
        ?.family?.k;
      if (!known || known.includes(part)) return up;
    }
  return nearest;
}

/** The root the consumer wrote in `host` (`o`), with what its tag says. */
const rootIn = (host: Element, tags: string) => {
  for (const child of Array.from(host.children)) {
    const found = new RegExp(`^${tags}$`).exec(child.localName);
    if (found) return [child as HTMLElement, found[1]] as const;
  }
  return [];
};

/** The base of every visual element: it writes its root and its parts, again as either changes. */
export class WuiVisualElement extends Base {
  static readonly family: VisualFamily;
  #seen: MutationObserver | undefined;

  connectedCallback(): void {
    this.#write();
    const { parts, o, s, a = [] } = (this.constructor as typeof WuiVisualElement).family;
    if (!parts && !o && !s) return;
    // What it holds comes after it as a parser reads the page, and later as a page adds it.
    this.#seen = new MutationObserver(() => this.#write());
    this.#seen.observe(this, {
      childList: true,
      subtree: true,
      attributeFilter: ["data-part", "slot", ...a],
    });
  }

  disconnectedCallback(): void {
    this.#seen?.disconnect();
    this.#seen = undefined;
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.#write();
  }

  #write(): void {
    const { r, parts, o, s } = (this.constructor as typeof WuiVisualElement).family;
    const root = o ? rootIn(this, o[0])[0] : this;
    if (root) r(root, this as never);
    else if (o) {
      try {
        if (process.env.NODE_ENV !== "production")
          queueMicrotask(() => {
            if (!this.isConnected || rootIn(this, o[0])[0]) return;
            const value = String((this as unknown as Record<string, unknown>)[o[1]] ?? "");
            const name = o[0].replace(/\(([^)]+)\)/, (_, alternatives: string) => {
              const tags = alternatives.split("|");
              return tags.includes(value) ? value : (tags[0] ?? value);
            });
            report(
              "WUI112",
              `<${this.localName}> requires a native root. How to fix it: wrap its content in <${name}>.`,
            );
          });
      } catch (error) {
        if (!(error instanceof ReferenceError)) throw error;
      }
    }
    if (s)
      for (const child of Array.from(this.children))
        s[child.slot]?.(child as HTMLElement, this as never);
    if (!parts) return;
    for (const node of Array.from(this.querySelectorAll<HTMLElement>("[data-part]"))) {
      const part = node.getAttribute("data-part") as string;
      if (parts[part] && ownerOf(node, part) === this) parts[part](node, this as never);
    }
  }
}

/**
 * Registers `tag` as `element`, unless the page has no custom elements or already has `tag`: its
 * props first, each a property read from its attribute and written to it, and observed.
 */
export function defineVisual(tag: string, element: typeof WuiVisualElement): void {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  const { p, o } = element.family;
  Object.defineProperty(element, "observedAttributes", { value: Object.keys(p).map(kebab) });
  for (const [name, [kind, none]] of Object.entries(p)) {
    const attribute = kebab(name);
    Object.defineProperty(element.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        const raw =
          this.getAttribute(attribute) ?? (o?.[1] === name ? rootIn(this, o[0])[1] : undefined);
        if (raw == null) return variants.get(this)?.[name] ?? none ?? undefined;
        if (kind === 1) return raw !== "false";
        if (kind === 16)
          try {
            return JSON.parse(raw);
          } catch {
            return none;
          }
        if (kind === 12) {
          const all = raw.split(/\s+/).filter(Boolean).map(Number);
          return all.length > 1 ? all : (all[0] ?? none);
        }
        if (kind === 2 || raw.trim() === "" || Number.isNaN(Number(raw)))
          return kind === 4 ? none : raw;
        return Number(raw);
      },
      set(this: HTMLElement, value: unknown) {
        if (value == null || (value === false && !(kind === 1 && (none || none === null))))
          this.removeAttribute(attribute);
        else
          this.setAttribute(
            attribute,
            value === true ? "" : kind === 16 ? JSON.stringify(value) : [value].flat().join(" "),
          );
      },
    });
  }
  customElements.define(tag, element);
}
