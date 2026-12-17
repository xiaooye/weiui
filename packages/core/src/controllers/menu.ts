import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface MenuState extends DisclosureState {
  highlightedIndex: number;
}
export interface MenuOptions {
  id: string;
  loop?: boolean;
  onOpenChange?: (open: boolean) => void;
}
export interface MenuController extends Controller<MenuState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  open(): void;
  close(): void;
  syncOpen(open: boolean): void;
  highlight(index: number): void;
  move(direction: 1 | -1): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
}
export function createMenuController(options: MenuOptions): MenuController {
  const ids = createIds("menu", options.id);
  const collection = createCollection();
  const store = createStore<MenuState>({ open: false, highlightedIndex: -1 });
  const syncOpen = (open: boolean) =>
    store.setState({ open, highlightedIndex: open ? store.getState().highlightedIndex : -1 });
  const setOpen = (open: boolean) => {
    if (open === store.getState().open) return;
    syncOpen(open);
    options.onOpenChange?.(open);
  };
  const move = (direction: 1 | -1) => {
    const index = collection.nextEnabled(store.getState().highlightedIndex, direction);
    store.setState({ ...store.getState(), highlightedIndex: index });
  };
  const keydown = (event: WeiUIEvent) => {
    if (keyIs(event, "ArrowDown")) {
      prevent(event);
      move(1);
    } else if (keyIs(event, "ArrowUp")) {
      prevent(event);
      move(-1);
    } else if (keyIs(event, "Home")) {
      prevent(event);
      store.setState({ ...store.getState(), highlightedIndex: collection.nextEnabled(-1, 1) });
    } else if (keyIs(event, "End")) {
      prevent(event);
      store.setState({ ...store.getState(), highlightedIndex: collection.nextEnabled(0, -1) });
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
    highlight: (highlightedIndex) => store.setState({ ...store.getState(), highlightedIndex }),
    move,
    getRootProps: () => ({
      attributes: semanticPart("menu", "root", {
        state: store.getState().open ? "open" : "closed",
      }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("menu", "trigger", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("trigger"),
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": store.getState().open,
        "aria-controls": ids.part("content"),
      },
      listeners: {
        click: () => setOpen(!store.getState().open),
        keydown: (event) => {
          if (keyIs(event, "ArrowDown", "ArrowUp")) {
            prevent(event);
            setOpen(true);
            move(event.key === "ArrowDown" ? 1 : -1);
          }
        },
      },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("menu", "content", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("content"),
        role: "menu",
        "aria-labelledby": ids.part("trigger"),
        hidden: !store.getState().open,
        tabindex: -1,
      },
      listeners: { keydown },
    }),
    getItemProps: (index) => {
      const item = collection.items[index];
      const disabled = item?.disabled ?? false;
      const highlighted = store.getState().highlightedIndex === index;
      return {
        attributes: {
          ...semanticPart("menu", "item", { disabled, highlighted }),
          id: ids.part("item", index),
          role: "menuitem",
          tabindex: highlighted ? 0 : -1,
          "aria-disabled": disabled || undefined,
        },
        listeners: {
          pointermove: () => {
            if (!disabled) store.setState({ ...store.getState(), highlightedIndex: index });
          },
          click: () => {
            if (!disabled) setOpen(false);
          },
        },
      };
    },
  };
}
