"use client";
import {
  PromptInputSubmit as HeadlessPromptInputSubmit,
  type PromptInputSubmitProps,
} from "../../../headless/prompt/PromptInput";
import { usePromptInputContext } from "../../../headless/prompt/PromptInput/context";
import { SendIcon, StopIcon } from "../icons";

export {
  PromptInput,
  PromptInputHint,
  type PromptInputHintProps,
  type PromptInputProps,
  type PromptInputSubmitProps,
  PromptInputTextarea,
  type PromptInputTextareaProps,
  PromptInputToolbar,
  type PromptInputToolbarProps,
  type PromptSubmitDetails,
} from "../../../headless/prompt/PromptInput";

/** Send, and Stop while a response streams: one button, its icon following its state. */
export function PromptInputSubmit({ children, ...props }: PromptInputSubmitProps) {
  const { controller } = usePromptInputContext("PromptInputSubmit");
  const stopping = controller.getSubmitState() === "streaming";
  return (
    <HeadlessPromptInputSubmit {...props}>
      {children ?? (stopping ? <StopIcon /> : <SendIcon />)}
    </HeadlessPromptInputSubmit>
  );
}
