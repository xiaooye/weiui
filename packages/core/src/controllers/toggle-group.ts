import { isPartElement, ownParts, semanticPart, type WeiDOMProps } from "../dom";
import { moveFocusByKey } from "../focus";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, live } from "./shared";

export type ToggleGroupType = "single" | "multiple";
export type ToggleGroupOrientation = "horizontal" | "vertical";
/**
 * A toggle group's value as its owner holds it: one value in `single` mode (`""` while none is
 * pressed), the list of pressed values in `multiple` mode. Either shape is read in either mode.
 */
export type ToggleGroupValue = string | readonly string[];
export interface ToggleGroupState {
  /** The pressed items' values, in the order they were pressed. */
  value: readonly string[];
}
export interface ToggleGroupOptions {
  id: string;
  /** How many items may be pressed at once. Give an accessor when the owner can change its mind. */
  type?: ToggleGroupType | (() => ToggleGroupType);
  /** The value at first: one value or a list, either mode. */
  defaultValue?: ToggleGroupValue;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a toggle only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => ToggleGroupValue | undefined;
  /** Called with the value a toggle asks for, in the shape of the mode: a string in `single`, a list in `multiple`. */
  onValueChange?: (value: ToggleGroupValue) => void;
  /**
   * Whether the last pressed item can be let go of. When not, one stays pressed once one is:
   * pressing it again changes nothing. (`required` is another matter: its form's check.)
   * @default true
   */
  deselectable?: boolean | (() => boolean);
  /** Disables every item, and every toggle. */
  disabled?: boolean | (() => boolean);
  /** Which arrow keys walk the items. @default "horizontal" */
  orientation?: ToggleGroupOrientation | (() => ToggleGroupOrientation);
  /** The group's accessible name. */
  label?: string | (() => string | undefined);
  /**
   * The value of the first item, in the order the owner renders them. While nothing is pressed,
   * that item is the group's one stop in the Tab order.
   */
  firstItem?: () => string | undefined;
  /**
   * Reads the writing direction an element is laid out in. Right to left, ArrowLeft moves to the
   * next item and ArrowRight to the previous. @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface ToggleGroupController extends Controller<ToggleGroupState> {
  toggle(value: string): void;
  isPressed(value: string): boolean;
  /** The value in the shape of the mode: one value (`""` for none) in `single`, the list in `multiple`. */
  getValue(): ToggleGroupValue;
  /** The pressed items' values, whatever the mode: what a form submits. */
  getPressed(): readonly string[];
  syncValue(value: ToggleGroupValue): void;
  getRootProps(): WeiDOMProps;
  getItemProps(value: string, disabled?: boolean): WeiDOMProps;
}

/** A value of either shape as the list of pressed values (`""` is none). */
function listOf(value: ToggleGroupValue | undefined): readonly string[] | undefined {
  if (value === undefined) return undefined;
  return typeof value === "string" ? (value === "" ? [] : [value]) : [...value];
}

export function createToggleGroupController(options: ToggleGroupOptions): ToggleGroupController {
  const ids = createIds("toggle-group", options.id);
  const type = () => live(options.type) ?? "single";
  const orientation = () => live(options.orientation) ?? "horizontal";
  const disabled = () => live(options.disabled) ?? false;
  const store = createStore<ToggleGroupState>({ value: listOf(options.defaultValue) ?? [] });
  // The same list while the owner's value says the same: a runtime watching it (a form anchor's
  // effect) sees no change where there is none, and does not run again on every render.
  let ownedList: readonly string[] | undefined;
  const owned = () => {
    const next = listOf(options.value?.());
    if (
      next === undefined ||
      ownedList === undefined ||
      next.length !== ownedList.length ||
      next.some((entry, at) => entry !== ownedList?.[at])
    )
      ownedList = next;
    return ownedList;
  };
  const pressed = () => owned() ?? store.getState().value;
  const isPressed = (value: string) => pressed().includes(value);
  const syncValue = (value: ToggleGroupValue) => store.setState({ value: listOf(value) ?? [] });
  /** The list in the shape of the mode. */
  const shaped = (list: readonly string[]): ToggleGroupValue =>
    type() === "single" ? (list[0] ?? "") : list;
  const toggle = (value: string) => {
    if (disabled()) return;
    const held = owned();
    const before = held ?? store.getState().value;
    const next = before.includes(value)
      ? type() === "single"
        ? []
        : before.filter((entry) => entry !== value)
      : type() === "single"
        ? [value]
        : [...before, value];
    if (next.length === 0 && !(live(options.deselectable) ?? true)) return;
    if (held === undefined) store.setState({ value: next });
    options.onValueChange?.(shaped(next));
  };
  // One item stands in the Tab order for the whole group: the first pressed, else the first one.
  const tabStop = () => pressed()[0] ?? options.firstItem?.();
  return {
    ...baseController(store),
    toggle,
    isPressed,
    getValue: () => shaped(pressed()),
    getPressed: pressed,
    syncValue,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("toggle-group", "root", {
          orientation: orientation(),
          disabled: disabled(),
        }),
        id: ids.root,
        // A group of buttons, not a fieldset: nothing in it is a form field.
        role: "group",
        "aria-label": live(options.label),
      },
      listeners: {
        // The arrow keys of the group's orientation, Home and End walk the items that can take
        // focus. Focus moves alone: pressing stays the user's to do.
        keydown: (event) => {
          const root = event.currentTarget;
          if (isPartElement(root))
            moveFocusByKey(event, ownParts(root, "toggle-group", "item", ":not([disabled])"), {
              orientation: orientation(),
              direction: options.direction?.(root) ?? "ltr",
            });
        },
      },
    }),
    getItemProps: (value, itemDisabled = false) => {
      const on = isPressed(value);
      const off = itemDisabled || disabled();
      return {
        attributes: {
          ...semanticPart("toggle-group", "item", { state: on ? "on" : "off", disabled: off }),
          type: "button",
          disabled: off,
          "aria-pressed": on,
          // The stylesheet's mark for a pressed item.
          ...(on ? { "data-active": "" } : {}),
          tabindex: tabStop() === value ? 0 : -1,
        },
        listeners: {
          click: () => {
            if (!off) toggle(value);
          },
        },
      };
    },
  };
}
