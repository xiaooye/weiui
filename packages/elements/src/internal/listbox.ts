/*
 * What a select and a combobox share: a value that takes part in a form through
 * `ElementInternals` (where the page has it), a list that opens and closes as the `open`
 * attribute, options found as `data-part="item"`, and a press outside that closes the list.
 */
import type { CollectionItem } from "@weiui/core";
import { isMarkedDisabled, textOf, WuiElement } from "./element.js";

/** The events a select or a combobox dispatches. */
export interface WuiListboxEventMap extends HTMLElementEventMap {
  /** The value a user chose. Cancelable. */
  "value-change": CustomEvent<string>;
  /** Whether the list is to be open. Cancelable. */
  "open-change": CustomEvent<boolean>;
}

/** An option on the page, and the item Core knows it as. */
export interface ListboxOption {
  readonly node: HTMLElement;
  readonly item: CollectionItem;
}

/** The form-facing half of `ElementInternals`, as far as this page has it. */
type Internals = Partial<
  Pick<
    ElementInternals,
    | "setFormValue"
    | "setValidity"
    | "form"
    | "validity"
    | "validationMessage"
    | "willValidate"
    | "checkValidity"
    | "reportValidity"
  >
>;

export abstract class ListboxElement<
  Events extends WuiListboxEventMap = WuiListboxEventMap,
> extends WuiElement<Events> {
  static readonly formAssociated = true;
  static readonly observedAttributes = ["open", "value", "name", "required", "disabled"];
  protected readonly internals: Internals | undefined;
  protected options: ListboxOption[] = [];
  #value: string | undefined;
  #formDisabled = false;
  #shown: boolean | undefined;
  #outside = false;

  constructor() {
    super();
    // A page without form-associated custom elements still gets the element; its form value
    // then goes through a `data-part="hiddenInput"` the consumer writes.
    try {
      this.internals = this.attachInternals?.();
    } catch {
      this.internals = undefined;
    }
  }

  /** The chosen value. Its attribute is the value at first, and what a form's reset returns to. */
  get value(): string {
    return this.#value ?? this.getAttribute("value") ?? "";
  }
  set value(value: string) {
    this.#value = value;
    this.update();
  }
  /** Whether the list is open. */
  get open(): boolean {
    return this.hasAttribute("open");
  }
  set open(open: boolean) {
    this.flag("open", open);
  }
  /** The field's name in a form. */
  get name(): string {
    return this.getAttribute("name") ?? "";
  }
  set name(name: string) {
    this.setAttribute("name", name);
  }
  get required(): boolean {
    return this.hasAttribute("required");
  }
  set required(required: boolean) {
    this.flag("required", required);
  }
  /** Disabled itself, or by a disabled fieldset around it. */
  get disabled(): boolean {
    return this.hasAttribute("disabled") || this.#formDisabled;
  }
  set disabled(disabled: boolean) {
    this.flag("disabled", disabled);
  }
  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null;
  }
  get validity(): ValidityState | undefined {
    return this.internals?.validity;
  }
  get validationMessage(): string {
    return this.internals?.validationMessage ?? "";
  }
  get willValidate(): boolean {
    return this.internals?.willValidate ?? false;
  }
  checkValidity(): boolean {
    return this.internals?.checkValidity?.() ?? true;
  }
  reportValidity(): boolean {
    return this.internals?.reportValidity?.() ?? true;
  }

  formResetCallback(): void {
    this.#value = undefined;
    this.reset();
    this.update();
  }
  formStateRestoreCallback(state: string | null): void {
    this.#value = state ?? undefined;
    this.update();
  }
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.update();
  }

  /** What else a form's reset puts back. */
  protected reset(): void {}

  /** Asks for `value`, as a user did: `value-change` first, which can say no. */
  protected requestValue(value: string): void {
    if (value !== this.value && this.emit("value-change", value, true)) this.value = value;
  }
  /** Asks to open or close, as a user did: `open-change` first, which can say no. */
  protected requestOpen(open: boolean): void {
    if (open !== this.open && this.emit("open-change", open, true)) this.open = open;
  }

  protected override connect(): void {
    for (const name of ["value", "open", "disabled", "required", "name"])
      this.upgradeProperty(name);
    this.onOutsidePress(
      () => [this],
      (event) => {
        if (!this.open) return;
        this.#outside = true;
        try {
          this.interactOutside(event);
        } finally {
          this.#outside = false;
        }
      },
    );
  }

  protected abstract interactOutside(event: Event): void;
  /** The element that holds focus while the list is open: the trigger, or the text field. */
  protected abstract focusTarget(): HTMLElement | null;

  protected override disconnect(): void {
    this.#shown = undefined;
  }

  /** The options of `content`, with what Core needs of each. */
  protected findOptions(content: HTMLElement | null): ListboxOption[] {
    if (content === null) return [];
    return this.partsOf("item", content).map((node) => ({
      node,
      item: {
        value: node.dataset.value ?? textOf(node),
        label: textOf(node),
        disabled: isMarkedDisabled(node),
      },
    }));
  }

  /** Whether the form value goes through a hidden input: the page lacks `ElementInternals`. */
  protected get needsHiddenInput(): boolean {
    return typeof this.internals?.setFormValue !== "function";
  }

  /** Writes the form value and its validity. */
  protected syncForm(): void {
    const value = this.value;
    this.internals?.setFormValue?.(this.disabled || value === "" ? null : value);
    const missing = this.required && value === "";
    this.internals?.setValidity?.(
      missing ? { valueMissing: true } : {},
      missing ? "Please choose an option." : "",
      this.focusTarget() ?? undefined,
    );
  }

  /** The list, which opens below its field. */
  protected abstract get listContent(): HTMLElement | null;

  protected override updated(): void {
    const open = this.open;
    const was = this.#shown;
    this.#shown = open;
    // Below its field and at least as wide, in the top layer where the browser can.
    this.followLayer(this.listContent, open, () => ({ offset: 4, matchWidth: true }));
    if (was === undefined || was === open || open || this.#outside) return;
    // Closing returns focus to the field, unless a press outside put it somewhere else.
    const active = this.ownerDocument.activeElement;
    const target = this.focusTarget();
    if (active === null || active === this.ownerDocument.body || this.contains(active))
      if (target !== null && active !== target) target.focus();
  }

  /** Keeps focus on the field while an option is pressed. */
  protected readonly keepFocus = {
    listeners: { mousedown: (event: { preventDefault?: () => void }) => event.preventDefault?.() },
  };
}
