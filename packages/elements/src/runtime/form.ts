/*
 * A form-associated element: one whose root renders an input of its own that no consumer writes
 * (Select's, Combobox's hidden input). It renders no such input: `ElementInternals` carries the
 * value and the `required` validity instead, and the element takes part in its form's reset,
 * restore and disabled state.
 */
import { formStrings } from "@weiui/core";
import { type State, stateOf, WuiElement, type X } from "./element.js";
import { restart } from "./models.js";

/** What the hidden input says: its value (`null`: nothing submitted) and whether it is required. */
const values = new WeakMap<State, { v: string | null; r: boolean } | undefined>();

const boxes = new WeakMap<State, ElementInternals | undefined>();

/** After every render (`post`): what the hidden input said, to the form, with its validity. */
export function sync(s: State): void {
  const internals = boxes.get(s);
  const form = values.get(s);
  values.delete(s);
  internals?.setFormValue?.(form?.v ?? null);
  const missing = Boolean(form?.r) && !form?.v;
  // Where the browser points at the problem: the control inside, never the element itself (a
  // browser refuses an anchor that is not inside it: Firefox throws).
  const control = s.r.f as HTMLElement | null;
  internals?.setValidity?.(
    missing ? { valueMissing: true } : {},
    missing ? formStrings.valueMissing : "",
    control !== null && control !== s.h && s.h.contains(control) ? control : undefined,
  );
}

/** The hidden input a plan renders, handed to the form instead of rendered. */
export function hidden(x: X, props: unknown): void {
  const attributes = ((props as { attributes?: Record<string, unknown> } | undefined)?.attributes ??
    {}) as Record<string, unknown>;
  const value = attributes.value;
  values.set(x.s, {
    v:
      attributes.disabled || value === undefined || value === null || value === false
        ? null
        : String(value),
    r: Boolean(attributes.required),
  });
}

export class WuiFormElement<
  Events extends object = HTMLElementEventMap,
> extends WuiElement<Events> {
  static readonly formAssociated = true;
  /** The element's `ElementInternals`: its form value and validity. */
  protected readonly internals: ElementInternals | undefined;

  constructor() {
    super();
    let internals: ElementInternals | undefined;
    try {
      internals = this.attachInternals?.();
    } catch {
      internals = undefined;
    }
    this.internals = internals;
    boxes.set(stateOf(this) as State, internals);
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

  /** A form reset: the element is as it was created, its models back where they start. */
  formResetCallback(): void {
    const s = stateOf(this) as State;
    s.L.clear();
    s.H.clear();
    for (const n of s.I.values()) n.l.clear();
    restart(s);
    s.u();
  }
  formStateRestoreCallback(state: unknown): void {
    const s = stateOf(this) as State;
    const model = Object.keys(s.f.models ?? {})[0];
    if (model && typeof state === "string") s.L.set(model, state);
    s.u();
  }
  formDisabledCallback(disabled: boolean): void {
    const s = stateOf(this) as State;
    // A disabled fieldset around it disables it, as it would a native control.
    if (disabled) s.G.set("disabled", true);
    else s.G.delete("disabled");
    s.u();
  }
}
