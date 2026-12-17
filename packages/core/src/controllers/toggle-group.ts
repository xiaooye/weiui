import { isPartElement, ownParts, semanticPart, type WeiDOMProps } from "../dom";
import { moveFocusByKey } from "../focus";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller } from "./shared";

export type ToggleGroupType = "single" | "multiple";
export type ToggleGroupOrientation = "horizontal" | "vertical";
export interface ToggleGroupState {
  /** The pressed items' values, in the order they were pressed. */
  value: readonly string[];
}
export interface ToggleGroupOptions {
  id: string;
  /** How many items may be pressed at once. Give an accessor when the owner can change its mind. */
  type?: ToggleGroupType | (() => ToggleGroupType);
  defaultValue?: readonly string[];
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a toggle only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => readonly string[] | undefined;
  onValueChange?: (value: readonly string[]) => void;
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
}
export interface ToggleGroupController extends Controller<ToggleGroupState> {
  toggle(value: string): void;
  isPressed(value: string): boolean;
  syncValue(value: readonly string[]): void;
  getRootProps(): WeiDOMProps;
  getItemProps(value: string, disabled?: boolean): WeiDOMProps;
}

/** An option the owner may give as a value or, when it can change, as an accessor. */
function read<Value extends string | boolean>(
  option: Value | (() => Value | undefined) | undefined,
): Value | undefined {
  return typeof option === "function" ? option() : option;
}

export function createToggleGroupController(options: ToggleGroupOptions): ToggleGroupController {
  const ids = createIds("toggle-group", options.id);
  const type = () => read(options.type) ?? "single";
  const orientation = () => read(options.orientation) ?? "horizontal";
  const disabled = () => read(options.disabled) ?? false;
  const store = createStore<ToggleGroupState>({ value: [...(options.defaultValue ?? [])] });
  const owned = () => options.value?.();
  const pressed = () => owned() ?? store.getState().value;
  const isPressed = (value: string) => pressed().includes(value);
  const syncValue = (value: readonly string[]) => store.setState({ value: [...value] });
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
    if (held === undefined) store.setState({ value: next });
    options.onValueChange?.(next);
  };
  // One item stands in the Tab order for the whole group: the first pressed, else the first one.
  const tabStop = () => pressed()[0] ?? options.firstItem?.();
  return {
    ...baseController(store),
    toggle,
    isPressed,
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
        "aria-label": read(options.label),
      },
      listeners: {
        // The arrow keys of the group's orientation, Home and End walk the items that can take
        // focus. Focus moves alone: pressing stays the user's to do.
        keydown: (event) => {
          const root = event.currentTarget;
          if (isPartElement(root))
            moveFocusByKey(
              event,
              ownParts(root, "toggle-group", "item", ":not([disabled])"),
              orientation(),
            );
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
