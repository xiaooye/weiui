/*
 * Group B (Prompt input, docs/design/ai-components.md §7, §12.2): its controllers, re-exported from
 * `@weiui/core/ai`.
 */
export { isComposingKey } from "../../controllers/shared";
export {
  createPromptAttachmentsController,
  filesOf,
  formatFileSize,
  isTextWithImages,
  type PromptAttachmentsController,
  type PromptAttachmentsOptions,
  type PromptAttachmentsState,
} from "./attachments";
export { type CaretMeasure, caretRect } from "./caret";
export {
  createPromptInputController,
  editText,
  type PromptEdit,
  type PromptInputController,
  type PromptInputOptions,
  type PromptInputState,
  type PromptSelection,
  type PromptSubmitDetails,
  type PromptSubmitState,
  supportsFieldSizing,
  writeEdit,
} from "./prompt-input";
export {
  createPromptSuggestionsController,
  type PromptSuggestionAction,
  type PromptSuggestionsController,
  type PromptSuggestionsOptions,
  type PromptSuggestionsState,
} from "./suggestions";
export {
  createPromptTriggerController,
  findTriggerToken,
  type PromptTriggerController,
  type PromptTriggerDefinition,
  type PromptTriggerItem,
  type PromptTriggerOptions,
  type PromptTriggerState,
  TRIGGER_ANNOUNCE_DELAY,
} from "./trigger";
