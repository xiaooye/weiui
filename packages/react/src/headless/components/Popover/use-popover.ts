import {
  createPopoverController,
  focusOrigin,
  notePresses,
  type PopoverController,
  returnFocus,
} from "@weiui/core";
import { type RefObject, useEffect, useRef } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { getFirstFocusable } from "../../utils/focus";

export interface UsePopoverOptions {
  /** The popover's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the popover holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Whether focus is kept inside the open content. @default false */
  modal?: boolean;
  /** Whether it stays open while something it is not in scrolls. @default false */
  stickyOnScroll?: boolean;
}

/**
 * Core's popover, bound to the calling component: the component renders again when the popover
 * changes, and the controller always reads the options of the latest render.
 */
export function usePopover(options: UsePopoverOptions = {}): PopoverController {
  const generatedId = useId("popover");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Popover", options, [["open", "onOpenChange"]]);
  const text = useLocalizedOptions("popover");
  const [controller] = useCoreController(() =>
    createPopoverController({
      ...text,
      id: options.id ?? generatedId,
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      modal: () => latest.current.modal ?? false,
      stickyOnScroll: () => latest.current.stickyOnScroll ?? false,
      // The content is rendered only while open.
      closedContent: "unmounted",
      // React carries a nested overlay's keys up through its own tree, portal or not: an Escape
      // an inner popover or dialog closed on reaches this one's content too, already handled.
      ignoreHandledEscape: true,
    }),
  );
  return controller;
}

/**
 * Watches the page, while `active`, for a scroll of anything the content is not in, and reports
 * each one to Core, which decides whether it closes the popover.
 */
export function useScrollOutside(
  contentRef: RefObject<HTMLElement | null>,
  controller: PopoverController,
  active: boolean,
): void {
  useEffect(() => {
    if (!active) return;
    function scrolled(event: Event) {
      if (event.target instanceof Node && contentRef.current?.contains(event.target)) return;
      controller.scrollOutside();
    }
    // Scroll events do not bubble: only a listener that captures hears every scroller's.
    document.addEventListener("scroll", scrolled, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", scrolled, { capture: true });
  }, [contentRef, controller, active]);
}

/**
 * Moves focus into the content as it opens (to its first focusable element), and back to where it
 * was as it closes. Each move is announced first with a cancelable event of its own: preventing
 * it leaves focus where it is.
 */
export function usePopoverFocus(
  contentRef: RefObject<HTMLElement | null>,
  open: boolean,
  onOpenAutoFocus?: (event: Event) => void,
  onCloseAutoFocus?: (event: Event) => void,
): void {
  // Read when focus moves, not as a reason to move it: an owner's inline callback is new on every
  // render, and must not pull focus back into the content each time.
  const ask = useLatest({ onOpenAutoFocus, onCloseAutoFocus });
  const previousFocusRef = useRef<HTMLElement | SVGElement | null>(null);
  /** The content as it opened: gone from `contentRef` once it closes. */
  const shownRef = useRef<HTMLElement | null>(null);
  // The press that opens it comes before it opens: heard from the start (Core's `notePresses`).
  useEffect(() => notePresses(), []);
  useEffect(() => {
    if (open) {
      shownRef.current = contentRef.current;
      previousFocusRef.current = focusOrigin(contentRef.current);
      const opened = new Event("openautofocus", { cancelable: true });
      ask.current.onOpenAutoFocus?.(opened);
      if (opened.defaultPrevented) return;
      const first = contentRef.current && getFirstFocusable(contentRef.current);
      first?.focus();
    } else if (previousFocusRef.current) {
      const closed = new Event("closeautofocus", { cancelable: true });
      ask.current.onCloseAutoFocus?.(closed);
      // Core decides, also whether a press outside has taken focus elsewhere for good.
      if (!closed.defaultPrevented) returnFocus(shownRef.current, previousFocusRef.current, false);
      previousFocusRef.current = null;
    }
  }, [contentRef, open, ask]);
}
