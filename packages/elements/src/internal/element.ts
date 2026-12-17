/*
 * What every WeiUI element shares: finding the parts a consumer wrote, patching Core's props onto
 * them in place, and taking all of it down again on disconnect.
 *
 * An element never creates, replaces or moves a consumer's node. It marks the nodes it finds
 * (`data-part` on descendants that belong to it and not to a nested element), and on every update
 * writes Core's attributes, listeners and style onto them, diffing against what it wrote last:
 * attributes Core does not own are left as the consumer wrote them.
 */
import { controlOf, type LayerOptions, openLayer, pressedOutside } from "@weiui/core";
import type { WeiAttributeValue, WeiDOMProps, WeiEventHandler } from "@weiui/core/dom";
import { ElementBase } from "./define.js";

export { define, ElementBase } from "./define.js";

/** Every element that owns parts: a `data-part` belongs to the nearest of these around it. */
const PART_OWNERS = new Set([
  "wui-accordion",
  "wui-accordion-item",
  "wui-checkbox",
  "wui-combobox",
  "wui-dialog",
  "wui-menu",
  "wui-popover",
  "wui-select",
  "wui-switch",
  "wui-tabs",
  "wui-tooltip",
]);

/** The element that owns `node`'s `data-part`: the nearest part owner around it. */
export function ownerOf(node: Element): Element | null {
  for (let parent = node.parentElement; parent !== null; parent = parent.parentElement)
    if (PART_OWNERS.has(parent.localName)) return parent;
  return null;
}

/** What one element wrote on one node, so the next update can diff and the last can undo. */
interface Patched {
  readonly attributes: Set<string>;
  readonly style: Set<string>;
  readonly handlers: Map<string, WeiEventHandler>;
  readonly bound: Map<string, EventListener>;
}

const isField = (node: Element): node is HTMLInputElement =>
  node.localName === "input" || node.localName === "textarea" || node.localName === "select";

function writeAttribute(node: Element, name: string, value: WeiAttributeValue): void {
  // A field's value and a checkbox's checked state are live properties: their attributes are the
  // defaults a form resets to, and stay the consumer's.
  if (name === "value" && isField(node)) {
    const text = value === undefined || value === null || value === false ? "" : String(value);
    if (node.value !== text) node.value = text;
    return;
  }
  if (name === "checked" && node.localName === "input") {
    const checked = value === true || value === "" || value === "true";
    if ((node as HTMLInputElement).checked !== checked)
      (node as HTMLInputElement).checked = checked;
    return;
  }
  let text: string | null;
  // An ARIA state is a word, not a boolean attribute: "false" says something absence does not.
  if (name.startsWith("aria-") && typeof value === "boolean") text = String(value);
  else if (value === false || value === null || value === undefined) text = null;
  else if (value === true) text = "";
  else text = String(value);
  if (text === null) {
    if (node.hasAttribute(name)) node.removeAttribute(name);
  } else if (node.getAttribute(name) !== text) node.setAttribute(name, text);
}

/** Props from several sources onto one node: attributes and style later-wins, listeners all run. */
export function merge(...items: readonly (WeiDOMProps | undefined)[]): WeiDOMProps {
  const attributes: Record<string, WeiAttributeValue> = {};
  const style: Record<string, string | number | undefined> = {};
  const listeners: Record<string, WeiEventHandler> = {};
  for (const item of items) {
    if (item === undefined) continue;
    Object.assign(attributes, item.attributes);
    Object.assign(style, item.style);
    for (const [type, handler] of Object.entries(item.listeners ?? {})) {
      const before = listeners[type];
      listeners[type] = before
        ? (event) => {
            before(event);
            handler(event);
          }
        : handler;
    }
  }
  return { attributes, style, listeners };
}

let sequence = 0;

/** Every focusable element in `container`, in order, that a Tab could reach. */
export function focusables(container: Element): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.closest("[hidden],[inert]") === null);
}

