import { createDialogController, type DialogController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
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
  useOwnerHeldDiagnostics("Dialog", options, [["open", "onOpenChange"]]);
  const text = useLocalizedOptions("dialog");
  const [controller] = useCoreController(() =>
    createDialogController({
      ...text,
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
