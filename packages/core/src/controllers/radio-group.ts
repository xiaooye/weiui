import {
  isPartElement,
  ownParts,
  type PartElement,
  semanticPart,
  type WeiAttributeValue,
  type WeiDOMProps,
} from "../dom";
import { moveFocusByKey } from "../focus";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller } from "./shared";

export type RadioGroupOrientation = "horizontal" | "vertical";
export interface RadioGroupState {
  /** The chosen item's value; `""` while none is chosen. */
  value: string;
}
export interface RadioGroupOptions {
  /** The group's ID; the items' IDs are derived from it. Give an accessor when the owner can change it. */
  id: string | (() => string);
  /** The `name` every radio shares, for forms. The group's ID when absent. */
  name?: string | (() => string | undefined);
  defaultValue?: string;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a choice only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => string | undefined;
  onValueChange?: (value: string) => void;
  /** How the items are laid out. @default "horizontal" */
  orientation?: RadioGroupOrientation | (() => RadioGroupOrientation);
  /** Disables every item that does not set its own `disabled`. */
  disabled?: boolean | (() => boolean);
  /** Marks every item required (`aria-required`). */
  required?: boolean | (() => boolean);
  /** Marks the group and every item invalid (`aria-invalid`, `data-invalid` on the items). */
  invalid?: boolean | (() => boolean);
}
/** What one item says about itself, beyond its value. */
export interface RadioGroupItemOptions {
  /** The item's own ID, when its owner gives one; derived from the group's ID otherwise. */
  id?: string;
  /** The item's own disabled state; while absent, the item follows the group. */
  disabled?: boolean;
  /** The item renders its description (`getDescriptionProps`), which then describes it. */
  description?: boolean;
  /** IDs of other elements describing the item (a space-separated list), ahead of its description. */
  describedBy?: string;
}
export interface RadioGroupController extends Controller<RadioGroupState> {
  select(value: string): void;
  isSelected(value: string): boolean;
  syncValue(value: string): void;
  getRootProps(): WeiDOMProps;
  /** One radio, a native `type="radio"` input. */
  getItemProps(value: string, item?: RadioGroupItemOptions): WeiDOMProps;
  getLabelProps(value: string, item?: RadioGroupItemOptions): WeiDOMProps;
  getDescriptionProps(value: string, item?: RadioGroupItemOptions): WeiDOMProps;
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

/** The value a radio input carries, read from the input itself. */
function radioValue(element: object): string | undefined {
  return "value" in element && typeof element.value === "string" ? element.value : undefined;
}

export function createRadioGroupController(options: RadioGroupOptions): RadioGroupController {
  const ids = () => createIds("radio-group", read(options.id) ?? "");
  const store = createStore<RadioGroupState>({ value: options.defaultValue ?? "" });
  const owned = () => options.value?.();
  const current = () => owned() ?? store.getState().value;
  const isSelected = (value: string) => current() === value;
  const disabled = () => read(options.disabled) ?? false;
  const invalid = () => read(options.invalid) ?? false;
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ value });
  };
  const select = (value: string) => {
    if (value === current()) return;
    if (owned() === undefined) syncValue(value);
    options.onValueChange?.(value);
  };
  const itemIds = (value: string, item: RadioGroupItemOptions) => {
    // An empty ID is no ID: the item then takes the one derived from the group's.
    const id = item.id || ids().part("item", value);
    return { item: id, description: `${id}-desc` };
  };
  return {
    ...baseController(store),
    select,
    isSelected,
    syncValue,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("radio-group", "root", {
          orientation: read(options.orientation) ?? "horizontal",
          disabled: disabled(),
        }),
        id: ids().root,
        role: "radiogroup",
        // Written only while invalid, so an owner's own marking is not cleared.
        ...(invalid() ? { "aria-invalid": true } : {}),
      },
      listeners: {
        // The arrow keys of both axes, Home and End walk the radios that can take focus, and choose
        // each radio they reach: in a radio group, the choice follows focus.
        keydown: (event) => {
          const root = event.currentTarget;
          if (!isPartElement(root)) return;
          const radios = ownParts(root, "radio-group", "item", ":not([disabled])");
          const from = radios.indexOf(event.target as PartElement);
          if (from < 0) return;
          // Each target stands for one radio and chooses it as it takes focus, so the walk itself
          // is `moveFocusByKey`'s: wrapping, and leaving alone a key that would not move focus.
          const choosers = radios.map((radio) => ({
            focus: () => {
              const value = radioValue(radio);
              if (value !== undefined) select(value);
              radio.focus();
            },
          }));
          const step = {
            key: event.key,
            target: choosers[from],
            preventDefault: () => event.preventDefault?.(),
          };
          if (!moveFocusByKey(step, choosers, "vertical"))
            moveFocusByKey(step, choosers, "horizontal");
        },
      },
    }),
    getItemProps: (value, item = {}) => {
      const off = item.disabled ?? disabled();
      const own = itemIds(value, item);
      const describedBy = joinIds(item.describedBy, item.description ? own.description : undefined);
      // ARIA defines `aria-invalid` and `aria-required` on the radiogroup, not on a radio; each
      // radio carries them as well, because that is where this group has always put them.
      const marks: Record<string, WeiAttributeValue> = {
        ...(invalid() ? { "aria-invalid": true, "data-invalid": "" } : {}),
        ...(read(options.required) ? { "aria-required": true } : {}),
      };
      return {
        attributes: {
          ...semanticPart("radio-group", "item", {
            state: isSelected(value) ? "checked" : "unchecked",
            disabled: off,
          }),
          id: own.item,
          type: "radio",
          name: read(options.name) || ids().root,
          value,
          checked: isSelected(value),
          disabled: off,
          ...marks,
          ...(describedBy === undefined ? {} : { "aria-describedby": describedBy }),
        },
        listeners: {
          change: () => {
            if (!off) select(value);
          },
        },
      };
    },
    getLabelProps: (value, item = {}) => ({
      attributes: { ...semanticPart("radio-group", "label"), for: itemIds(value, item).item },
    }),
    getDescriptionProps: (value, item = {}) => ({
      attributes: {
        ...semanticPart("radio-group", "description"),
        id: itemIds(value, item).description,
      },
    }),
  };
}
