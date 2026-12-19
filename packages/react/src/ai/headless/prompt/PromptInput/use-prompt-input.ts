import {
  createPromptInputController,
  type PromptAttachmentsController,
  type PromptInputController,
  type PromptSubmitDetails,
  type PromptTriggerController,
} from "@weiui/core/ai";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { usePromptAiOptions } from "../shared";

export interface UsePromptInputOptions {
  /** The base of the parts' IDs. Generated when absent. */
  id?: string;
  /** The text, when the owner holds it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The textarea's accessible name. @default "Message" */
  label?: string;
  /**
   * Sends the text. Answer `false` to veto the send, and nothing is cleared; a promise that
   * rejects or resolves to `false` gives the text back to a textarea that is still empty. Without
   * one, a send is done at once, as a form without a handler's is.
   */
  onSubmit?: (value: string, details: PromptSubmitDetails) => unknown;
  /** Stop was pressed while a response streams. */
  onStop?: () => void;
  /** A response is streaming: the button is Stop, and Enter explains rather than sends. */
  streaming?: boolean;
  /** Enter sends even while a response streams. @default false */
  submitWhileStreaming?: boolean;
  /** @default "enter" */
  submitKey?: "enter" | "mod-enter";
  /** Files are attached: a prompt with no text may be sent. @default false */
  attached?: boolean;
  /** Uploads are still running: sending waits. @default false */
  attachmentsPending?: boolean;
  /** @default 1 */
  minRows?: number;
  /** @default 8 */
  maxRows?: number;
  maxLength?: number;
  /** The draft stays readable and focusable; nothing is typed or sent. @default false */
  disabled?: boolean;
  /** @default true */
  clearOnSubmit?: boolean;
  /**
   * The attachments around the prompt: the form takes dropped files, the textarea pasted ones,
   * sending waits for their uploads, and they go with the text (cleared once sent).
   */
  attachments?: PromptAttachmentsController;
  /** The prompt trigger around the prompt: its textarea opens the command and mention lists. */
  trigger?: PromptTriggerController;
}

/** Core's prompt input, bound to the calling component, speaking through the nearest `AiProvider`. */
export function usePromptInput(options: UsePromptInputOptions): PromptInputController {
  const generatedId = useId("prompt-input");
  const ai = usePromptAiOptions();
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("PromptInput", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createPromptInputController({
      ...ai,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      label: () => latest.current.label,
      onSubmit: (value, details) => latest.current.onSubmit?.(value, details),
      onStop: () => latest.current.onStop?.(),
      streaming: () => latest.current.streaming ?? false,
      submitWhileStreaming: () => latest.current.submitWhileStreaming ?? false,
      submitKey: () => latest.current.submitKey ?? "enter",
      attached: () => latest.current.attached,
      attachmentsPending: () => latest.current.attachmentsPending,
      minRows: () => latest.current.minRows ?? 1,
      maxRows: () => latest.current.maxRows ?? 8,
      maxLength: () => latest.current.maxLength,
      disabled: () => latest.current.disabled ?? false,
      clearOnSubmit: () => latest.current.clearOnSubmit ?? true,
      attachments: () => latest.current.attachments,
      trigger: () => latest.current.trigger,
    }),
  );
  return controller;
}
