import {
  createDrawerController,
  createSwipeDismissController,
  type DrawerAnchor,
  type DrawerController,
  type DrawerDragFrom,
  type DrawerPlace,
  type DrawerSide,
  type DrawerSnap,
  type RoomSize,
  type SwipeDismissController,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { readDirection } from "../../utils/page";

export interface UseDrawerOptions {
  /** The drawer's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the drawer holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Edge the drawer slides in from; `start` and `end` follow the writing direction. @default "right" */
  side?: DrawerSide;
  /**
   * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up to a
   * strip at the top of the page. It opens at the first. @default as tall as what it holds
   */
  /** Where it stands instead while the window is wide: at a side, or in the middle as a dialog. */
  wide?: DrawerPlace;
  /** What it stands by with `wide="anchor"`, whatever opened it: an element, its ID, a function. */
  anchor?: DrawerAnchor | null;
  /** The side of it the drawer is on. @default "bottom" */
  anchorSide?: "top" | "bottom" | "start" | "end";
  /** Where it lines up along that side. @default "end" */
  anchorAlign?: "start" | "center" | "end";
  /** Whether Escape and the phone's way back go one step back first. @default true */
  backOnDismiss?: boolean;
  /** Whether something in it would be lost: it then stays open, and tells `onDismissBlocked`. */
  dirty?: boolean | (() => boolean);
  onDismissBlocked?: () => void;
  /** From which width of the window on it is wide. @default "sm" */
  wideFrom?: RoomSize;
  snapPoints?: readonly DrawerSnap[];
  /** Which of `snapPoints` it stops at, when the owner holds the state. */
  snap?: DrawerSnap;
  /**
   * Called with the one a finger or its handle takes it to, and with the first as it closes from
   * another: it opens there again.
   */
  onSnapChange?: (snap: DrawerSnap) => void;
  /**
   * What a finger pulls it by: a bottom drawer's handle and the bar of its title alone, or whatever
   * in it does not scroll that way as well. @default "anywhere"
   */
  dragFrom?: DrawerDragFrom;
  /**
   * Whether it is modal: the page behind is inert and does not scroll, and focus stays inside.
   * Not modal, the page behind stays usable. @default true
   */
  modal?: boolean;
}

/**
 * Core's drawer, bound to the calling component: the component renders again when the drawer
 * changes — a drag included — and the controller always reads the options of the latest render.
 */
export function useDrawer(options: UseDrawerOptions): DrawerController {
  const generatedId = useId("drawer");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Drawer", options, [["open", "onOpenChange"]]);
  const text = useLocalizedOptions("dialog");
  const [controller] = useCoreController(() =>
    createDrawerController({
      ...text,
      id: options.id ?? generatedId,
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      side: () => latest.current.side ?? "right",
      wide: () => latest.current.wide,
      anchor: () => latest.current.anchor,
      anchorSide: () => latest.current.anchorSide,
      anchorAlign: () => latest.current.anchorAlign,
      backOnDismiss: () => latest.current.backOnDismiss ?? true,
      dirty: () => latest.current.dirty,
      onDismissBlocked: () => latest.current.onDismissBlocked?.(),
      wideFrom: () => latest.current.wideFrom,
      snapPoints: () => latest.current.snapPoints,
      snap: () => latest.current.snap,
      onSnapChange: (snap) => latest.current.onSnapChange?.(snap),
      dragFrom: () => latest.current.dragFrom ?? "anywhere",
      modal: () => latest.current.modal ?? true,
      direction: readDirection,
      // The content is rendered only while open, and through its exit animation.
      closedContent: "unmounted",
      // As a dialog's: see `useDialog`.
      ignoreHandledEscape: true,
      outsideInteraction: "reported",
    }),
  );
  return controller;
}

export interface UseSwipeDismissOptions {
  side: DrawerSide;
  onDismiss: () => void;
  enabled?: boolean;
}

/** Core's swipe-to-dismiss on its own, bound to the calling component. */
export function useSwipeDismiss(options: UseSwipeDismissOptions): SwipeDismissController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createSwipeDismissController({
      side: () => latest.current.side,
      enabled: () => latest.current.enabled ?? true,
      onDismiss: () => latest.current.onDismiss(),
      direction: readDirection,
    }),
  );
  return controller;
}
