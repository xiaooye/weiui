/*
 * `@weiui/vue/ai`: the AI interface components, styled by `@weiui/css/ai.css`, and `AiProvider`.
 * Each is generated from its blueprint in Core (`packages/vue/scripts/generate.ts`); this list of
 * exports is not. See docs/design/ai-components.md.
 */
export { AiProvider } from "./binding/provider";
export { CitationMarker, CitationSource, CitationSources, Citations } from "./Citations";
export {
  CodeBlock,
  CodeBlockCode,
  CodeBlockCopy,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockWrap,
} from "./CodeBlock";
export {
  Confirmation,
  ConfirmationActions,
  ConfirmationApprove,
  ConfirmationDeny,
  ConfirmationDescription,
  ConfirmationDetails,
  ConfirmationEdit,
  ConfirmationEditor,
  ConfirmationResult,
  ConfirmationTitle,
} from "./Confirmation";
export {
  Message,
  MessageActions,
  MessageAuthor,
  MessageAvatar,
  MessageBody,
  MessageStatus,
  MessageTime,
} from "./Message";
export { MessageFeedback, MessageFeedbackReasons } from "./MessageFeedback";
export { MessageList } from "./MessageList";
export {
  PromptAttachment,
  PromptAttachmentError,
  PromptAttachmentName,
  PromptAttachmentProgress,
  PromptAttachmentRemove,
  PromptAttachmentRetry,
  PromptAttachments,
  PromptAttachmentsDropOverlay,
  PromptAttachmentsList,
  PromptAttachmentsPick,
  PromptAttachmentsRejections,
} from "./PromptAttachments";
export {
  PromptInput,
  PromptInputHint,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "./PromptInput";
export { PromptSuggestion, PromptSuggestions } from "./PromptSuggestions";
export {
  PromptTrigger,
  PromptTriggerEmpty,
  PromptTriggerItem,
  PromptTriggerPopup,
} from "./PromptTrigger";
export { Reasoning, ReasoningContent, ReasoningTrigger } from "./Reasoning";
export {
  ResponseError,
  ResponseErrorDetails,
  ResponseErrorRetry,
} from "./ResponseError";
export { SourceCard } from "./SourceCard";
export { StreamingText } from "./StreamingText";
export { TaskList, TaskListItem } from "./TaskList";
export {
  ToolCall,
  ToolCallApproval,
  ToolCallContent,
  ToolCallInput,
  ToolCallOutput,
  ToolCallStatus,
  ToolCallTrigger,
} from "./ToolCall";
export { UsageMeter } from "./UsageMeter";
export { WorkingStatus } from "./WorkingStatus";
