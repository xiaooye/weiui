import { semanticPart, type WeiAttributeValue, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface ChoiceState {
  checked: boolean;
  /** A checkbox's mixed state: neither checked nor unchecked, as a "select all" over a partial pick. */
  indeterminate: boolean;
}
export interface ChoiceOptions {
  /** The choice's ID; its parts' IDs are derived from it. Give an accessor when the owner can change it. */
  id: string | (() => string);
  component: "checkbox" | "switch";
  /**
   * How the control is rendered. `"element"` (the default): an element the controller makes a
   * checkbox or a switch (`getControlProps`), with a hidden input for forms
   * (`getHiddenInputProps`); the root carries the ID. `"input"`: the runtime's own native checkbox
   * input (`getInputProps`), which the browser toggles and which serves forms itself; the input
   * carries the ID, the label (`getLabelProps`) points at it, and the root carries none.
   */
  control?: "element" | "input";
  defaultChecked?: boolean;
  /**
   * The owner's checked state, for an owner that holds it. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a toggle only reports the state
   * it asks for, through `onCheckedChange`. `getState()` stays the controller's own state.
   */
  checked?: () => boolean | undefined;
  /** A checkbox's mixed state at first, while the controller holds it. */
  defaultIndeterminate?: boolean;
  /**
   * The owner's mixed state, for an owner that holds it. A toggle leaves the mixed state for
   * "checked", and reports that through `onCheckedChange`: clearing it is then the owner's to do.
   * A switch has no mixed state, and ignores this.
   */
  indeterminate?: () => boolean | undefined;
  /** Give an accessor when the owner can change it. */
  disabled?: boolean | (() => boolean);
  /** Marks the control invalid (`aria-invalid`, `data-invalid`). Give an accessor when it changes. */
  invalid?: boolean | (() => boolean);
  onCheckedChange?: (checked: boolean) => void;
}
/** What else, besides the choice itself, describes its native input (`getInputProps`). */
export interface ChoiceInputParts {
  /** The choice renders its description (`getDescriptionProps`), which then describes the input. */
  description?: boolean;
  /** The choice renders its error message (`getErrorProps`), which then describes the input. */
  error?: boolean;
  /**
   * IDs of elements outside the choice that describe it too, each a space-separated list: `before`
   * its own description and error (the consumer's own `aria-describedby`), `after` them (an
   * enclosing field's description and messages).
   */
  describedBy?: { before?: string; after?: string };
}
export interface ChoiceController extends Controller<ChoiceState> {
  toggle(): void;
  setChecked(checked: boolean): void;
  syncChecked(checked: boolean): void;
  /**
   * Puts the controller's own state back to how it started (`defaultChecked`,
   * `defaultIndeterminate`), as a form's reset does to a native checkbox, disabled or not. A state
   * the owner holds is the owner's to reset, and stays as it is. A native reset dispatches no change
   * event, so this reports nothing through `onCheckedChange` either.
   */
  reset(): void;
  /** The checked state shown: the owner's when it holds one, the controller's own otherwise. */
  isChecked(): boolean;
  /** The mixed state shown: the owner's when it holds one, the controller's own otherwise. */
  isIndeterminate(): boolean;
  getRootProps(): WeiDOMProps;
  getControlProps(): WeiDOMProps;
  getHiddenInputProps(name?: string, value?: string, required?: boolean): WeiDOMProps;
  /** The control as a native checkbox input, with `control: "input"`. */
  getInputProps(parts?: ChoiceInputParts): WeiDOMProps;
  /** A label beside a native input, pointing at it, with `control: "input"`. */
  getLabelProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  getErrorProps(): WeiDOMProps;
}

/** An option the owner may give as a value or, when it can change, as an accessor. */
function read<Value extends string | boolean>(
  option: Value | (() => Value | undefined) | undefined,
): Value | undefined {
  return typeof option === "function" ? option() : option;
}

/**
 * Space-separated ID lists joined into one, in order. An ID named twice would be read out twice,
 * so each is kept once. Nothing to name gives `undefined`, so no empty attribute is written.
 */
function joinIds(...lists: readonly (string | undefined)[]): string | undefined {
  const ids = new Set(lists.flatMap((list) => list?.split(/\s+/) ?? []));
  ids.delete("");
  return ids.size > 0 ? [...ids].join(" ") : undefined;
}

/** The checked state a native input reports, read from the input itself. */
function checkedOf(target: unknown): boolean | undefined {
  return typeof target === "object" &&
    target !== null &&
    "checked" in target &&
    typeof target.checked === "boolean"
    ? target.checked
    : undefined;
}

export function createChoiceController(options: ChoiceOptions): ChoiceController {
  const { component } = options;
  const ids = () => createIds(component, read(options.id) ?? "");
  const initial: ChoiceState = {
    checked: options.defaultChecked ?? false,
    indeterminate: options.defaultIndeterminate ?? false,
  };
  const store = createStore<ChoiceState>(initial);
  const disabled = () => read(options.disabled) ?? false;
  const invalid = () => read(options.invalid) ?? false;
  const isChecked = () => options.checked?.() ?? store.getState().checked;
  const isIndeterminate = () =>
    component === "checkbox" && (options.indeterminate?.() ?? store.getState().indeterminate);
  const syncChecked = (checked: boolean) => {
    if (checked !== store.getState().checked) store.setState({ ...store.getState(), checked });
  };
  const setChecked = (checked: boolean) => {
    if (disabled() || (checked === isChecked() && !isIndeterminate())) return;
    // Whatever the owner holds stays as the owner has it; the rest is the controller's to change.
    const own = store.getState();
    const next: ChoiceState = {
      checked: options.checked?.() === undefined ? checked : own.checked,
      indeterminate: options.indeterminate?.() === undefined ? false : own.indeterminate,
    };
    if (next.checked !== own.checked || next.indeterminate !== own.indeterminate)
      store.setState(next);
    options.onCheckedChange?.(checked);
  };
  const reset = () => {
    const own = store.getState();
    if (own.checked !== initial.checked || own.indeterminate !== initial.indeterminate)
      store.setState({ ...initial });
  };
  // Out of the mixed state a toggle goes to "checked", as a "select all" does.
  const toggle = () => setChecked(isIndeterminate() ? true : !isChecked());
  const state = () => (isIndeterminate() ? "indeterminate" : isChecked() ? "checked" : "unchecked");
  const invalidAttributes = (): Record<string, WeiAttributeValue> =>
    invalid() ? { "aria-invalid": true, "data-invalid": "" } : {};
  return {
    ...baseController(store),
    toggle,
    setChecked,
    syncChecked,
    reset,
    isChecked,
    isIndeterminate,
    getRootProps: () => ({
      attributes: {
        ...semanticPart(component, "root", { state: state(), disabled: disabled() }),
        // The ID names the control a label points at: a native input carries it itself.
        ...(options.control === "input" ? {} : { id: ids().root }),
      },
    }),
    getControlProps: () => ({
      attributes: {
        ...semanticPart(component, "control", { state: state(), disabled: disabled() }),
        role: component,
        tabindex: disabled() ? -1 : 0,
        "aria-checked": isIndeterminate() ? "mixed" : isChecked(),
        "aria-disabled": disabled() || undefined,
        ...invalidAttributes(),
      },
      listeners: {
        click: () => toggle(),
        keydown: (event) => {
          if (keyIs(event, " ", "Enter")) {
            prevent(event);
            toggle();
          }
        },
      },
    }),
    getHiddenInputProps: (name, value = "on", required = false) => ({
      attributes: {
        ...semanticPart(component, "hiddenInput"),
        type: "checkbox",
        name,
        value,
        checked: isChecked(),
        disabled: read(options.disabled),
        required,
        tabindex: -1,
        "aria-hidden": true,
      },
    }),
    getInputProps: (parts = {}) => {
      const own = ids();
      const describedBy = joinIds(
        parts.describedBy?.before,
        parts.description ? own.part("desc") : undefined,
        parts.error ? own.part("error") : undefined,
        parts.describedBy?.after,
      );
      return {
        attributes: {
          ...semanticPart(component, "control", { state: state(), disabled: disabled() }),
          id: own.root,
          type: "checkbox",
          // A switch is a checkbox in the switch role. The input states "checked" itself, so no
          // `aria-checked` is written — except "mixed", which no input attribute can carry.
          ...(component === "switch" ? { role: "switch" } : {}),
          checked: isChecked(),
          disabled: disabled(),
          ...(isIndeterminate() ? { "aria-checked": "mixed" } : {}),
          ...invalidAttributes(),
          // Written only when there is something to name, so an owner's own list is not cleared.
          ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
        },
        listeners: {
          // The browser toggles the input, and drops its mixed state as it does: the controller
          // takes the outcome the input reports.
          change: (event) => {
            const checked = checkedOf(event.currentTarget);
            if (checked !== undefined) setChecked(checked);
          },
        },
      };
    },
    getLabelProps: () => ({
      attributes: { ...semanticPart(component, "label"), for: ids().root },
    }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart(component, "description"), id: ids().part("desc") },
    }),
    getErrorProps: () => ({
      attributes: { ...semanticPart(component, "error"), id: ids().part("error"), role: "alert" },
    }),
  };
}
export function createCheckboxController(
  options: Omit<ChoiceOptions, "component">,
): ChoiceController {
  return createChoiceController({ ...options, component: "checkbox" });
}
export function createSwitchController(
  options: Omit<ChoiceOptions, "component">,
): ChoiceController {
  return createChoiceController({ ...options, component: "switch" });
}
