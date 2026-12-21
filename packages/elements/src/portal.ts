/*
 * `<wui-portal>`: this runtime's own (the escape hatch: `escape-hatch.ts`, "Portal"), written by
 * hand over nothing but the DOM. While it is in the page it moves the nodes written in it to the
 * end of its target — the element its `to` attribute selects (`body` with none), or its
 * `container` property — and keeps them there; `disabled`, or out of the page, it takes back the
 * ones still in the target, in their order. It makes no node of its own.
 */

/** `HTMLElement` in a page; under Node a bare class, so that importing defines and touches nothing. */
const Base: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/**
 * `<wui-portal>`: Portal. Its content is rendered at the end of its target, or where it is
 * written while `disabled`.
 */
export class WuiPortalElement extends Base {
  static readonly observedAttributes = ["to", "disabled"];
  #container: Element | null = null;
  /** The nodes it moved, in the order they were written, and where they are now. */
  #moved: Node[] = [];
  #target: Element | null = null;
  #seen: MutationObserver | undefined;

  /** A CSS selector of the target. The `to` attribute. Default: "body". */
  get to(): string {
    return this.getAttribute("to") ?? "body";
  }
  set to(value: string | null | undefined) {
    if (value === null || value === undefined) this.removeAttribute("to");
    else this.setAttribute("to", value);
  }

  /** Renders the content where it is written, not in the target. The `disabled` attribute. */
  get disabled(): boolean {
    const raw = this.getAttribute("disabled");
    return raw !== null && raw !== "false";
  }
  set disabled(value: boolean) {
    if (value) this.setAttribute("disabled", "");
    else this.removeAttribute("disabled");
  }

  /** The target element, over `to`. A property only. */
  get container(): Element | null {
    return this.#container;
  }
  set container(value: Element | null | undefined) {
    this.#container = value ?? null;
    if (this.isConnected) this.#place();
  }

  connectedCallback(): void {
    // What it holds comes after it as a parser reads the page, and later as a page adds it.
    this.#seen = new MutationObserver(() => this.#place());
    this.#seen.observe(this, { childList: true });
    this.#place();
  }

  disconnectedCallback(): void {
    this.#seen?.disconnect();
    this.#seen = undefined;
    this.#back();
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.#place();
  }

  /** Takes back the nodes it moved that are still where it put them. */
  #back(): void {
    const target = this.#target;
    this.#target = null;
    for (const node of this.#moved) if (node.parentNode === target) this.append(node);
    this.#moved = [];
    this.#seen?.takeRecords();
  }

  #place(): void {
    const target = this.disabled
      ? null
      : (this.#container ?? this.ownerDocument.querySelector(this.to));
    // No target (disabled, or none found), or one inside the portal itself: in place.
    if (target === null || this.contains(target)) {
      this.#back();
      return;
    }
    if (target !== this.#target) this.#back();
    this.#target = target;
    const written = Array.from(this.childNodes);
    if (written.length === 0) return;
    target.append(...written);
    this.#moved.push(...written);
    this.#seen?.takeRecords();
  }
}

/** Registers `<wui-portal>`; safe to call more than once. */
export function definePortal(): void {
  if (typeof customElements === "undefined" || customElements.get("wui-portal")) return;
  customElements.define("wui-portal", WuiPortalElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-portal": WuiPortalElement;
  }
}
