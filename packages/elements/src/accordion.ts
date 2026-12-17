import { type AccordionController, createAccordionController } from "@weiui/core/controllers";
import { define, ElementBase, isMarkedDisabled, WuiElement } from "./internal/element.js";

/** The events `<wui-accordion>` dispatches. */
export interface WuiAccordionEventMap extends HTMLElementEventMap {
  /** The values of the open items, after a header asked to change them. Cancelable. */
  "value-change": CustomEvent<string[]>;
}

/**
 * One item of an accordion: a header button (`data-part="trigger"`, inside a heading) and its
 * panel (`data-part="content"`). Its `open` attribute is whether the panel shows.
 */
export class WuiAccordionItemElement extends ElementBase {
  /** The item's value; its position among the items when absent. */
  get value(): string {
    return this.getAttribute("value") ?? "";
  }
  set value(value: string) {
    this.setAttribute("value", value);
  }
  /** Whether the panel shows. */
  get open(): boolean {
    return this.hasAttribute("open");
  }
  set open(open: boolean) {
    this.toggleAttribute("open", open);
  }
  /** Whether the header can be used. */
  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }
  set disabled(disabled: boolean) {
    this.toggleAttribute("disabled", disabled);
  }
}

/**
 * `<wui-accordion>`: headers that each show and hide a panel. Without JavaScript every panel
 * shows and the headers are plain buttons. The open items are the state: each item's `open`
 * attribute, read and written as they change.
 */
export class WuiAccordionElement extends WuiElement<WuiAccordionEventMap> {
  static readonly observedAttributes = ["type"];
  protected readonly component = "accordion";
  #controller: AccordionController | undefined;
  #items: Element[] = [];
  /** A value set before the items were there, to open them by once they are. */
  #pending: readonly string[] | undefined;

  /** `single`: opening one item closes the others; `multiple`: any number stay open. */
  get type(): "single" | "multiple" {
    return this.getAttribute("type") === "multiple" ? "multiple" : "single";
  }
  set type(type: "single" | "multiple") {
    this.setAttribute("type", type);
  }
  /** The values of the open items. Setting it opens exactly those. */
  get value(): string[] {
    return this.#items
      .filter((item) => item.hasAttribute("open"))
      .map((item) => this.#valueOf(item));
  }
  set value(value: readonly string[]) {
    if (this.#items.length === 0) this.#pending = value;
    this.#open(value);
  }

  /** Opens exactly the items of `value`, through their attributes: an item may not be upgraded yet. */
  #open(value: readonly string[]): void {
    for (const item of this.#items)
      item.toggleAttribute("open", value.includes(this.#valueOf(item)));
    this.update();
  }

  protected override connect(): void {
    this.upgradeProperty("value");
    this.#controller ??= createAccordionController({
      id: this.baseId,
      type: () => this.type,
      value: () => this.value,
      onValueChange: (value) => {
        if (this.emit("value-change", [...value], true)) this.#open(value);
      },
    });
  }

  protected override scan(): void {
    this.#items = Array.from(this.querySelectorAll("wui-accordion-item")).filter(
      (item) => item.closest("wui-accordion") === this,
    );
    const pending = this.#pending;
    if (pending !== undefined && this.#items.length > 0) {
      this.#pending = undefined;
      this.#open(pending);
    }
  }

  #valueOf(item: Element): string {
    return item.getAttribute("value") ?? String(this.#items.indexOf(item));
  }

  protected render(): void {
    const controller = this.#controller;
    if (controller === undefined) return;
    this.patch(this, "root", controller.getRootProps());
    for (const item of this.#items) {
      const value = this.#valueOf(item);
      const disabled = isMarkedDisabled(item);
      this.patch(item, "item", controller.getItemProps(value, disabled));
      this.patch(
        this.partOf("trigger", item, item),
        "trigger",
        controller.getTriggerProps(value, disabled),
      );
      this.patch(this.partOf("content", item, item), "content", controller.getContentProps(value));
    }
  }
}

/** Registers `<wui-accordion>` and `<wui-accordion-item>`; safe to call more than once. */
export function defineAccordion(): void {
  define("wui-accordion-item", WuiAccordionItemElement);
  define("wui-accordion", WuiAccordionElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-accordion": WuiAccordionElement;
    "wui-accordion-item": WuiAccordionItemElement;
  }
}
