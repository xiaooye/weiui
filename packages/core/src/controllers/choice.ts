import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface ChoiceState {
  checked: boolean;
}
export interface ChoiceOptions {
  id: string;
  component: "checkbox" | "switch";
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}
export interface ChoiceController extends Controller<ChoiceState> {
  toggle(): void;
  setChecked(checked: boolean): void;
  syncChecked(checked: boolean): void;
  getRootProps(): WeiDOMProps;
  getControlProps(): WeiDOMProps;
  getHiddenInputProps(name?: string, value?: string, required?: boolean): WeiDOMProps;
}
export function createChoiceController(options: ChoiceOptions): ChoiceController {
  const ids = createIds(options.component, options.id);
  const store = createStore<ChoiceState>({ checked: options.defaultChecked ?? false });
  const syncChecked = (checked: boolean) => {
    if (checked !== store.getState().checked) store.setState({ checked });
  };
  const setChecked = (checked: boolean) => {
    if (options.disabled || checked === store.getState().checked) return;
    syncChecked(checked);
    options.onCheckedChange?.(checked);
  };
  const state = () => (store.getState().checked ? "checked" : "unchecked");
  return {
    ...baseController(store),
    toggle: () => setChecked(!store.getState().checked),
    setChecked,
    syncChecked,
    getRootProps: () => ({
      attributes: {
        ...semanticPart(options.component, "root", { state: state(), disabled: options.disabled }),
        id: ids.root,
      },
    }),
    getControlProps: () => ({
      attributes: {
        ...semanticPart(options.component, "control", {
          state: state(),
          disabled: options.disabled,
        }),
        role: options.component,
        tabindex: options.disabled ? -1 : 0,
        "aria-checked": store.getState().checked,
        "aria-disabled": options.disabled || undefined,
      },
      listeners: {
        click: () => setChecked(!store.getState().checked),
        keydown: (event) => {
          if (keyIs(event, " ", "Enter")) {
            prevent(event);
            setChecked(!store.getState().checked);
          }
        },
      },
    }),
    getHiddenInputProps: (name, value = "on", required = false) => ({
      attributes: {
        ...semanticPart(options.component, "hiddenInput"),
        type: "checkbox",
        name,
        value,
        checked: store.getState().checked,
        disabled: options.disabled,
        required,
        tabindex: -1,
        "aria-hidden": true,
      },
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
