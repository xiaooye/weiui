import {
  createDialogController,
  type DialogController,
  type DisclosureController,
  type WeiUIEvent,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseDialogOptions {
  /** The dialog's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the dialog holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the dialog is modal. @default true */
  modal?: boolean;
}

/**
 * Core's dialog, bound to the calling component: the component renders again when the dialog
 * changes, and the controller always reads the options of the latest render.
 */
export function useDialog(options: UseDialogOptions): DialogController {
  const generatedId = useId("dialog");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createDialogController({
      id: options.id ?? generatedId,
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      modal: () => latest.current.modal ?? true,
      // The content is rendered only while open.
      closedContent: "unmounted",
      // React carries a nested dialog's keys up through its own tree, portal or not: an Escape
      // the inner dialog closed on reaches this one's content too, already handled.
      ignoreHandledEscape: true,
      // Every press outside is reported from the page, by `useOutsidePress`.
      outsideInteraction: "reported",
    }),
  );
  return controller;
}

/**
 * The owner's `onEscapeKeyDown`, in the form Core asks it. The owner is handed a KeyboardEvent of
 * its own, as this prop always has been; preventing it keeps the content open. The key event
 * itself is then marked handled, so that a dialog this one is nested in leaves it alone too.
 */
export function askOnEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): ((event: WeiUIEvent) => void) | undefined {
  if (onEscapeKeyDown === undefined) return undefined;
  return (event) => {
    const asked = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    onEscapeKeyDown(asked);
    if (asked.defaultPrevented) event.preventDefault?.();
  };
}

/**
 * Watches the page, while `active`, for a press outside the content, and reports each one to
 * Core, which decides whether it closes. The owner's `onInteractOutside` is handed a cancelable
 * event of its own, as this prop always has been: preventing it keeps the content open.
 */
export function useOutsidePress(
  contentRef: RefObject<HTMLElement | null>,
  controller: DisclosureController,
  active: boolean,
  onInteractOutside?: (event: MouseEvent) => void,
): void {
  const ask = useLatest(onInteractOutside);
  useEffect(() => {
    if (!active) return;
    function press(event: MouseEvent) {
      const content = contentRef.current;
      if (!content || (event.target instanceof Node && content.contains(event.target))) return;
      const outside = new Event("interactoutside", { cancelable: true });
      Object.defineProperty(outside, "target", { value: event.target });
      // The prop's type says MouseEvent; what it has always been given is this stand-in.
      controller.interactOutside(outside, () => ask.current?.(outside as unknown as MouseEvent));
    }
    document.addEventListener("mousedown", press);
    return () => document.removeEventListener("mousedown", press);
  }, [contentRef, controller, active, ask]);
}
