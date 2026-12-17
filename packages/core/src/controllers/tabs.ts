import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller } from "./shared";

export interface TabsState {
  value: string;
}
export interface TabsOptions {
  id: string;
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  onValueChange?: (value: string) => void;
}
export interface TabsController extends Controller<TabsState> {
  select(value: string): void;
  syncValue(value: string): void;
  getRootProps(): WeiDOMProps;
  getListProps(): WeiDOMProps;
  getTriggerProps(value: string, disabled?: boolean): WeiDOMProps;
  getContentProps(value: string): WeiDOMProps;
}
export function createTabsController(options: TabsOptions): TabsController {
  const ids = createIds("tabs", options.id);
  const orientation = options.orientation ?? "horizontal";
  const store = createStore<TabsState>({ value: options.defaultValue ?? "" });
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ value });
  };
  const select = (value: string) => {
    if (value === store.getState().value) return;
    syncValue(value);
    options.onValueChange?.(value);
  };
  return {
    ...baseController(store),
    select,
    syncValue,
    getRootProps: () => ({
      attributes: { ...semanticPart("tabs", "root", { orientation }), id: ids.root },
    }),
    getListProps: () => ({
      attributes: {
        ...semanticPart("tabs", "list", { orientation }),
        role: "tablist",
        "aria-orientation": orientation,
      },
    }),
    getTriggerProps: (value, disabled = false) => {
      const selected = store.getState().value === value;
      return {
        attributes: {
          ...semanticPart("tabs", "trigger", {
            selected,
            disabled,
            state: selected ? "active" : "inactive",
            orientation,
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
      const selected = store.getState().value === value;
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
