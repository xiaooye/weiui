import { labelOf } from "@weiui/core";
import { createSelectController, type SelectController } from "@weiui/core/controllers";
import { define, textOf } from "./internal/element.js";
import { ListboxElement, type WuiListboxEventMap } from "./internal/listbox.js";

/** The events `<wui-select>` dispatches. */
export type WuiSelectEventMap = WuiListboxEventMap;

/**
 * `<wui-select>`: a button (`data-part="trigger"`, named by its own label) that shows the chosen
 * option in `data-part="value"` and opens a listbox (`data-part="content"`) of options
 * (`data-part="item"`, each with a `data-value`). Its value takes part in forms under `name`.
 * Without JavaScript the button does nothing and the options show as a list after it.
 */
export class WuiSelectElement extends ListboxElement {
  static override readonly observedAttributes = [
    ...ListboxElement.observedAttributes,
    "placeholder",
  ];
  protected readonly component = "select";
  #controller: SelectController | undefined;
  #trigger: HTMLElement | null = null;
  #content: HTMLElement | null = null;
  #valueNode: HTMLElement | null = null;
  /** The text `data-part="value"` was written with: the placeholder, unless one is given. */
  #written: string | undefined;

  /** What the button reads until a choice: the `placeholder` attribute, or what it first said. */
  get placeholder(): string {
    return this.getAttribute("placeholder") ?? this.#written ?? "";
  }
  set placeholder(placeholder: string) {
    this.setAttribute("placeholder", placeholder);
  }

  protected override connect(): void {
    super.connect();
    this.#controller ??= createSelectController({
      id: this.baseId,
      value: () => this.value,
      onValueChange: (value) => this.requestValue(value),
      open: () => this.open,
      onOpenChange: (open) => this.requestOpen(open),
    });
    this.onCleanup(this.#controller.subscribe(() => this.update()));
  }

  protected get listContent(): HTMLElement | null {
    return this.#content;
  }

  protected override scan(): void {
    this.#trigger = this.partOf("trigger");
    this.#content = this.partOf("content");
    this.#valueNode = this.partOf("value");
    if (this.#written === undefined && this.#valueNode !== null)
      this.#written = textOf(this.#valueNode);
    this.options = this.findOptions(this.#content);
    this.#controller?.syncItems(this.options.map((option) => option.item));
  }

  protected interactOutside(event: Event): void {
    this.#controller?.interactOutside(event);
  }

  protected focusTarget(): HTMLElement | null {
    return this.#trigger;
  }

  protected render(): void {
    const c = this.#controller;
    if (c === undefined) return;
    this.patch(this, "root", c.getRootProps());
    this.patch(this.#trigger, "trigger", c.getTriggerProps(), {
      attributes: {
        disabled: this.disabled,
        "aria-required": this.required ? true : undefined,
      },
    });
    // Named as the trigger is named, never by the trigger's value.
    const label = labelOf(this.#trigger);
    this.patch(this.#content, "content", c.getContentProps(label), this.keepFocus);
    this.options.forEach(({ node }, index) => {
      this.patch(node, "item", c.getItemProps(index));
    });
    const chosen = c.getSelectedItem();
    const shown = this.#valueNode;
    if (shown !== null) {
      this.patch(shown, "value");
      const text = chosen?.label ?? this.placeholder;
      if (shown.textContent !== text) shown.textContent = text;
      shown.classList.toggle("wui-select__value--placeholder", chosen === undefined);
    }
    if (this.needsHiddenInput)
      this.patch(
        this.partOf("hiddenInput"),
        "hiddenInput",
        c.getHiddenInputProps(this.name || undefined, this.required, this.disabled),
      );
    this.syncForm();
  }
}

/** Registers `<wui-select>`; safe to call more than once. */
export function defineSelect(): void {
  define("wui-select", WuiSelectElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-select": WuiSelectElement;
  }
}
