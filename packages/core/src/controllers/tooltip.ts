import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import { baseController, type Controller } from "./shared";

export interface TooltipState extends DisclosureState {}
export interface TooltipOptions {
  id: string;
  delay?: number;
  onOpenChange?: (open: boolean) => void;
}
export interface TooltipController extends Controller<TooltipState> {
  open(): void;
  close(): void;
  syncOpen(open: boolean): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
}
export function createTooltipController(options: TooltipOptions): TooltipController {
  const ids = createIds("tooltip", options.id);
  const store = createStore<TooltipState>({ open: false });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const syncOpen = (open: boolean) => {
    if (store.getState().open !== open) store.setState({ open });
  };
  const setOpen = (open: boolean) => {
    if (store.getState().open === open) return;
    syncOpen(open);
    options.onOpenChange?.(open);
  };
  const open = () => {
    if ((options.delay ?? 0) > 0) timer = setTimeout(() => setOpen(true), options.delay);
    else setOpen(true);
  };
  const close = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    setOpen(false);
  };
  return {
    ...baseController(store),
    open,
    close,
    syncOpen,
    getRootProps: () => ({
      attributes: semanticPart("tooltip", "root", {
        state: store.getState().open ? "open" : "closed",
      }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("tooltip", "trigger", { state: store.getState().open ? "open" : "closed" }),
        "aria-describedby": store.getState().open ? ids.part("content") : undefined,
      },
      listeners: {
        pointerenter: open,
        pointerleave: close,
        focus: open,
        blur: close,
        keydown: (event) => {
          if (event.key === "Escape") close();
        },
      },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("tooltip", "content", { state: store.getState().open ? "open" : "closed" }),
        id: ids.part("content"),
        role: "tooltip",
        hidden: !store.getState().open,
      },
    }),
  };
}