/** Keeps Tab and Shift+Tab inside `container`, wrapping at either end. */
export function trapTab(event: KeyboardEvent, container: Element): void {
  if (event.key !== "Tab" || event.defaultPrevented) return;
  // A Tab inside a modal nested in this one is that modal's to keep.
  const owner =
    event.target instanceof Element ? event.target.closest('[aria-modal="true"]') : null;
  if (owner !== null && owner !== container) return;
  const targets = focusables(container);
  const active = container.ownerDocument.activeElement;
  const first = targets[0];
  const last = targets[targets.length - 1];
  if (first === undefined || last === undefined) {
    event.preventDefault();
    (container as HTMLElement).focus();
    return;
  }
  const index = targets.indexOf(active as HTMLElement);
  if (index < 0 || (event.shiftKey ? index === 0 : index === targets.length - 1)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** The text a part shows, trimmed: an item's label. */
export const textOf = (node: Element): string =>
  (node.textContent ?? "").trim().replace(/\s+/g, " ");

/** Whether a consumer marked `node` disabled: `disabled`, or `aria-disabled="true"`. */
export const isMarkedDisabled = (node: Element): boolean =>
  node.hasAttribute("disabled") || node.getAttribute("aria-disabled") === "true";

/** Parts whose attributes, when a consumer changes them, change what the element is. */
const WATCHED = [
  "data-part",
  "data-value",
  "data-type",
  "disabled",
  "aria-disabled",
  "open",
  "value",
];

/**
 * The base of every interactive WeiUI element. A subclass finds its parts in `scan()` and patches
 * them in `render()`; `update()` runs both rounds' bookkeeping and is safe to call at any time.
 */
export abstract class WuiElement<
  Events extends HTMLElementEventMap = HTMLElementEventMap,
> extends ElementBase {
  /** The `data-wui-component` its parts carry, and the stem of their class names. */
  protected abstract readonly component: string;
  /** Class names that differ from `wui-<component>__<part>`, by part. */
  protected readonly partClasses: Readonly<Record<string, string>> = {};

  #id: string | undefined;
  #connected = false;
  #observer: MutationObserver | undefined;
  #cleanups: (() => void)[] = [];
  readonly #records = new Map<Element, Patched>();
  #seen: Set<Element> | undefined;
  #updating = false;
  #again = false;
  #layer: { content: HTMLElement; close(): void } | undefined;

  override addEventListener<Type extends keyof Events>(
    type: Type,
    listener: (this: this, event: Events[Type]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void {
    super.addEventListener(type, listener, options);
  }
  override removeEventListener<Type extends keyof Events>(
    type: Type,
    listener: (this: this, event: Events[Type]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options);
  }

  /** The ID Core derives part IDs from: the element's own `id`, or one made once. */
  protected get baseId(): string {
    if (this.#id === undefined) this.#id = this.id || `wui-${this.component}-${++sequence}`;
    return this.#id;
  }

  /** Whether the element is in a document and wired. */
  protected get connected(): boolean {
    return this.#connected;
  }

  connectedCallback(): void {
    this.#connected = true;
    this.connect();
    // Parts can come later: a parser still writing the children, a consumer adding an item.
    this.#observer = new MutationObserver(() => {
      if (!this.#connected) return;
      this.scan();
      this.update();
    });
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: WATCHED,
    });
    this.scan();
    this.update();
  }

  disconnectedCallback(): void {
    this.#connected = false;
    this.#observer?.disconnect();
    this.#observer = undefined;
    for (const cleanup of this.#cleanups.splice(0)) cleanup();
    for (const node of [...this.#records.keys()]) this.#unbind(node);
    this.followLayer(null, false);
    this.disconnect();
  }

  /**
   * Shows `content` as an overlay while `open`, through Core's `openLayer` — in the top layer,
   * placed against the control that names it, where the browser can; measured where it cannot —
   * and takes it out again once closed. Call it on every update.
   */
  protected followLayer(
    content: HTMLElement | null,
    open: boolean,
    options: () => LayerOptions = () => ({}),
  ): void {
    const shown = this.#layer;
    if (shown !== undefined && (!open || shown.content !== content)) {
      this.#layer = undefined;
      shown.close();
    }
    if (!open || content === null || this.#layer !== undefined) return;
    const layer = openLayer(content, { anchor: controlOf(content), ...options() });
    this.#layer = { content, close: layer.close };
  }

  attributeChangedCallback(_name: string, before: string | null, after: string | null): void {
    if (before !== after && this.#connected) this.update();
  }

  /** Wires what lives as long as the connection: the controller's subscription, page listeners. */
  protected connect(): void {}
  /** Undoes what `connect` did beyond what `onCleanup` and `listen` already undo. */
  protected disconnect(): void {}
  /** Finds the parts. Runs on connect and whenever the subtree changes. */
  protected scan(): void {}
  /** Patches every part with Core's props for the state now. */
  protected abstract render(): void;
  /** Runs after each render: focus moves, events about what changed. */
  protected updated(): void {}

  /** Brings every part up to date with the state. Synchronous; re-entrant calls are folded in. */
  update(): void {
    if (!this.#connected) return;
    if (this.#updating) {
      this.#again = true;
      return;
    }
    this.#updating = true;
    try {
      do {
        this.#again = false;
        this.#seen = new Set();
        this.render();
        for (const node of [...this.#records.keys()]) if (!this.#seen.has(node)) this.#unbind(node);
        this.#seen = undefined;
        this.updated();
      } while (this.#again);
    } finally {
      this.#updating = false;
    }
  }

  /** Runs `cleanup` on disconnect. */
  protected onCleanup(cleanup: () => void): void {
    this.#cleanups.push(cleanup);
  }

  /** Listens to `target` until disconnect. */
  protected listen<Type extends string>(
    target: EventTarget,
    type: Type,
    handler: (event: Event) => void,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(type, handler, options);
    this.onCleanup(() => target.removeEventListener(type, handler, options));
  }

  /** Runs `callback` after `ms`, unless disconnected first; returns what calls it off. */
  protected later(callback: () => void, ms: number): () => void {
    let cancel = () => {};
    const timer = setTimeout(() => {
      this.#cleanups = this.#cleanups.filter((each) => each !== cancel);
      callback();
    }, ms);
    cancel = () => {
      clearTimeout(timer);
      this.#cleanups = this.#cleanups.filter((each) => each !== cancel);
    };
    this.#cleanups.push(cancel);
    return cancel;
  }

  /**
   * Every descendant of `within` marked `data-part="<name>"` that belongs to `owner` and not to an
   * element nested inside it, in document order.
   */
  protected partsOf(name: string, within: ParentNode = this, owner: Element = this): HTMLElement[] {
    return Array.from(within.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)).filter(
      (node) => ownerOf(node) === owner,
    );
  }

  /** The first of `partsOf(name, …)`, or `null`. */
  protected partOf(
    name: string,
    within: ParentNode = this,
    owner: Element = this,
  ): HTMLElement | null {
    return this.partsOf(name, within, owner)[0] ?? null;
  }

  /** Writes `props` onto `node` as the part `part`, diffing against what was written before. */
  protected patch(node: Element | null | undefined, part: string, ...props: WeiDOMProps[]): void {
    if (node === null || node === undefined) return;
    const { attributes = {}, listeners = {}, style = {} } = merge(...props);
    let record = this.#records.get(node);
    if (record === undefined) {
      record = { attributes: new Set(), style: new Set(), handlers: new Map(), bound: new Map() };
      this.#records.set(node, record);
    }
    this.#seen?.add(node);
    const stem = part === "root" ? `wui-${this.component}` : `wui-${this.component}__${part}`;
    const name = this.partClasses[part] ?? stem;
    if (!node.classList.contains(name)) node.classList.add(name);

    for (const [attribute, value] of Object.entries(attributes)) {
      writeAttribute(node, attribute, value);
      record.attributes.add(attribute);
    }
    for (const attribute of [...record.attributes])
      if (!(attribute in attributes)) {
        record.attributes.delete(attribute);
        if (!(attribute === "value" || attribute === "checked"))
          writeAttribute(node, attribute, undefined);
      }

    const css = (node as HTMLElement).style;
    for (const [property, value] of Object.entries(style)) {
      const text = value === undefined ? "" : String(value);
      if (css.getPropertyValue(property) !== text) css.setProperty(property, text);
      record.style.add(property);
    }
    for (const property of [...record.style])
      if (!(property in style)) {
        record.style.delete(property);
        css.removeProperty(property);
      }

    for (const [type, handler] of Object.entries(listeners)) {
      record.handlers.set(type, handler);
      if (record.bound.has(type)) continue;
      const bound: EventListener = (event) => record.handlers.get(type)?.(event);
      node.addEventListener(type, bound);
      record.bound.set(type, bound);
    }
    for (const [type, bound] of [...record.bound])
      if (!(type in listeners)) {
        node.removeEventListener(type, bound);
        record.bound.delete(type);
        record.handlers.delete(type);
      }
  }

  /** Takes this element's listeners off a node that is no longer one of its parts. */
  #unbind(node: Element): void {
    const record = this.#records.get(node);
    if (record === undefined) return;
    for (const [type, bound] of record.bound) node.removeEventListener(type, bound);
    this.#records.delete(node);
  }

  /**
   * Reports a press outside `inside()` to `report`, until disconnect: `pointerdown`, and a
   * `mousedown` that is not the same press (a page that prevents `pointerdown` gets no
   * `mousedown` after it).
   */
  protected onOutsidePress(
    inside: () => readonly (Element | null)[],
    report: (event: Event) => void,
  ): void {
    let pressed: EventTarget | null | undefined;
    // A press on a modal's backdrop lands on the dialog itself, outside its box: outside.
    const check = (event: Event) => {
      if (event.target !== null && pressedOutside(event, inside())) report(event);
    };
    this.listen(this.ownerDocument, "pointerdown", (event) => {
      pressed = event.target;
      check(event);
    });
    this.listen(this.ownerDocument, "mousedown", (event) => {
      const same = pressed !== undefined && pressed === event.target;
      pressed = undefined;
      if (!same) check(event);
    });
  }

  /** Dispatches a bubbling, composed event; returns `false` when a listener prevented it. */
  protected emit<Detail>(type: string, detail: Detail, cancelable = false): boolean {
    return this.dispatchEvent(
      new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable }),
    );
  }

  /** Writes a boolean attribute, as a property setter does. */
  protected flag(name: string, on: boolean): void {
    if (this.hasAttribute(name) !== on) this.toggleAttribute(name, on);
  }

  /**
   * Re-applies a property a consumer set on the element before it was defined: it was stored on
   * the instance and would shadow the class's accessor.
   */
  protected upgradeProperty(name: string): void {
    if (!Object.hasOwn(this, name)) return;
    const value = (this as unknown as Record<string, unknown>)[name];
    delete (this as unknown as Record<string, unknown>)[name];
    (this as unknown as Record<string, unknown>)[name] = value;
  }
}
