import { isPartElement, ownParts, semanticPart, type WeiDOMProps } from "../dom";
import { moveFocusByKey } from "../focus";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, live } from "./shared";

export type AccordionType = "single" | "multiple";
export interface AccordionState {
  expanded: ReadonlySet<string>;
}
export interface AccordionOptions {
  id: string;
  /** How many items may be open at once. Give an accessor when the owner can change its mind. */
  type?: AccordionType | (() => AccordionType);
  defaultValue?: readonly string[];
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a toggle only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => readonly string[] | undefined;
  onValueChange?: (value: readonly string[]) => void;
  /**
   * How a closed panel is kept out of reach. `"hidden"` (the default) sets the `hidden` attribute:
   * it needs no stylesheet, and cannot animate. `"inert"` leaves the panel rendered and `inert`,
   * for a stylesheet that collapses it from `data-state` and so can animate it.
   */
  closedContent?: "hidden" | "inert";
}
export interface AccordionController extends Controller<AccordionState> {
  toggle(value: string): void;
  isExpanded(value: string): boolean;
  /**
   * Opens or closes the item of `value` as a press on its header would, if it is not so already
   * (added 2026-12-17): an item whose `open` its owner sets. Nothing while `open` is nothing.
   */
  setItemOpen(value: string, open: boolean | undefined): void;
  syncValue(value: readonly string[]): void;
  getRootProps(): WeiDOMProps;
  getItemProps(value: string, disabled?: boolean): WeiDOMProps;
  getTriggerProps(value: string, disabled?: boolean): WeiDOMProps;
  getContentProps(value: string): WeiDOMProps;
}
export function createAccordionController(options: AccordionOptions): AccordionController {
  const ids = createIds("accordion", options.id);
  const type = (): AccordionType => live(options.type ?? "single");
  const store = createStore<AccordionState>({ expanded: new Set(options.defaultValue ?? []) });
  const owned = () => options.value?.();
  const isExpanded = (value: string) =>
    owned()?.includes(value) ?? store.getState().expanded.has(value);
  const syncValue = (value: readonly string[]) =>
    store.setState({ expanded: new Set(type() === "single" ? value.slice(-1) : value) });
  const toggle = (value: string) => {
    const held = owned();
    const next = new Set(held ?? store.getState().expanded);
    if (next.has(value)) next.delete(value);
    else {
      if (type() === "single") next.clear();
      next.add(value);
    }
    if (held === undefined) store.setState({ expanded: next });
    options.onValueChange?.([...next]);
  };
  const state = (value: string) => (isExpanded(value) ? "open" : "closed");
  return {
    ...baseController(store),
    toggle,
    isExpanded,
    setItemOpen: (value, open) => {
      if (open !== undefined && open !== isExpanded(value)) toggle(value);
    },
    syncValue,
    getRootProps: () => ({
      attributes: { ...semanticPart("accordion", "root"), id: ids.root },
      listeners: {
        // Arrow keys, Home and End walk the headers that can take focus.
        keydown: (event) => {
          const root = event.currentTarget;
          if (isPartElement(root))
            moveFocusByKey(event, ownParts(root, "accordion", "trigger", ":not([disabled])"));
        },
      },
    }),
    getItemProps: (value, disabled = false) => ({
      attributes: semanticPart("accordion", "item", { state: state(value), disabled }),
    }),
    getTriggerProps: (value, disabled = false) => ({
      attributes: {
        ...semanticPart("accordion", "trigger", { state: state(value), disabled }),
        id: ids.part("trigger", value),
        type: "button",
        disabled,
        "aria-expanded": isExpanded(value),
        "aria-controls": ids.part("content", value),
      },
      listeners: {
        click: () => {
          if (!disabled) toggle(value);
        },
      },
    }),
    getContentProps: (value) => ({
      attributes: {
        ...semanticPart("accordion", "content", { state: state(value) }),
        id: ids.part("content", value),
        role: "region",
        "aria-labelledby": ids.part("trigger", value),
        // Inert while closed, and hidden from assistive technology by name too: Firefox keeps an
        // inert region, named, among the page's landmarks.
        ...(options.closedContent === "inert"
          ? { inert: !isExpanded(value), "aria-hidden": isExpanded(value) ? undefined : "true" }
          : { hidden: !isExpanded(value) }),
      },
    }),
  };
}
