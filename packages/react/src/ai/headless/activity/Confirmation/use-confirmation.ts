import { partSelector } from "@weiui/core";
import {
  type ConfirmationController,
  type ConfirmationStatus,
  createConfirmationController,
} from "@weiui/core/ai";
import { type RefObject, useEffect, useRef } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useFocusTrap } from "../../../../headless/hooks/use-focus-trap";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions, useIsomorphicLayoutEffect } from "../shared";

export interface UseConfirmationOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  title: string;
  description?: string;
  /** Whether the action cannot be undone. @default false */
  destructive?: boolean;
  /** The owner's: the choice once it has acted on it. */
  status: ConfirmationStatus;
  /** Whether the action's arguments are still arriving: Approve waits for them. @default false */
  streaming?: boolean;
  onApprove: () => void;
  onDeny: () => void;
  /** Without it there is no Edit button. */
  onEdit?: () => void;
  /** @default "Approve" */
  approveLabel?: string;
  /** @default "Deny" */
  denyLabel?: string;
  /** @default "Edit" */
  editLabel?: string;
  /** @default "inline" */
  presentation?: "inline" | "dialog";
  /** Whether focus moves to it when it appears; a dialog always takes it. @default false */
  focusOnAppear?: boolean;
  /** The button focus goes to; "approve" is ignored when destructive. @default "deny" */
  initialFocus?: "deny" | "approve";
  /** Whether it announces itself and the decision. @default true */
  announce?: boolean;
}

export interface UseConfirmationResult {
  controller: ConfirmationController;
  /** Goes on the root element: focus is found and moved inside it. */
  rootRef: RefObject<HTMLDivElement | null>;
}

const part = (name: string) => partSelector("confirmation", name);

/**
 * Core's confirmation, bound to the calling component: it says "Approval needed" once mounted,
 * focuses the safe choice when it should, keeps Tab inside a dialog, and moves focus to the result
 * when the decision removes the button that had it.
 */
export function useConfirmation(options: UseConfirmationOptions): UseConfirmationResult {
  const generatedId = useId("confirmation");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [controller] = useCoreController(() =>
    createConfirmationController({
      ...ai,
      id: options.id ?? generatedId,
      title: () => latest.current.title,
      description: () => latest.current.description,
      destructive: () => latest.current.destructive ?? false,
      status: () => latest.current.status,
      streaming: () => latest.current.streaming ?? false,
      onApprove: () => latest.current.onApprove(),
      onDeny: () => latest.current.onDeny(),
      onEdit: options.onEdit === undefined ? undefined : () => latest.current.onEdit?.(),
      approveLabel: () => latest.current.approveLabel,
      denyLabel: () => latest.current.denyLabel,
      editLabel: () => latest.current.editLabel,
      presentation: () => latest.current.presentation ?? "inline",
      focusOnAppear: () => latest.current.focusOnAppear ?? false,
      initialFocus: () => latest.current.initialFocus ?? "deny",
      announce: () => latest.current.announce ?? true,
    }),
  );

  // Once, on mount: say it, and take focus only when asked to (a dialog always is).
  useEffect(() => {
    controller.appear();
    if (!controller.shouldFocusOnAppear()) return;
    const button = rootRef.current?.querySelector<HTMLElement>(part(controller.getInitialFocus()));
    button?.focus();
  }, [controller]);

  useIsomorphicLayoutEffect(() => {
    if (controller.syncStatus(options.status) !== "result") return;
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    // Only when focus was lost with its button, never taken from somewhere the user went.
    if (active != null && active !== root?.ownerDocument.body && !root?.contains(active)) return;
    root?.querySelector<HTMLElement>(part("result"))?.focus();
  }, [controller, options.status]);

  useFocusTrap(rootRef, controller.isDialog());
  return { controller, rootRef };
}
