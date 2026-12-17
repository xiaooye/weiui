import {
  isPartElement,
  ownParts,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
} from "../dom";
import { nextFocusIndex } from "../focus";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller } from "./shared";

export type TabsOrientation = "horizontal" | "vertical";
/**
 * `"automatic"`: a tab is selected as soon as the keyboard moves focus to it. `"manual"`: the keys
 * only move focus, and Enter or Space selects.
 */
export type TabsActivationMode = "automatic" | "manual";

export interface TabsState {
  value: string;
}
export interface TabsOptions {
  id: string;
  defaultValue?: string;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a selection only reports the
   * value it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => string | undefined;
  /** Give an accessor when the owner can change it. @default "horizontal" */
  orientation?: TabsOrientation | (() => TabsOrientation);
  /** Whether the arrow keys wrap from the last tab to the first and back. @default true */
  loop?: boolean | (() => boolean);
  /** @default "automatic" */
  activationMode?: TabsActivationMode | (() => TabsActivationMode);
  onValueChange?: (value: string) => void;
}
/**
 * How one list of tabs is laid out and walked, for a runtime that configures the list rather than
 * the whole component. What is left out comes from the controller's options.
 */
export interface TabsListOptions {
  orientation?: TabsOrientation;
  loop?: boolean;
  activationMode?: TabsActivationMode;
}
export interface TabsController extends Controller<TabsState> {
  select(value: string): void;
  syncValue(value: string): void;
  /** Whether `value` is the tab shown: the owner's value, when it holds one. */
  isSelected(value: string): boolean;
  getRootProps(): WeiDOMProps;
  /** Arrow keys, Home and End on the list walk its tabs; see `TabsListOptions`. */
  getListProps(list?: TabsListOptions): WeiDOMProps;
  /** `list`: the options the list holding this tab was given, so that both say the same. */
  getTriggerProps(value: string, disabled?: boolean, list?: TabsListOptions): WeiDOMProps;
  getContentProps(value: string): WeiDOMProps;
}

/** An option given either as a value or as an accessor, read each time it is needed. */
function read<T extends string | boolean>(option: T | (() => T)): T {
  return typeof option === "function" ? option() : option;
}

/** A tab as the keyboard handling reads it: a part it can focus, and click to select. */
function canClick(element: PartElement): element is PartElement & { click(): void } {
  return "click" in element && typeof element.click === "function";
}

/** Where a key sends focus in a list of `count` tabs, or `undefined` for a key that is not ours. */
function targetIndex(
  key: string | undefined,
  current: number,
  count: number,
  orientation: TabsOrientation,
  loop: boolean,
): number | undefined {
  const [forward, backward] =
    orientation === "vertical" ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
  if (key === forward) return nextFocusIndex(current, count, 1, loop);
  if (key === backward) return nextFocusIndex(current, count, -1, loop);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return undefined;
}

export function createTabsController(options: TabsOptions): TabsController {
  const ids = createIds("tabs", options.id);
  const orientation = () => read(options.orientation ?? "horizontal");
  const store = createStore<TabsState>({ value: options.defaultValue ?? "" });
  const owned = () => options.value?.();
  const current = () => owned() ?? store.getState().value;
  const isSelected = (value: string) => current() === value;
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ value });
  };
  const select = (value: string) => {
    if (value === current()) return;
    if (owned() === undefined) syncValue(value);
    options.onValueChange?.(value);
  };
  return {
    ...baseController(store),
    select,
    syncValue,
    isSelected,
    getRootProps: () => ({
      attributes: { ...semanticPart("tabs", "root", { orientation: orientation() }), id: ids.root },
    }),
    getListProps: (list = {}) => {
      const listOrientation = list.orientation ?? orientation();
      return {
        attributes: {
          ...semanticPart("tabs", "list", { orientation: listOrientation }),
          role: "tablist",
          "aria-orientation": listOrientation,
        },
        listeners: {
          keydown: (event) => {
            const root = isPartElement(event.currentTarget)
              ? event.currentTarget.closest(partSelector("tabs", "root"))
              : undefined;
            if (!isPartElement(root)) return;
            // A disabled tab cannot take focus, so the keys pass over it.
            const tabs = ownParts(root, "tabs", "trigger", ":not([disabled])");
            // Only a key pressed on one of the tabs is the list's to take.
            const from = isPartElement(event.target) ? tabs.indexOf(event.target) : -1;
            if (from < 0) return;
            const loop = list.loop ?? read(options.loop ?? true);
            const to = targetIndex(event.key, from, tabs.length, listOrientation, loop);
            const tab = to === undefined || to === from ? undefined : tabs[to];
            if (tab === undefined) return;
            event.preventDefault?.();
            tab.focus();
            const activation = list.activationMode ?? read(options.activationMode ?? "automatic");
            // Selecting by a click lets the tab's own click handling, the owner's included, run.
            if (activation === "automatic" && canClick(tab)) tab.click();
          },
        },
      };
    },
    getTriggerProps: (value, disabled = false, list = {}) => {
      const selected = isSelected(value);
      return {
        attributes: {
          ...semanticPart("tabs", "trigger", {
            selected,
            disabled,
            state: selected ? "active" : "inactive",
            orientation: list.orientation ?? orientation(),
          }),
          id: ids.part("trigger", value),
          role: "tab",
          type: "button",
          disabled,
          tabindex: selected ? 0 : -1,
          "aria-selected": selected,
          "aria-controls": ids.part("content", value),
        },
        listeners: {
          click: () => {
            if (!disabled) select(value);
          },
        },
      };
    },
    getContentProps: (value) => {
      const selected = isSelected(value);
      return {
        attributes: {
          ...semanticPart("tabs", "content", { selected, state: selected ? "active" : "inactive" }),
          id: ids.part("content", value),
          role: "tabpanel",
          tabindex: 0,
          "aria-labelledby": ids.part("trigger", value),
          hidden: !selected,
        },
      };
    },
  };
}
