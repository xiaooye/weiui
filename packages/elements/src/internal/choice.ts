/*
 * What a checkbox and a switch share: a native checkbox input the consumer writes, which the
 * browser toggles and which takes part in forms itself, upgraded with Core's ARIA and state.
 */
import { type ChoiceController, createChoiceController } from "@weiui/core/controllers";
import { ownerOf, WuiElement } from "./element.js";

/** The events a checkbox or a switch dispatches. */
export interface WuiChoiceEventMap extends HTMLElementEventMap {
  /** The checked state a user asked for. Cancelable: the input then goes back. */
  "checked-change": CustomEvent<boolean>;
}

export abstract class ChoiceElement extends WuiElement<WuiChoiceEventMap> {
  static readonly observedAttributes = ["disabled", "indeterminate", "invalid"];
  protected abstract override readonly component: "checkbox" | "switch";
  #controller: ChoiceController | undefined;
  #input: HTMLInputElement | null = null;
  #checked: boolean | undefined;
  readonly #seen = new WeakSet<Element>();

  /** Whether it is checked. The input's own `checked` attribute is where it starts. */
  get checked(): boolean {
    return this.#checked ?? this.#input?.defaultChecked ?? false;
  }
  set checked(checked: boolean) {
    this.#checked = checked;
    this.update();
  }
  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }
  set disabled(disabled: boolean) {
    this.flag("disabled", disabled);
  }
  /** A checkbox's mixed state, until a user checks or unchecks it. A switch has none. */
  get indeterminate(): boolean {
    return this.hasAttribute("indeterminate");
  }
  set indeterminate(indeterminate: boolean) {
    this.flag("indeterminate", indeterminate);
  }
  /** Marks it invalid (`aria-invalid`). */
  get invalid(): boolean {
    return this.hasAttribute("invalid");
  }
  set invalid(invalid: boolean) {
    this.flag("invalid", invalid);
  }

  protected override connect(): void {
    for (const name of ["checked", "disabled", "invalid", "indeterminate"])
      this.upgradeProperty(name);
    this.#controller ??= createChoiceController({
      id: () => this.#input?.id || this.baseId,
      component: this.component,
      control: "input",
      checked: () => this.checked,
      indeterminate: () => this.indeterminate,
      disabled: () => this.disabled,
      invalid: () => this.invalid,
      onCheckedChange: (checked) => {
        if (this.emit("checked-change", checked, true)) {
          this.#checked = checked;
          this.flag("indeterminate", false);
        }
        this.update();
      },
    });
    // A form's reset puts the input back to its own `checked` attribute; so does the element.
    this.listen(this.ownerDocument, "reset", (event) => {
      if (this.#input !== null && event.target === this.#input.form) {
        this.#checked = undefined;
        this.update();
      }
    });
  }

  protected override scan(): void {
    this.#input =
      (this.partOf("control") as HTMLInputElement | null) ??
      Array.from(this.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find(
        (input) => ownerOf(input) === this,
      ) ??
      null;
    // An input written disabled makes the element disabled: from here on, the element says.
    if (this.#input !== null && !this.#seen.has(this.#input)) {
      this.#seen.add(this.#input);
      if (this.#input.disabled) this.disabled = true;
    }
  }

  protected render(): void {
    const c = this.#controller;
    const input = this.#input;
    if (c === undefined) return;
    const description = this.partOf("description");
    const error = this.partOf("error");
    this.patch(this, "root", c.getRootProps());
    this.patch(
      input,
      "control",
      c.getInputProps({ description: description !== null, error: error !== null }),
    );
    if (input !== null) input.indeterminate = c.isIndeterminate();
    this.patch(this.partOf("label"), "label", c.getLabelProps());
    this.patch(description, "description", c.getDescriptionProps());
    this.patch(error, "error", c.getErrorProps());
  }
}
