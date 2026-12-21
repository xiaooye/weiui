import {
  type ConfirmationController,
  type ConfirmationStatus,
  createConfirmationController,
} from "@weiui/core/ai";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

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

/** Core's confirmation, bound to the calling component, speaking through the nearest `AiProvider`. */
export function useConfirmation(options: UseConfirmationOptions): ConfirmationController {
  const generatedId = useId("confirmation");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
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
  return controller;
}
