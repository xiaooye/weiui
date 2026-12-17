import { labelOf } from "@weiui/core";
import {
  type ComboboxController,
  createComboboxController,
  type ListboxFilter,
  labelContains,
} from "@weiui/core/controllers";
import { define } from "./internal/element.js";
import { ListboxElement, type WuiListboxEventMap } from "./internal/listbox.js";

/** The events `<wui-combobox>` dispatches. */
export interface WuiComboboxEventMap extends WuiListboxEventMap {
  /** The text a user typed, or the label of the option chosen. Cancelable. */
  "input-value-change": CustomEvent<string>;
}

/**
 * `<wui-combobox>`: a text field (`data-part="input"`, named by its own label) whose listbox
 * (`data-part="content"`) offers the options (`data-part="item"`, each with a `data-value`) that
 * match what is typed. Its chosen value takes part in forms under `name`. Without JavaScript it
 * is the plain text field, and the options show as a list after it.
 */
export class WuiComboboxElement extends ListboxElement<WuiComboboxEventMap> {
  protected readonly component = "combobox";
  #controller: ComboboxController | undefined;
  #input: HTMLElement | null = null;
  #content: HTMLElement | null = null;
  #inputValue: string | undefined;
  #filter: ListboxFilter | null = labelContains;

  /** The text in the field. */
  get inputValue(): string {
    return this.#inputValue ?? "";
  }
  set inputValue(text: string) {
    this.#inputValue = text;
    this.update();
  }
  /**
   * Which options the text leaves in the list: by default those whose label contains it, case
   * aside; `null` keeps every option.
   */
  get filter(): ListboxFilter | null {
    return this.#filter;
  }
  set filter(filter: ListboxFilter | null) {
    this.#filter = filter;
    this.update();
  }

  protected override connect(): void {
    super.connect();
    this.upgradeProperty("filter");
    this.upgradeProperty("inputValue");
    this.#controller ??= createComboboxController({
      id: this.baseId,
      value: () => this.value,
      onValueChange: (value) => this.requestValue(value),
      open: () => this.open,
      onOpenChange: (open) => this.requestOpen(open),
      inputValue: () => this.inputValue,
      onInputValueChange: (text) => {
        if (text !== this.inputValue && this.emit("input-value-change", text, true))
          this.#inputValue = text;
        this.update();
      },
      filter: () => this.#filter ?? undefined,
      disabled: () => this.disabled,
    });
    this.onCleanup(this.#controller.subscribe(() => this.update()));
  }

  protected get listContent(): HTMLElement | null {
    return this.#content;
  }

  protected override scan(): void {
    this.#input = this.partOf("input");
    this.#content = this.partOf("content");
    this.options = this.findOptions(this.#content);
    this.#controller?.syncItems(this.options.map((option) => option.item));
    if (this.#inputValue === undefined && this.#input !== null)
      this.#inputValue = (this.#input as HTMLInputElement).value || this.#labelOf(this.value);
  }

  #labelOf(value: string): string {
    return this.options.find((option) => option.item.value === value)?.item.label ?? "";
  }

  protected override reset(): void {
    this.#inputValue = this.#labelOf(this.getAttribute("value") ?? "");
  }

  protected interactOutside(event: Event): void {
    this.#controller?.interactOutside(event);
  }

  protected focusTarget(): HTMLElement | null {
    return this.#input;
  }

  protected render(): void {
    const c = this.#controller;
    if (c === undefined) return;
    this.patch(this, "root", c.getRootProps());
    this.patch(this.#input, "input", c.getInputProps(), {
      attributes: { "aria-required": this.required ? true : undefined },
      listeners: {
        input: (event) => c.setInputValue((event.currentTarget as HTMLInputElement).value),
      },
    });
    this.patch(this.partOf("trigger"), "trigger", c.getTriggerProps());
    // Named as the field is named, never by the text in it.
    const label = labelOf(this.#input);
    this.patch(this.#content, "content", c.getContentProps(label), this.keepFocus);
    const shown = c.getItems();
    for (const { node, item } of this.options) {
      const index = shown.findIndex((each) => each.value === item.value);
      // An option the text leaves out is hidden, not removed: it is the consumer's node.
      if (index < 0) this.patch(node, "item", { attributes: { hidden: true } });
      else this.patch(node, "item", c.getItemProps(index));
    }
    const empty = this.partOf("empty");
    this.patch(empty, "empty", c.getEmptyProps(), { attributes: { hidden: shown.length > 0 } });
    if (this.needsHiddenInput)
      this.patch(
        this.partOf("hiddenInput"),
        "hiddenInput",
        c.getHiddenInputProps(this.name || undefined, this.required, this.disabled),
      );
    this.syncForm();
  }
}

/** Registers `<wui-combobox>`; safe to call more than once. */
export function defineCombobox(): void {
  define("wui-combobox", WuiComboboxElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-combobox": WuiComboboxElement;
  }
}
