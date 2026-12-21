/**
 * `@weiui/react/ai`: the AI interface components, styled by `@weiui/css/ai.css`, and `AiProvider`.
 * The unstyled layer is `@weiui/react/ai/headless`. See docs/design/ai-components.md.
 */

export type { PromptSubmitDetails } from "@weiui/core/ai";
export * from "./ai/components/Citations";
export * from "./ai/components/CodeBlock";
export * from "./ai/components/Confirmation";
export * from "./ai/components/Message";
export * from "./ai/components/MessageFeedback";
export * from "./ai/components/MessageList";
export * from "./ai/components/PromptAttachments";
export * from "./ai/components/PromptInput";
export * from "./ai/components/PromptSuggestions";
export * from "./ai/components/PromptTrigger";
export * from "./ai/components/Reasoning";
export * from "./ai/components/ResponseError";
export * from "./ai/components/SourceCard";
export * from "./ai/components/StreamingText";
export * from "./ai/components/TaskList";
export * from "./ai/components/ToolCall";
export * from "./ai/components/UsageMeter";
export * from "./ai/components/WorkingStatus";
// A stream driven with `append` (`useStreamingText`) has no blueprint: its view is the headless one,
// styled by ai.css as every part is.
export {
  type StreamingTextSlots,
  StreamingTextView,
  type StreamingTextViewProps,
} from "./ai/headless/conversation/StreamingText";
export * from "./ai/headless/shared";
