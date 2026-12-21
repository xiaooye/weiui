// Generated from packages/core/src/blueprint by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated aa22bec8751a85c9
/*
 * `@weiui/elements/ai`: WeiUI's AI components on plain HTML. Importing registers nothing: call
 * the `define…()` of each element a page uses, or `defineAllAi()`.
 */
export { connectAiStrings } from "../runtime/ai-strings.js";

import { defineCitations } from "./citations.js";
import { defineCodeBlock } from "./code-block.js";
import { defineConfirmation } from "./confirmation.js";
import { defineMessage } from "./message.js";
import { defineMessageFeedback } from "./message-feedback.js";
import { defineMessageList } from "./message-list.js";
import { definePromptAttachments } from "./prompt-attachments.js";
import { definePromptInput } from "./prompt-input.js";
import { definePromptSuggestions } from "./prompt-suggestions.js";
import { definePromptTrigger } from "./prompt-trigger.js";
import { defineReasoning } from "./reasoning.js";
import { defineResponseError } from "./response-error.js";
import { defineSourceCard } from "./source-card.js";
import { defineStreamingText } from "./streaming-text.js";
import { defineTaskList } from "./task-list.js";
import { defineToolCall } from "./tool-call.js";
import { defineUsageMeter } from "./usage-meter.js";
import { defineWorkingStatus } from "./working-status.js";

export * from "./citations.js";
export * from "./code-block.js";
export * from "./confirmation.js";
export * from "./message.js";
export * from "./message-feedback.js";
export * from "./message-list.js";
export * from "./prompt-attachments.js";
export * from "./prompt-input.js";
export * from "./prompt-suggestions.js";
export * from "./prompt-trigger.js";
export * from "./reasoning.js";
export * from "./response-error.js";
export * from "./source-card.js";
export * from "./streaming-text.js";
export * from "./task-list.js";
export * from "./tool-call.js";
export * from "./usage-meter.js";
export * from "./working-status.js";

/** Every element's tag, by the component it is, in the order `defineAllAi()` registers them. */
export const aiElementTags = {
  Citations: "wui-citations",
  CodeBlock: "wui-code-block",
  Confirmation: "wui-confirmation",
  Message: "wui-message",
  MessageFeedback: "wui-message-feedback",
  MessageList: "wui-message-list",
  PromptAttachments: "wui-prompt-attachments",
  PromptInput: "wui-prompt-input",
  PromptSuggestions: "wui-prompt-suggestions",
  PromptTrigger: "wui-prompt-trigger",
  Reasoning: "wui-reasoning",
  ResponseError: "wui-response-error",
  SourceCard: "wui-source-card",
  StreamingText: "wui-streaming-text",
  TaskList: "wui-task-list",
  ToolCall: "wui-tool-call",
  UsageMeter: "wui-usage-meter",
  WorkingStatus: "wui-working-status",
} as const;

/** Registers every element; safe to call more than once, and beside the single `define…()`s. */
export function defineAllAi(): void {
  defineCitations();
  defineCodeBlock();
  defineConfirmation();
  defineMessage();
  defineMessageFeedback();
  defineMessageList();
  definePromptAttachments();
  definePromptInput();
  definePromptSuggestions();
  definePromptTrigger();
  defineReasoning();
  defineResponseError();
  defineSourceCard();
  defineStreamingText();
  defineTaskList();
  defineToolCall();
  defineUsageMeter();
  defineWorkingStatus();
}
