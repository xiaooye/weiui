import type { CollectionItem } from "@weiui/core";
import {
  createMessageFeedbackController,
  type FeedbackValue,
  type MessageFeedbackController,
  type MessageFeedbackSubmission,
} from "@weiui/core/ai";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseMessageFeedbackOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The value, when the owner holds it (`null`: none). */
  value?: FeedbackValue;
  /** @default null */
  defaultValue?: FeedbackValue;
  onValueChange?: (value: FeedbackValue) => void;
  /** Ready-made reasons to choose from. */
  reasons?: readonly CollectionItem[];
  /** Which value asks for a reason. @default "down" */
  askReasonFor?: "down" | "both" | "none";
  /** Whether the form has a comment field. @default true */
  comment?: boolean;
  onSubmit?: (submission: MessageFeedbackSubmission) => void;
}

/** Core's feedback buttons and reason form, bound to the calling component. */
export function useMessageFeedback(options: UseMessageFeedbackOptions): MessageFeedbackController {
  const generatedId = useId("message-feedback");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  useOwnerHeldDiagnostics("MessageFeedback", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createMessageFeedbackController({
      ...ai,
      id: options.id ?? generatedId,
      value: () => latest.current.value,
      defaultValue: options.defaultValue,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      reasons: () => latest.current.reasons,
      askReasonFor: () => latest.current.askReasonFor ?? "down",
      comment: () => latest.current.comment ?? true,
      onSubmit: (submission) => latest.current.onSubmit?.(submission),
    }),
  );
  return controller;
}
