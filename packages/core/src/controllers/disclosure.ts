import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, prevent } from "./shared";

export interface DisclosureState {
  open: boolean;
}
export interface DisclosureOptions {
  id: string;
  component: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
export interface DisclosureController extends Controller<DisclosureState> {
  open(): void;
  close(): void;
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
}
export function createDisclosureController(options: DisclosureOptions): DisclosureController {
  const ids = createIds(options.component, options.id);
  const store = createStore<DisclosureState>({ open: options.defaultOpen ?? false });
  const syncOpen = (open: boolean) => {
    if (store.getState().open !== open) store.setState({ open });
  };
  const setOpen = (open: boolean) => {
    if (store.getState().open === open) return;
    syncOpen(open);
    options.onOpenChange?.(open);
  };
  return {
    ...baseController(store),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!store.getState().open),
    setOpen,
    syncOpen,
    getRootProps: () => ({
      attributes: semanticPart(options.component, "root", {
        state: store.getState().open ? "open" : "closed",
      }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart(options.component, "trigger", {
          state: store.getState().open ? "open" : "closed",
        }),
        id: ids.part("trigger"),
        "aria-expanded": store.getState().open,
        "aria-controls": ids.part("content"),
      },
      listeners: { click: () => setOpen(!store.getState().open) },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart(options.component, "content", {
          state: store.getState().open ? "open" : "closed",
        }),
        id: ids.part("content"),
        hidden: !store.getState().open,
      },
      listeners: {
        keydown: (event) => {
          if (event.key === "Escape") {
            prevent(event);
            setOpen(false);
          }
        },
      },
    }),
  };
}
