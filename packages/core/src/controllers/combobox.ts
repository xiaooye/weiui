import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createHiddenFormControl } from "../form";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { SelectOptions, SelectState } from "./select";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface ComboboxState extends SelectState {
  inputValue: string;
}
export interface ComboboxOptions extends SelectOptions {
  defaultInputValue?: string;
  onInputValueChange?: (value: string) => void;
}
export interface ComboboxController extends Controller<ComboboxState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  open(): void;
  close(): void;
  syncOpen(open: boolean): void;
  select(value: string): void;
  syncValue(value: string): void;
  setInputValue(value: string): void;
  syncInputValue(value: string): void;
  highlight(index: number): void;
  getRootProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  getHiddenInputProps(name?: string, required?: boolean, disabled?: boolean): WeiDOMProps;
}
export function createComboboxController(options: ComboboxOptions): ComboboxController {
  const ids = createIds("combobox", options.id);
  const collection = createCollection();
  const store = createStore<ComboboxState>({
    open: false,
    value: options.defaultValue ?? "",
    inputValue: options.defaultInputValue ?? "",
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
  const highlight = (highlightedIndex: number) =>
    store.setState({ ...store.getState(), highlightedIndex });
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };
  const syncInputValue = (inputValue: string) => {
    if (inputValue !== store.getState().inputValue)
      store.setState({ ...store.getState(), inputValue });
  };
  const setInputValue = (inputValue: string) => {
    syncInputValue(inputValue);
    syncOpen(true);
    store.setState({ ...store.getState(), highlightedIndex: -1 });
    options.onInputValueChange?.(inputValue);
    options.onOpenChange?.(true);
  };
  const select = (value: string) => {
    const item = collection.items.find((entry) => entry.value === value);
    const inputValue = item?.label ?? store.getState().inputValue;
    const changed = value !== store.getState().value;
    syncValue(value);
    syncInputValue(inputValue);
    syncOpen(false);
    if (changed) options.onValueChange?.(value);
    options.onInputValueChange?.(inputValue);
    options.onOpenChange?.(false);
  };
  const move = (direction: 1 | -1) =>
    highlight(collection.nextEnabled(store.getState().highlightedIndex, direction));
  const keydown = (event: WeiUIEvent) => {
    if (keyIs(event, "ArrowDown")) {
      prevent(event);
      setOpen(true);
      move(1);
    } else if (keyIs(event, "ArrowUp")) {
      prevent(event);
      setOpen(true);
      move(-1);
    } else if (keyIs(event, "Enter")) {
      const item = collection.items[store.getState().highlightedIndex];
      if (item && !item.disabled) {
        prevent(event);
        select(item.value);
      }
    } else if (keyIs(event, "Escape")) {
      prevent(event);
      setOpen(false);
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
    setInputValue,
    syncInputValue,
    highlight,
    getRootProps: () => ({
      attributes: semanticPart("combobox", "root", {
        state: store.getState().open ? "open" : "closed",
      }),
    }),
    getInputProps: () => ({
      attributes: {
        ...semanticPart("combobox", "input", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("input"),
        role: "combobox",
        autocomplete: "off",
        "aria-autocomplete": "list",
        "aria-expanded": store.getState().open,
        "aria-controls": ids.part("content"),
        "aria-activedescendant":
          store.getState().highlightedIndex >= 0
            ? ids.part("item", store.getState().highlightedIndex)
            : undefined,
        value: store.getState().inputValue,
      },
      listeners: { keydown },
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("combobox", "trigger", {
          state: store.getState().open ? "open" : "closed",
        }),
        type: "button",
        "aria-label": "Toggle options",
      },
      listeners: { click: () => setOpen(!store.getState().open) },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("combobox", "content", {
          state: store.getState().open ? "open" : "closed",
        }),
        id: ids.part("content"),
        role: "listbox",
        hidden: !store.getState().open,
      },
    }),
    getItemProps: (index) => {
      const item = collection.items[index];
      const disabled = item?.disabled ?? false;
      const selected = item?.value === store.getState().value;
      const highlighted = index === store.getState().highlightedIndex;
      return {
        attributes: {
          ...semanticPart("combobox", "item", { disabled, selected, highlighted }),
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
        component: "combobox",
        name,
        value: store.getState().value,
        required,
        disabled,
      }),
  };
}
