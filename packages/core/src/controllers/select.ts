import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createHiddenFormControl } from "../form";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface SelectState extends DisclosureState {
  value: string;
  highlightedIndex: number;
}
export interface SelectOptions {
  id: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
}
export interface SelectController extends Controller<SelectState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  open(): void;
  close(): void;
  syncOpen(open: boolean): void;
  select(value: string): void;
  syncValue(value: string): void;
  highlight(index: number): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  getHiddenInputProps(name?: string, required?: boolean, disabled?: boolean): WeiDOMProps;
}
export function createSelectController(options: SelectOptions): SelectController {
  const ids = createIds("select", options.id);
  const collection = createCollection();
  const store = createStore<SelectState>({
    open: false,
    value: options.defaultValue ?? "",
    highlightedIndex: -1,
  });
  const syncOpen = (open: boolean) =>
    store.setState({
      ...store.getState(),
      open,
      highlightedIndex: open ? store.getState().highlightedIndex : -1,
    });
  const setOpen = (open: boolean) => {
    if (open === store.getState().open) return;
    syncOpen(open);
    options.onOpenChange?.(open);
  };
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };
  const highlight = (highlightedIndex: number) =>
    store.setState({ ...store.getState(), highlightedIndex });
  const move = (direction: 1 | -1) =>
    highlight(collection.nextEnabled(store.getState().highlightedIndex, direction));
  const select = (value: string) => {
    const changed = value !== store.getState().value;
    syncValue(value);
    syncOpen(false);
    if (changed) options.onValueChange?.(value);
    options.onOpenChange?.(false);
  };
  const keydown = (event: WeiUIEvent) => {
    if (keyIs(event, "ArrowDown")) {
      prevent(event);
      if (!store.getState().open) setOpen(true);
      move(1);
    } else if (keyIs(event, "ArrowUp")) {
      prevent(event);
      if (!store.getState().open) setOpen(true);
      move(-1);
    } else if (keyIs(event, "Enter", " ") && store.getState().open) {
      prevent(event);
      const item = collection.items[store.getState().highlightedIndex];
      if (item && !item.disabled) select(item.value);
    } else if (keyIs(event, "Escape")) {
      prevent(event);
      setOpen(false);
    } else if (event.key?.length === 1) {
      const found = collection.findByPrefix(event.key, store.getState().highlightedIndex);
      if (found >= 0) highlight(found);
    }
  };
  return {
    ...baseController(store),
    collection,
    setItems: (items) => collection.setItems(items),
    open: () => setOpen(true),
    close: () => setOpen(false),
    syncOpen,
    select,
    syncValue,
    highlight,
    getRootProps: () => ({
      attributes: semanticPart("select", "root", {
        state: store.getState().open ? "open" : "closed",
      }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("select", "trigger", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("trigger"),
        role: "combobox",
        type: "button",
        "aria-expanded": store.getState().open,
        "aria-controls": ids.part("content"),
        "aria-haspopup": "listbox",
      },
      listeners: { click: () => setOpen(!store.getState().open), keydown },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("select", "content", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("content"),
        role: "listbox",
        hidden: !store.getState().open,
        "aria-labelledby": ids.part("trigger"),
      },
      listeners: { keydown },
    }),
    getItemProps: (index) => {
      const item = collection.items[index];
      const disabled = item?.disabled ?? false;
      const selected = item?.value === store.getState().value;
      const highlighted = index === store.getState().highlightedIndex;
      return {
        attributes: {
          ...semanticPart("select", "item", { selected, highlighted, disabled }),
          id: ids.part("item", index),
          role: "option",
          "aria-selected": selected,
          "aria-disabled": disabled || undefined,
        },
        listeners: {
          pointermove: () => {
            if (!disabled) highlight(index);
          },
          click: () => {
            if (item && !disabled) select(item.value);
          },
        },
      };
    },
    getHiddenInputProps: (name, required = false, disabled = false) =>
      createHiddenFormControl({
        component: "select",
        name,
        value: store.getState().value,
        required,
        disabled,
      }),
  };
}
