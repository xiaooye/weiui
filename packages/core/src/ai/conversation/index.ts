/*
 * Group A (Conversation, docs/design/ai-components.md §6): MessageList, Message, StreamingText
 * with its incremental Markdown parser, and CodeBlock. Re-exported from `@weiui/core/ai`.
 */
export {
  type CodeBlockController,
  type CodeBlockCopyState,
  type CodeBlockMetrics,
  type CodeBlockOptions,
  type CodeBlockState,
  type CodeLine,
  type CodeToken,
  createCodeBlockController,
  type HighlightToken,
} from "./code-block";
export {
  type Block,
  type BlockKind,
  type BlockquoteBlock,
  type BreakNode,
  type CitationNode,
  type CodeFenceBlock,
  type CodeNode,
  type EmphasisNode,
  fenceCode,
  type HeadingBlock,
  type ImageNode,
  type ImageTextNode,
  type InlineBase,
  type InlineNode,
  type LinkNode,
  type ListBlock,
  type ListItem,
  type MarkdownSettings,
  type ParagraphBlock,
  parseMarkdown,
  type StrikeNode,
  type StrongNode,
  type TableAlign,
  type TableBlock,
  type TableCell,
  type TableRow,
  type TextNode,
  type ThematicBreakBlock,
  tableCellAlign,
  tightItemInlines,
} from "./markdown";
export {
  createMessageController,
  type MessageController,
  type MessageOptions,
  type MessageState,
  messagePartKeys,
} from "./message";
export {
  applyScrollInstruction,
  createMessageListController,
  type MessageListController,
  type MessageListOptions,
  type MessageListState,
  type ScrollInstruction,
  type ScrollMetrics,
  scrollMetricsOf,
} from "./message-list";
export {
  createStreamingTextController,
  type StreamingTextController,
  type StreamingTextOptions,
  type StreamingTextState,
} from "./streaming-text";
