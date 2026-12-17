/** `HTMLElement` in a page; under Node a bare class, so that importing defines and touches nothing. */
export const ElementBase: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/** Defines `tag` as `element`, unless the page has no custom elements or already has `tag`. */
export function define(tag: string, element: CustomElementConstructor): void {
  if (typeof customElements === "undefined" || customElements.get(tag) !== undefined) return;
  customElements.define(tag, element);
}
