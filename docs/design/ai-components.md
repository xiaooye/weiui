# AI interface components: interface specification

Status: ready to build, 2026-12-17. Scope: ROADMAP N. Three engineers build groups A, B and C in
parallel from this document once step zero (§12.1) has landed. Where this document is silent, follow
the existing controllers (`dialog.ts`, `menu.ts`, `toast.ts`, `textarea.ts`, `file-upload.ts`). Where
it is explicit, it wins over habit.

Contents: 1 Decisions · 2 Data model · 3 Streaming contract · 4 Announcements · 5 Naming ·
6 Group A: Conversation · 7 Group B: Prompt input · 8 Group C: Agent activity · 9 Motion ·
10 Strings · 11 Security · 12 Files and step zero · 13 Acceptance · 14 Sources

Conventions every controller here follows (the same ones the existing controllers use):

| Rule                                                                                                              | Example                                     |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Factory `create<Name>Controller(options)` returns `Controller<State>` plus actions and `get<Part>Props()`         | `createMessageListController({ id, … })`    |
| Parts are marked with `semanticPart(component, part, { state })`: `data-wui-component`, `data-part`, `data-state` | `data-wui-component="tool-call"`            |
| A boolean `data-*` is present and empty, or absent                                                                | `data-streaming=""`                         |
| An option that can change is `Live<T>`                                                                            | `streaming: Live<boolean>`                  |
| Owner-held state in Core: `x?: () => T \| undefined`, `defaultX?: T`, `onXChange?: (x: T) => void`                | `open`, `defaultOpen`, `onOpenChange`       |
| The page is measured by the binding; Core gets numbers and returns an instruction (as `TextareaController.fit`)   | `resized(metrics) → ScrollInstruction`      |
| Time goes through `Scheduler` (default `pageTimers`); reduced motion through `reducedMotion?: () => boolean`      | as `createToastController`                  |
| No browser global at import; DOM touched only inside a call the binding makes                                     | `caretRect(textarea)` reads the DOM on call |

Options every AI controller accepts, in addition to its own (listed once here, not repeated):

| Option          | Type                       | Default                                |
| --------------- | -------------------------- | -------------------------------------- |
| `strings`       | `Live<Partial<AiStrings>>` | `{}` (English defaults, §10)           |
| `locale`        | `Live<string>`             | `"en"`                                 |
| `announcer`     | `Announcer \| undefined`   | none: the controller announces nothing |
| `scheduler`     | `Scheduler`                | `pageTimers`                           |
| `reducedMotion` | `() => boolean`            | `() => false`                          |

## 1. Decisions

| #   | Decision                                                                                                                                                                | Reason                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| D1  | Components are presentational. They take the plain shapes of §2; no SDK types, no network, no model calls.                                                              | Mapping an SDK's message to §2 is a few lines in the consumer's code; WeiUI never follows SDK releases.                       |
| D2  | Markdown is parsed by Core into a node tree; runtimes create elements from it. Nothing reaches `innerHTML`.                                                             | XSS is excluded by construction, not by sanitizer configuration.                                                              |
| D3  | Streaming input is a delta: `append(delta)`. `setText(full)` is accepted and becomes `append` when `full` starts with the current text.                                 | SDK hooks hand over either deltas or the accumulated text; both cost O(delta).                                                |
| D4  | A Markdown block, once closed, is frozen: the same object for the rest of the stream. Only the open block at the end changes.                                           | Runtimes memoize by identity; selection, find-in-page and the screen reader's cursor stay put.                                |
| D5  | Core coalesces stream updates to at most one notification per frame (`frame` option).                                                                                   | Every runtime renders at the same cadence; chunks arrive faster than frames.                                                  |
| D6  | The message list is `role="log"` with `aria-live="off"`. All speech goes through one announcer (two hidden live regions rendered at load).                              | A live log reads streamed text chunk by chunk (NVDA, reported); `aria-busy` deferral is not reliable across readers [S3][S6]. |
| D7  | Default announce mode is `"status"`: "Responding", then "Response complete". `"sentences"` and `"complete"` are opt-in.                                                 | The two tested implementations announce status only [S5][S6]; sentence batching is untested by anyone we can cite.            |
| D8  | The scroller is `flex-direction: column-reverse` with one child that holds the messages in reading order.                                                               | First paint (server-rendered, before JS) is at the newest message; history prepends without a jump in every engine.           |
| D9  | Message-list keyboard is the APG feed's (Page Down/Up, Ctrl+End/Home) on a `log` of `article`s.                                                                         | An established pattern for a growing list of articles [S2].                                                                   |
| D10 | The prompt textarea stays a `textbox`. Slash/mention lists attach with `aria-controls`, `aria-activedescendant`, `aria-autocomplete="list"`, `aria-haspopup="listbox"`. | HTML-ARIA allows no `combobox` role on `textarea`; `textbox` supports these attributes [S1][S7].                              |
| D11 | Send and Stop are one `button` element with two states.                                                                                                                 | Focus is not lost when streaming starts or ends.                                                                              |
| D12 | Never send during IME composition: ignore Enter when `isComposing` or `keyCode === 229`, and between `compositionstart` and `compositionend`.                           | Safari fires `compositionend` before the committing `keydown`; only 229 catches it [S4].                                      |
| D13 | Typing is never disabled while a response streams; sending is blocked unless `submitWhileStreaming`.                                                                    | Disabling a textarea drops focus and hides the draft from assistive technology.                                               |
| D14 | No syntax highlighter in Core. `CodeBlock` takes a `highlight` function that returns tokens, not HTML.                                                                  | Core keeps zero runtime dependencies (ROADMAP Q); tokens keep D2.                                                             |
| D15 | Confirmation is inline by default (`role="region"`), dialog opt-in. The safe choice takes first focus; nothing auto-dismisses.                                          | Inline does not steal focus mid-typing; a destructive approval must never be one stray Enter away.                            |
| D16 | Images in model Markdown render as text by default (`allowImage` opt-in).                                                                                               | A rendered image URL is a known exfiltration channel for injected prompts [S9].                                               |
| D17 | Groups never import one another. They meet only through step zero (§12.1) and render slots.                                                                             | Parallel build without coordination.                                                                                          |
| D18 | Core subpath `@weiui/core/ai`, not `@weiui/core/controllers`; CSS bundle `@weiui/css/ai.css`, not in `weiui.css`.                                                       | Existing size budgets stay as they are; apps without chat pay nothing.                                                        |
| D19 | AI CSS selects only on `[data-wui-component][data-part]` and `data-*` state, no classes.                                                                                | Every runtime (Vue, Svelte, Elements) is styled by rendering Core's attributes.                                               |
| D20 | This round builds Core, React (headless and styled) and CSS. Vue, Svelte and Elements follow under ROADMAP D on the same Core and scenarios.                            | The scenarios (§13) make the later runtimes a binding job only.                                                               |
| D21 | Every built-in string lives in one table (§10), keyed, with `Intl` for numbers and plurals.                                                                             | ROADMAP Q: strings are today scattered across four controllers.                                                               |

### 1.1 New controller or composition

| Component         | Core                                | Built from                                                                                                                                                                                                    |
| ----------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Announcer         | `createAnnouncer` (step zero)       | new                                                                                                                                                                                                           |
| MessageList       | `createMessageListController`       | new                                                                                                                                                                                                           |
| Message           | `createMessageController`           | new                                                                                                                                                                                                           |
| StreamingText     | `createStreamingTextController`     | new, plus the incremental Markdown parser                                                                                                                                                                     |
| CodeBlock         | `createCodeBlockController`         | new                                                                                                                                                                                                           |
| PromptInput       | `createPromptInputController`       | `createTextareaController` (autosize, maxLength)                                                                                                                                                              |
| PromptAttachments | `createPromptAttachmentsController` | `createFileUploadController` (accept, size, count limits; rejections)                                                                                                                                         |
| PromptTrigger     | `createPromptTriggerController`     | `stepListboxHighlight`, `createItemMatcher`, `labelContains`, `CollectionItem`, `computeFloatingPosition`. Not `createComboboxController`: the input is a token inside a multi-line text, not the whole value |
| PromptSuggestions | `createPromptSuggestionsController` | new (small)                                                                                                                                                                                                   |
| ToolCall          | `createToolCallController`          | `createDisclosureController` (`component: "tool-call"`)                                                                                                                                                       |
| Reasoning         | `createReasoningController`         | `createDisclosureController` (`component: "reasoning"`)                                                                                                                                                       |
| Citations         | `createCitationsController`         | `createTooltipController` for each preview                                                                                                                                                                    |
| Confirmation      | `createConfirmationController`      | `createDialogController` when `presentation: "dialog"`                                                                                                                                                        |
| TaskList          | `createTaskListController`          | new                                                                                                                                                                                                           |
| UsageMeter        | `createUsageMeterController`        | new (Core has no progress controller)                                                                                                                                                                         |
| MessageFeedback   | `createMessageFeedbackController`   | new                                                                                                                                                                                                           |
| SourceCard        | `createSourceCardController`        | new                                                                                                                                                                                                           |
| ResponseError     | `createResponseErrorController`     | `createDisclosureController` for details                                                                                                                                                                      |
| WorkingStatus     | `createWorkingStatusController`     | new                                                                                                                                                                                                           |

## 2. Data model (step zero: `packages/core/src/ai/model.ts`)

```ts
export type MessageRole = "user" | "assistant" | "system" | "tool";
export type MessageStatus = "pending" | "streaming" | "complete" | "error" | "stopped";
export type PartState = "streaming" | "complete";

export interface Message {
  id: string; // required, unique in the list
  role: MessageRole; // required
  parts: readonly MessagePart[]; // required, may be empty while pending
  status?: MessageStatus; // default "complete"
  author?: { name?: string; avatarUrl?: string };
  createdAt?: string; // ISO 8601, rendered in <time datetime>
  error?: { message: string; retryable?: boolean };
  metadata?: Readonly<Record<string, unknown>>; // carried, never read
}

export type MessagePart =
  TextPart | ReasoningPart | ToolCallPart | ToolResultPart | FilePart | SourcePart | DataPart;

export interface TextPart {
  type: "text";
  text: string; // Markdown for assistant, literal for user (StreamingText `markdown`)
  state?: PartState; // default "complete"
  citations?: readonly CitationRef[];
}
/** A marker in `text`, after UTF-16 offset `end` (default: end of the part). */
export interface CitationRef {
  sourceId: string;
  end?: number;
}

export interface ReasoningPart {
  type: "reasoning";
  text: string;
  state?: PartState;
  redacted?: boolean; // some reasoning withheld by the provider
  startedAt?: number; // epoch ms
  durationMs?: number; // known once complete
}

export type ToolCallStatus =
  "pending" | "running" | "awaiting-approval" | "succeeded" | "failed" | "denied";
export interface ToolCallPart {
  type: "tool-call";
  toolCallId: string; // required
  name: string; // required, machine name
  title?: string; // human name, shown instead of `name`
  status: ToolCallStatus; // required
  input?: unknown;
  inputSummary?: string; // one line; Core derives one from `input` when absent
  output?: unknown;
  error?: string;
}
/** For SDKs that send results apart from calls; `pairToolResults` folds it into its call. */
export interface ToolResultPart {
  type: "tool-result";
  toolCallId: string;
  output?: unknown;
  error?: string;
}

export interface FilePart {
  type: "file";
  mediaType: string;
  name?: string;
  url?: string;
  size?: number;
}

export interface SourcePart {
  type: "source";
  sourceId: string; // required
  kind?: "web" | "file" | "artifact"; // default "web"
  url?: string;
  title?: string; // one of url/title required
  snippet?: string;
  mediaType?: string;
}

export interface DataPart {
  type: "data";
  name: string;
  id?: string;
  data: unknown;
}

export type AttachmentStatus = "pending" | "uploading" | "done" | "error";
export interface PromptAttachment {
  id: string;
  name: string;
  size: number;
  mediaType: string;
  status: AttachmentStatus;
  progress?: number /* 0–100 */;
  error?: string;
  file?: unknown;
}

export type TaskStatus = "pending" | "in-progress" | "done" | "failed";
export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  detail?: string;
  children?: readonly Task[];
}

/** Source numbers for one message: SourceParts in order, then cited ids with no SourcePart. */
export function numberSources(message: Message): ReadonlyMap<string, number>;
/** Parts with each ToolResultPart folded into its ToolCallPart (status from `error`). */
export function pairToolResults(parts: readonly MessagePart[]): readonly MessagePart[];
```

Mapping (illustrative; the adapter is the consumer's):

| SDK shape                                                           | §2                                                                                                                                                                                         |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vercel AI SDK `UIMessage` `text` / `reasoning` (`state: "done"`)    | `TextPart` / `ReasoningPart`, `"done"` → `"complete"`                                                                                                                                      |
| Vercel `tool-<name>` / `dynamic-tool`                               | `ToolCallPart`; `input-streaming` → pending, `input-available` → running, approval requested → awaiting-approval, `output-available` → succeeded, `output-error` → failed, denied → denied |
| Vercel `source-url` / `source-document` / `file` / `data-<name>`    | `SourcePart` (web / file) / `FilePart` / `DataPart`; `step-start` dropped                                                                                                                  |
| Vercel chat `status` (`submitted`/`streaming`/`ready`/`error`)      | last assistant `Message.status`: pending / streaming / complete / error; after `stop()`, stopped                                                                                           |
| Anthropic `text` (+ `citations`), `thinking`, `redacted_thinking`   | `TextPart` (+ `CitationRef` at the block's end, `SourcePart` per cited document/URL), `ReasoningPart`, `ReasoningPart { redacted: true }`                                                  |
| Anthropic `tool_use` / `tool_result` (`is_error`)                   | `ToolCallPart` / `ToolResultPart` (`error`)                                                                                                                                                |
| OpenAI Responses `output_text` + `url_citation` annotations         | `TextPart` + `CitationRef { end: end_index }` (converted to UTF-16 if needed) + `SourcePart`                                                                                               |
| OpenAI `reasoning` summary, `function_call`, `function_call_output` | `ReasoningPart`, `ToolCallPart` (`input` = parsed `arguments`), `ToolResultPart`                                                                                                           |

## 3. Streaming contract

| Topic       | Contract                                                                                                                                                                                                    |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feeding     | `append(delta)`; `setText(full)` → `append(full.slice(current.length))` when `full.startsWith(current)`, else a full re-parse (regenerate, edit). React's `StreamingText` takes `text` and calls `setText`. |
| Coalescing  | Updates within one frame produce one `subscribe` notification. `frame` option, default: `requestAnimationFrame` looked up at call time, else `scheduler(cb, 16)`.                                           |
| Model       | `getBlocks(): readonly Block[]`. Each block: `key` (`"b0"`, `"b1"`… by position), `kind`, `stable`. A `stable` block is `===` to itself in every later `getBlocks()`. Only the last block may be unstable.  |
| Rendering   | Runtimes key blocks by `key` and skip re-rendering a stable block (React `memo` on identity). A code block streams line by line: closed lines are stable, only the last line changes.                       |
| Caret       | Part `caret`, `aria-hidden`, rendered after the last inline node of the last block, only while `streaming`.                                                                                                 |
| End         | `syncStreaming(false)` closes every block: unresolved markers become literal text (CommonMark result), the caret goes.                                                                                      |
| Determinism | Parsing is pure: the server and the client produce the same blocks from the same text (no hydration mismatch).                                                                                              |

Supported Markdown: paragraphs, ATX headings, emphasis, strong, strikethrough, inline code, fenced code, blockquote, ordered and unordered lists (nested), GFM tables, thematic break, links, autolinks, hard breaks. Not supported (rendered as text): raw HTML, indented code, footnotes, math, setext headings, reference links. Images: §11.

Incomplete syntax in the open block. Principle: never show a character that may still become syntax; never output a link before its URL is complete and checked; a character once shown only changes style, never position.

| Open-block tail                                                                   | Shown meanwhile                                                                  | Then                                                      |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Fence opened, not closed                                                          | code block with `data-state="streaming"`; language label once the info line ends | closed code block                                         |
| Fence info line not yet ended (` ```py `)                                         | nothing for this block                                                           | code block                                                |
| Line starting `\|` before the delimiter row                                       | held (not shown)                                                                 | table if the next line is a delimiter row, else paragraph |
| Table rows after the delimiter                                                    | complete rows; the row in progress held                                          | row                                                       |
| `[text](partial-url`                                                              | `text` as a link part with `data-pending`, no `href`                             | link if the URL passes §11, else text                     |
| `[text` without `]`                                                               | `text`, bracket hidden                                                           | link, or literal `[text` at the end                       |
| Unclosed `**`, `*`, `_`, `~~`, `` ` ``                                            | styled as if closed                                                              | final                                                     |
| Lone trailing `*`, `_`, `~`, `` ` ``; `#` before a space; `-`, `1.` at line start | hidden                                                                           | resolved                                                  |
| `<tag>`                                                                           | text as typed                                                                    | text                                                      |

## 4. Announcements

### 4.1 Announcer (step zero: `packages/core/src/ai/announcer.ts`)

```ts
export type AnnounceMode = "status" | "sentences" | "complete";
export interface AnnounceOptions {
  priority?: "polite" | "assertive"; // default "polite"
  kind?: "content" | "status"; // default "status"; within one flush, content is spoken first
}
export interface AnnouncerState {
  polite: string;
  assertive: string;
}
export interface Announcer extends Controller<AnnouncerState> {
  announce(text: string, options?: AnnounceOptions): void;
  clear(): void;
  getPoliteProps(): WeiDOMProps; // part "polite": role="status", aria-live="polite", aria-atomic="true"
  getAssertiveProps(): WeiDOMProps; // part "assertive": role="alert"
}
export function createAnnouncer(options?: {
  scheduler?: Scheduler;
  clearAfter?: number;
}): Announcer;
```

Rules: `data-wui-component="announcer"`; both regions are rendered empty at load, on the server too (a region created at announce time misses its first message). Announcements made in the same tick are joined with a space (content before status) and written 100 ms after the region is emptied, so the same text twice is spoken twice. Regions empty themselves after `clearAfter` (7000 ms) so a reader browsing later finds no stale text. Hidden with the existing `sr-only` styles.

Who renders it: React `AiProvider` (step zero) creates one announcer and renders its regions where it is placed. `MessageList` renders an `AiProvider` itself when none is above it. A component that wants to announce and finds no announcer reports WUI208 and stays silent.

### 4.2 What is said, and when

Only assistant messages are announced. A message the user sent, and messages loaded as history, never are.

| Event (source)                               | `"status"` (default)              | `"sentences"`                         | `"complete"`                          | Priority  |
| -------------------------------------------- | --------------------------------- | ------------------------------------- | ------------------------------------- | --------- |
| status → `streaming` (Message)               | "Responding"                      | "Responding"                          | "Responding"                          | polite    |
| text in flight (StreamingText)               | —                                 | completed sentences, batched (4.3)    | —                                     | polite    |
| status → `complete` (StreamingText, Message) | "Response complete"               | rest of the text, "Response complete" | whole plain text, "Response complete" | polite    |
| status → `stopped` (Message)                 | "Response stopped"                | same                                  | same                                  | polite    |
| status → `error` (Message)                   | "Response failed: {reason}"       | same                                  | same                                  | assertive |
| message arrives already complete (Message)   | "Response complete"               | its text, "Response complete"         | its text, "Response complete"         | polite    |
| history prepended (MessageList)              | "{count} earlier messages loaded" | same                                  | same                                  | polite    |

The mode is a `MessageList` option, read by `Message` and `StreamingText` through the runtime's context. Reasoning text is never announced (Reasoning sets its StreamingText to `announce: "off"`). `aria-busy="true"` is set on a streaming message's `article` as a hint and is relied on for nothing. The first `syncStatus` after mount sets a baseline and says nothing, so hydration is silent.

### 4.3 Sentence batching (`"sentences"` mode only)

1. Project the blocks to plain text: Markdown syntax removed; a closed code block becomes "Code, {language}, {lines} lines"; a closed table becomes "Table, {columns} columns, {rows} rows"; a link is its text. Open code blocks and tables contribute nothing until closed.
2. Segment the text after the announced offset with `Intl.Segmenter(locale, { granularity: "sentence" })`; where it is missing, split after `.`, `!`, `?`, `。`, `！`, `？` followed by space or end. The last segment counts as incomplete while streaming.
3. Flush the complete sentences when (a) at least 1500 ms (`announceInterval`) have passed since the last flush, or (b) no delta has arrived for 1000 ms (`announcePause`). At the end, flush everything.
4. Never more than one flush per `announceInterval`: a fast stream is read in larger batches, never queued token by token.

## 5. Naming

### 5.1 Entry points

| Runtime  | Entry                                                                                | Holds                                                         |
| -------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Core     | `@weiui/core/ai`                                                                     | controllers, model, strings, announcer, link policy           |
| React    | `@weiui/react/ai` (styled), `@weiui/react/ai/headless` (unstyled, `use<Name>` hooks) | compound components, `AiProvider`                             |
| CSS      | `@weiui/css/ai.css` (bundle), `@weiui/css/elements/ai-<name>.css` (one component)    | styles on data attributes                                     |
| Vue      | `@weiui/vue/ai` (later, ROADMAP D)                                                   |                                                               |
| Svelte   | `@weiui/svelte/ai` (later)                                                           |                                                               |
| Elements | `@weiui/elements/ai` (later), tags `wui-<data-wui-component>`                        | scalar attributes; `messages`, `parts`, `tasks` as properties |

### 5.2 Components

Generic words get a prefix so registry names and `data-wui-component` values stay unique across the whole library.

| Registry name     | `data-wui-component` | React compound parts (headless and styled share names)                                                                                                                       |
| ----------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MessageList       | `message-list`       | `MessageList`, `MessageListContent`, `MessageListJumpToLatest`, `MessageListHistoryStatus`                                                                                   |
| Message           | `message`            | `Message`, `MessageAuthor`, `MessageAvatar`, `MessageBody`, `MessageStatus`, `MessageActions`, `MessageTime`                                                                 |
| StreamingText     | `streaming-text`     | `StreamingText` (renders blocks; slots `citation`, `code`)                                                                                                                   |
| CodeBlock         | `code-block`         | `CodeBlock`, `CodeBlockHeader`, `CodeBlockLanguage`, `CodeBlockCopy`, `CodeBlockWrap`, `CodeBlockCode`                                                                       |
| PromptInput       | `prompt-input`       | `PromptInput`, `PromptInputTextarea`, `PromptInputToolbar`, `PromptInputSubmit`, `PromptInputHint`                                                                           |
| PromptAttachments | `prompt-attachments` | `PromptAttachments`, `PromptAttachmentsPick`, `PromptAttachmentsList`, `PromptAttachment`, `PromptAttachmentRemove`, `PromptAttachmentRetry`, `PromptAttachmentsDropOverlay` |
| PromptTrigger     | `prompt-trigger`     | `PromptTrigger`, `PromptTriggerPopup`, `PromptTriggerItem`, `PromptTriggerEmpty`                                                                                             |
| PromptSuggestions | `prompt-suggestions` | `PromptSuggestions`, `PromptSuggestion`                                                                                                                                      |
| ToolCall          | `tool-call`          | `ToolCall`, `ToolCallTrigger`, `ToolCallStatus`, `ToolCallContent`, `ToolCallInput`, `ToolCallOutput`, `ToolCallApproval`                                                    |
| Reasoning         | `reasoning`          | `Reasoning`, `ReasoningTrigger`, `ReasoningContent`                                                                                                                          |
| Citations         | `citations`          | `Citations`, `CitationMarker`, `CitationSources`, `CitationSource`                                                                                                           |
| Confirmation      | `confirmation`       | `Confirmation`, `ConfirmationTitle`, `ConfirmationDescription`, `ConfirmationDetails`, `ConfirmationDeny`, `ConfirmationEdit`, `ConfirmationApprove`, `ConfirmationResult`   |
| TaskList          | `task-list`          | `TaskList`, `TaskListItem`                                                                                                                                                   |
| UsageMeter        | `usage-meter`        | `UsageMeter`                                                                                                                                                                 |
| MessageFeedback   | `message-feedback`   | `MessageFeedback`, `MessageFeedbackReasons`                                                                                                                                  |
| SourceCard        | `source-card`        | `SourceCard`                                                                                                                                                                 |
| ResponseError     | `response-error`     | `ResponseError`, `ResponseErrorRetry`, `ResponseErrorDetails`                                                                                                                |
| WorkingStatus     | `working-status`     | `WorkingStatus`                                                                                                                                                              |

Part names (`data-part`) are camelCase, as today (`clearTrigger`, `itemIndicator`). Registry category: `composite` for MessageList, PromptInput, PromptTrigger, ToolCall, Confirmation; `interactive` for the rest with a control; `visual` for UsageMeter, TaskList, WorkingStatus.

### 5.3 Owner-held state (`x` / `defaultX` / `onXChange`)

| Component                                  | State                                                      |
| ------------------------------------------ | ---------------------------------------------------------- |
| PromptInput                                | `value`, `defaultValue`, `onValueChange`                   |
| PromptAttachments                          | `attachments`, `defaultAttachments`, `onAttachmentsChange` |
| CodeBlock                                  | `wrap`, `defaultWrap`, `onWrapChange`                      |
| ToolCall, Reasoning, ResponseError details | `open`, `defaultOpen`, `onOpenChange`                      |
| MessageFeedback                            | `value`, `defaultValue`, `onValueChange`                   |

Everything else that changes (message status, tool status, confirmation status, tasks, usage) is data from the agent: a plain prop, never `default*`.

### 5.4 Diagnostics (step zero adds them to `DIAGNOSTIC_CODES`)

| Code   | Summary                                                                                |
| ------ | -------------------------------------------------------------------------------------- |
| WUI201 | A message list has no accessible name                                                  |
| WUI202 | Two messages in one list share an id                                                   |
| WUI203 | Text was appended to a stream that is no longer streaming                              |
| WUI204 | A message part has a type no renderer handles                                          |
| WUI205 | A destructive confirmation was asked to focus Approve first (ignored: Deny is focused) |
| WUI206 | Images or a custom renderer were allowed in model output without an allow-list         |
| WUI207 | A citation marker names a source that is not in the message                            |
| WUI208 | An AI component announces with no announcer around it                                  |
| WUI209 | A usage meter's value is outside 0…max, or max is not positive                         |
| WUI210 | A prompt trigger is not one character, or two triggers share one                       |

A missing prompt label is the existing WUI104; an icon-only button without a name, WUI103.

## 6. Group A: Conversation

### 6.1 MessageList: `createMessageListController`

Purpose: the conversation's scrolling log; it stays at the newest message until the user scrolls away, offers a way back, loads history upward without moving what the user sees, and owns the announcer.

| Part              | Element  | Semantics                                                                                                                                                                                      |
| ----------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`            | `div`    | `data-state="stuck"\|"released"`                                                                                                                                                               |
| `scroller`        | `div`    | `role="log"`, `aria-live="off"`, `aria-label` or `aria-labelledby`, `aria-busy` while history loads. CSS: `display:flex; flex-direction:column-reverse; overflow-y:auto; overflow-anchor:none` |
| `content`         | `div`    | the scroller's only child; messages in reading order                                                                                                                                           |
| `item` (unmarked) | —        | merged onto each `Message` root: `aria-posinset`, `aria-setsize`, `tabindex` (0 on the active message, -1 elsewhere), `keydown`, `focus`                                                       |
| `historyStatus`   | `div`    | `role="status"`: "Loading earlier messages" while loading; "Start of conversation" when there is no more                                                                                       |
| `jumpToLatest`    | `button` | `hidden` while stuck; name "Jump to latest" or "Jump to latest, {count} new messages"                                                                                                          |

| Option             | Type                                       | Default                                                                      |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------- |
| `id`               | `string`                                   | required                                                                     |
| `label`            | `Live<string \| undefined>`                | `messageList.label`; ignored when `labelledBy` is given                      |
| `labelledBy`       | `Live<string \| undefined>`                | —                                                                            |
| `count`            | `Live<number>`                             | required: messages loaded                                                    |
| `total`            | `Live<number \| undefined>`                | `aria-setsize` = `count` when no more history, else `-1`                     |
| `hasMoreHistory`   | `Live<boolean>`                            | `false`                                                                      |
| `loadingHistory`   | `Live<boolean>`                            | `false`                                                                      |
| `historyThreshold` | `number` (px from the start)               | `400`                                                                        |
| `stickThreshold`   | `number` (px from the end)                 | `48`                                                                         |
| `announce`         | `Live<AnnounceMode>`                       | `"status"`                                                                   |
| `onLoadHistory`    | `() => void`                               | — ; once per approach to the start while `hasMoreHistory && !loadingHistory` |
| `onStuckChange`    | `(stuck: boolean) => void`                 | —                                                                            |
| `onRequestVisible` | `(index: number) => void`                  | — ; for a virtualized list: render this message before focus moves to it     |
| `onLeave`          | `(direction: "before" \| "after") => void` | binding focuses the first tabbable before/after the root                     |

State: `{ stuck: boolean; unseen: number; activeIndex: number }` (`activeIndex` starts at `count - 1`).

| Action                                        | Effect                                                                                                                                                                                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrolled(metrics: ScrollMetrics)`            | `ScrollMetrics = { distanceFromEnd, scrollHeight, clientHeight }` (`distanceFromEnd = -scrollTop` in the reversed scroller). Releases past `stickThreshold` unless the scroll was Core's own; re-sticks within it; calls `onLoadHistory` near the start |
| `intent("toward-start" \| "toward-end")`      | wheel up, touch drag down, PageUp/ArrowUp/Home in the scroller: releases at once, before the scroll event, so a stream cannot pull the view back                                                                                                        |
| `prepending()`                                | the next `resized` comes from history at the start: no compensation (the reversed layout keeps the view)                                                                                                                                                |
| `resized(metrics): ScrollInstruction \| null` | stuck: `{ distanceFromEnd: 0 }`; released and growth at the end: `{ distanceFromEnd: previous + growth }` so the text the user reads does not move                                                                                                      |
| `messageAppended(role)`                       | role `user`: stick (sending your own message goes to the end); else when released, `unseen += 1`                                                                                                                                                        |
| `jumpToLatest(): ScrollInstruction`           | stick, `unseen = 0`, `activeIndex = count - 1`; behavior `"smooth"`, or `"auto"` under reduced motion. The binding then focuses the last message if focus was on the button                                                                             |
| `focusMessage(index)`, `move(delta)`          | roving focus; calls `onRequestVisible` first                                                                                                                                                                                                            |

| Key (focus on a message or inside it, not in an editable field) | Does                                                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Page Down / Page Up                                             | next / previous message                                                                                     |
| Home / End (focus on the message itself)                        | first loaded / last message                                                                                 |
| Ctrl+End / Ctrl+Home                                            | `onLeave("after")` (usually the prompt) / `onLeave("before")`                                               |
| Tab                                                             | the list is one stop (the active message); controls inside messages follow in DOM order, as in the APG feed |

Announced: history prepended (§4.2). SSR: every given message, scroller at the newest by CSS alone, `jumpToLatest` hidden, empty announcer regions, last message `tabindex="0"`. Does not: fetch history; virtualize (it allows it: positions come from `aria-posinset`, never from the DOM); render messages; smooth-scroll while streaming; restore scroll across visits.

Spec sample states: `stuck`, `released-with-unseen`, `loading-history`, `no-more-history`.

### 6.2 Message: `createMessageController`

Purpose: one turn by one author, with its status and an actions slot.

| Part      | Element     | Semantics                                                                                                      |
| --------- | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `root`    | `article`   | `aria-labelledby` = author id, `aria-busy` while streaming, `data-role`, `data-state` = status                 |
| `author`  | `div`       | id; author name (`message.author.<role>` when none); may be visually hidden by CSS for the user's own messages |
| `avatar`  | `img`/`div` | `alt=""` / `aria-hidden`: decoration, the name is in `author`                                                  |
| `body`    | `div`       | parts are rendered here by the consumer                                                                        |
| `status`  | `div`       | visible text for `pending`, `stopped`, `error` (`message.status.*`); not a live region                         |
| `actions` | `div`       | `role="group"`, `aria-label` "Message actions"; consumer buttons (copy, retry, edit, MessageFeedback)          |
| `time`    | `time`      | `datetime` = `createdAt`; text formatted by the consumer                                                       |

Options: `id` (required), `role: Live<MessageRole>` (required), `status: Live<MessageStatus>` (`"complete"`), `authorName: Live<string | undefined>`, `error: Live<{ message: string } | undefined>`, `announce: Live<AnnounceMode>` (from the list). State: `{ status }`. Actions: `syncStatus(status)`. Keyboard: the list's. Announced: §4.2 rows "status →", assistant only; error reason truncated to 160 characters. SSR: whole article. Does not: map parts to components (the consumer does; an unknown part type reports WUI204 from the React headless `MessageBody` helper), edit, regenerate.

Spec sample states: `pending`, `streaming`, `complete`, `error`, `stopped`, variant `user`.

### 6.3 StreamingText: `createStreamingTextController`

Purpose: text that grows while streaming, re-rendering only its open end, tolerating incomplete Markdown, with a caret.

| Part     | Element                                                 | Semantics                                                               |
| -------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| `root`   | `div`                                                   | `data-state="streaming"\|"complete"`                                    |
| `block`  | `p`, `h3`–`h6`, `ul`, `ol`, `blockquote`, `table`, `hr` | `data-kind`, `data-stable`; code blocks render through CodeBlock (§6.4) |
| `link`   | `a`                                                     | §11 attributes; `data-pending` (no `href`) while its URL streams        |
| `newTab` | `span`                                                  | visually hidden "(opens in a new tab)" inside external links            |
| `host`   | `span`                                                  | `(example.com)` after a link whose text names another host (`linkHost`) |
| `caret`  | `span`                                                  | `aria-hidden`, only while streaming                                     |

| Option                               | Type                                        | Default                                                            |
| ------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------ |
| `id`                                 | `string`                                    | required                                                           |
| `initialText`                        | `string`                                    | `""`                                                               |
| `streaming`                          | `Live<boolean>`                             | `false`                                                            |
| `markdown`                           | `Live<boolean>`                             | `true`; `false` renders literal text in paragraphs (user messages) |
| `citations`                          | `Live<readonly CitationRef[] \| undefined>` | —                                                                  |
| `headingOffset`                      | `number`                                    | `2` (`#` renders `h3`; capped at `h6`)                             |
| `linkTarget`                         | `"_blank" \| "_self"`                       | `"_blank"`                                                         |
| `allowedProtocols`                   | `readonly string[]`                         | `["https:", "http:", "mailto:"]`                                   |
| `linkHost`                           | `"mismatch" \| "always" \| "never"`         | `"mismatch"`                                                       |
| `allowImage`                         | `(url: URL) => boolean`                     | `() => false`                                                      |
| `announce`                           | `Live<AnnounceMode \| "off">`               | the list's                                                         |
| `announceInterval` / `announcePause` | `number` (ms)                               | `1500` / `1000`                                                    |
| `frame`                              | `(callback: () => void) => () => void`      | §3                                                                 |

State: `{ blocks: readonly Block[]; streaming: boolean }`. Actions: `append(delta)`, `setText(text)`, `syncStreaming(streaming)`, `reset(text?)`. Reads: `getBlocks()`, `getSource()` (the Markdown, for copy), `getPlainText()` (§4.3 projection). Inline nodes: `text`, `strong`, `emphasis`, `strike`, `code`, `link { href | null, host, external }`, `citation { sourceIds, numbers }`, `break`, `imageText { alt }`. A `citation` node is rendered through the `citation` slot (group C's `CitationMarker`); without a slot it renders `[n]` as text.

Keyboard: none of its own (links are native). Announced: §4.2–4.3. SSR: all blocks, caret when `streaming`. Does not: highlight code, render HTML, math or footnotes, load images, animate per token, detect a code block's language.

Spec sample states: `empty`, `streaming-open-fence`, `streaming-partial-link`, `complete`, variant `plain`.

### 6.4 CodeBlock: `createCodeBlockController`

Purpose: a block of code with its language, Copy, a wrap toggle and a slot for an outside highlighter.

| Part       | Element  | Semantics                                                                                                    |
| ---------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `root`     | `div`    | `data-state="streaming"\|"complete"`, `data-wrap`                                                            |
| `header`   | `div`    |                                                                                                              |
| `language` | `span`   | id; language name, or nothing                                                                                |
| `copy`     | `button` | name `codeBlock.copy`; `data-state="idle"\|"copied"\|"failed"`; the visible label changes, the name does not |
| `wrap`     | `button` | `aria-pressed`, name `codeBlock.wrap`                                                                        |
| `code`     | `pre`    | when overflowing (no wrap): `tabindex="0"`, `role="region"`, `aria-label` "{language} code"                  |
| `line`     | `span`   | one per line, `data-line`                                                                                    |

| Option                                  | Type                                                                                                   | Default                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `id`                                    | `string`                                                                                               | required                                                          |
| `code`                                  | `Live<string>`                                                                                         | required                                                          |
| `language`                              | `Live<string \| undefined>`                                                                            | — ; kept only if it matches `[A-Za-z0-9+#._-]{1,32}`              |
| `streaming`                             | `Live<boolean>`                                                                                        | `false`                                                           |
| `wrap` / `defaultWrap` / `onWrapChange` | §5.3                                                                                                   | `false`                                                           |
| `highlight`                             | `(code: string, language: string \| undefined) => readonly (readonly HighlightToken[])[] \| undefined` | — ; called once streaming ends and when `code` changes after that |
| `copyText`                              | `(text: string) => Promise<void>`                                                                      | `navigator.clipboard.writeText`, looked up on call                |
| `copiedDuration`                        | `number` (ms)                                                                                          | `2000`                                                            |
| `onCopy`                                | `(text: string) => void`                                                                               | —                                                                 |

`HighlightToken = { text: string; className?: string; style?: { color?: string; fontStyle?: string; fontWeight?: string; textDecoration?: string } }`: one array per line; any other style key is dropped. State: `{ wrap, copied, overflowing }`. Actions: `copy()`, `toggleWrap()`, `measured({ scrollWidth, clientWidth })`. Keyboard: Tab to Copy, Wrap, then the code region when it overflows (arrow keys scroll it natively). Announced: "Copied" / "Couldn't copy", polite. SSR: plain lines; highlighted when not streaming and `highlight` is given (it is synchronous). Does not: highlight, run, diff (ROADMAP N's diff view is a later component), number lines (CSS counter on `data-line` when `data-line-numbers` is set).

Spec sample states: `streaming`, `complete`, `wrapped`, `copied`, `overflowing`.

## 7. Group B: Prompt input

### 7.1 PromptInput: `createPromptInputController`

Purpose: the composer; an auto-growing textarea that sends on Enter (never while composing), one Send/Stop control, and a toolbar for attachments, triggers, suggestions and a voice slot.

| Part       | Element    | Semantics                                                                                                                                                    |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `root`     | `form`     | `aria-label` `prompt.form`; `submit` prevented and routed to `submit()`; `data-state` = submit state; also the drop target (7.2)                             |
| `textarea` | `textarea` | name from `label`; `enterkeyhint="send"`; `aria-describedby` includes `hint`; trigger attributes merged in (7.3)                                             |
| `hint`     | `div`      | visually hidden `prompt.hint` ("Enter to send, Shift+Enter for a new line"; the `mod-enter` variant when so configured)                                      |
| `toolbar`  | `div`      | slots `start` (attach, voice) and `end` (submit); no role                                                                                                    |
| `submit`   | `button`   | idle: `type="submit"`, name `prompt.send`, `aria-disabled` when empty or blocked; streaming: `type="button"`, name `prompt.stop`. One element, never swapped |

| Option                                     | Type                           | Default           |
| ------------------------------------------ | ------------------------------ | ----------------- |
| `id`                                       | `string`                       | required          |
| `value` / `defaultValue` / `onValueChange` | §5.3                           | `""`              |
| `label`                                    | `Live<string>`                 | `prompt.label`    |
| `onSubmit`                                 | `(value: string) => void`      | required          |
| `onStop`                                   | `() => void`                   | —                 |
| `streaming`                                | `Live<boolean>`                | `false`           |
| `submitWhileStreaming`                     | `Live<boolean>`                | `false`           |
| `submitKey`                                | `Live<"enter" \| "mod-enter">` | `"enter"`         |
| `hasAttachments` / `attachmentsPending`    | `Live<boolean>`                | `false` / `false` |
| `minRows` / `maxRows`                      | `Live<number>`                 | `1` / `8`         |
| `maxLength`                                | `Live<number \| undefined>`    | —                 |
| `disabled`                                 | `Live<boolean>`                | `false`           |
| `clearOnSubmit`                            | `Live<boolean>`                | `true`            |

State: `{ value, composing, submitState: "empty" | "ready" | "streaming" | "blocked" }` (`blocked`: disabled or uploads pending; `ready` needs non-blank text or `hasAttachments`). Actions: `submit()`, `stop()`, `setValue(value)`, `insertText(text)` (at the caret, for suggestions and triggers), `fit(metrics)` (delegated to the textarea controller, used only where `CSS.supports("field-sizing: content")` is false; otherwise CSS grows it between `minRows` and `maxRows`).

| Key in the textarea                | Does                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| any key while composing            | nothing: `isComposing`, `keyCode === 229`, or between `compositionstart` and `compositionend` |
| Enter (`submitKey: "enter"`)       | `submit()`; prevented                                                                         |
| Shift+Enter                        | newline (native)                                                                              |
| Ctrl+Enter / Cmd+Enter             | `submit()` in both modes                                                                      |
| Enter while streaming              | prevented; nothing sent; announces `prompt.busy` once per response, polite                    |
| Enter while a trigger list is open | the trigger's (its handler runs first and prevents)                                           |

Focus stays where it was after sending: in the textarea after Enter, on the button (now Stop) after a click [S8]. Announced: `prompt.busy` only. SSR: form, textarea with its value and `rows=minRows`, button in its state; sending works after hydration. Does not: send, keep a history (Up arrow recall), rich text or chips, voice recognition (a slot), queue messages.

Spec sample states: `empty`, `ready`, `streaming`, `blocked`, `composing`.

### 7.2 PromptAttachments: `createPromptAttachmentsController`

Purpose: files added to the prompt by paste, drop or picker, each with progress, error, retry and remove, within size, type and count limits.

| Part                     | Element             | Semantics                                                                                        |
| ------------------------ | ------------------- | ------------------------------------------------------------------------------------------------ |
| `dropTarget` (unmarked)  | —                   | merged onto PromptInput `root`: `dragenter`/`dragover`/`dragleave`/`drop`, `data-drag-over`      |
| `pasteTarget` (unmarked) | —                   | merged onto the textarea: `paste` takes files, leaves text to the browser                        |
| `pick`                   | `button`            | name `attachments.pick`; opens `input`                                                           |
| `input`                  | `input type="file"` | hidden, `accept`, `multiple`, `tabindex="-1"`                                                    |
| `list`                   | `ul`                | `aria-label` `attachments.list`                                                                  |
| `item`                   | `li`                | `data-status`; `aria-describedby` = its error                                                    |
| `itemProgress`           | `div`               | `role="progressbar"`, `aria-valuenow`, `aria-valuetext` `attachments.uploading`; while uploading |
| `itemError`              | `div`               | id; the error text                                                                               |
| `itemRetry`              | `button`            | name `attachments.retry` ("Retry {name}"); only on error                                         |
| `itemRemove`             | `button`            | name `attachments.remove` ("Remove {name}")                                                      |
| `dropOverlay`            | `div`               | `aria-hidden`; visual "Drop files to attach" while dragging                                      |

Options: `accept`, `maxSize`, `maxFiles`, `multiple` (`true`), `disabled` (as `FileUploadOptions`); `attachments` / `defaultAttachments` / `onAttachmentsChange` (§5.3); `onFilesAccepted(added: readonly PromptAttachment[])` (start uploads; the owner then updates `status`/`progress`); `onReject(rejection: FileRejection)`; `onRetry(id)`. New attachments get ids `${id}-attachment-${n}` and `status: "pending"`. State: `{ attachments, rejections, dragOver }`. Actions: `addFiles(files)`, `remove(id)`, `retry(id)`, `clearRejections()`, `focusAfterRemove(id): string | undefined` (the next item's remove button, else the previous, else `pick`). Keyboard: buttons only. Announced (polite): added ("{name} attached" / "{count} files attached"), each rejection with its reason, upload failed, removed. SSR: given attachments; paste, drop, pick after hydration. Does not: upload, read contents, make thumbnails (an `item` slot for a consumer `<img alt="">`), compress.

Spec sample states: `empty`, `drag-over`, `uploading`, `error`, `rejected`.

### 7.3 PromptTrigger: `createPromptTriggerController`

Purpose: one mechanism for slash commands and @-mentions: a trigger character at a word start opens a listbox anchored to the caret, filtered by what follows.

```ts
export interface PromptTriggerDefinition {
  char: string; // exactly one character (WUI210)
  kind: string; // "command", "mention", or the owner's own
  label: string; // the listbox's name: "Commands"
  startOfInput?: boolean; // only at the very start; default true for "/", false otherwise
  allowSpaces?: boolean; // default false
  items: Live<readonly PromptTriggerItem[]>;
  filter?: ListboxFilter<PromptTriggerItem>; // default labelContains
  loading?: Live<boolean>;
}
export interface PromptTriggerItem extends CollectionItem {
  description?: string;
  insert?: string; // default `${char}${label} `
}
```

| Part                  | Element | Semantics                                                                                                                                                                                                                                                            |
| --------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `textarea` (unmarked) | —       | merged onto PromptInput's textarea, first: `aria-autocomplete="list"`, `aria-haspopup="listbox"`; while open `aria-controls` = listbox id, `aria-activedescendant` = highlighted option id; listeners `keydown`, `input`, `keyup`, `click`, `blur`, `compositionend` |
| `popup`               | `div`   | positioned at the caret (`style` from `computeFloatingPosition` with the caret rect); holds listbox and status                                                                                                                                                       |
| `listbox`             | `div`   | `role="listbox"`, `aria-label` = definition `label`                                                                                                                                                                                                                  |
| `item`                | `div`   | `role="option"`, id, `aria-selected` on the highlighted one, `aria-disabled`, `data-highlighted`                                                                                                                                                                     |
| `itemDescription`     | `span`  |                                                                                                                                                                                                                                                                      |
| `status`              | `div`   | outside the listbox: "No matches" / "Loading"                                                                                                                                                                                                                        |

Options: `id`, `triggers: Live<readonly PromptTriggerDefinition[]>`, `onQueryChange(kind, query)`, `onSelect(kind, item): void | false` (`false` skips insertion, e.g. a command that runs at once), `loop` (`true`), `closedContent` (`"unmounted"`). State: `{ open, kind, query, start, highlightedIndex }`. Actions: `detect(value, caret)`, `close()`, `highlight(index)`, `choose(index): { value: string; caret: number } | undefined` (the binding writes it through PromptInput's `setValue`). Helper `caretRect(textarea): Rect | undefined` (mirror-element measurement, DOM read on call). The first enabled item is highlighted on open.

| Key (textarea, list open)                                     | Does                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ArrowDown / ArrowUp                                           | next / previous enabled item, wrapping                                     |
| Enter, Tab                                                    | insert the highlighted item; never sends; with no items, Enter only closes |
| Escape                                                        | close, keep text; this trigger occurrence does not reopen                  |
| Space (no `allowSpaces`)                                      | close and type the space                                                   |
| Backspace over the trigger character, caret leaving the token | close                                                                      |
| typing                                                        | filter (after `compositionend` when composing)                             |

Pointer: click chooses, hover highlights. Announced (polite, debounced 500 ms): result count on open and on change (`trigger.results`), "No matches", "Loading". The highlighted option is read through `aria-activedescendant`. SSR: nothing (closed). Does not: chips or rich mention tokens (plain text is inserted; `onSelect` lets the owner record the entity), run commands, fetch items, nest menus.

Spec sample states: `closed`, `open-commands`, `open-mentions-filtered`, `empty`, `loading`.

### 7.4 PromptSuggestions: `createPromptSuggestionsController`

Purpose: a row of ready-made prompts.

Parts: `root` (`div`, `role="group"`, `aria-label` `suggestions.label`), `item` (`button`). Options: `items: Live<readonly CollectionItem[]>`, `action: Live<"fill" | "send">` (`"fill"`), `onSelect(item, action)`. "fill" means the binding calls PromptInput `setValue` and focuses the textarea; "send" calls `onSubmit` with the item's label. Keyboard: each button a Tab stop (a short row; no roving). Announced: nothing. SSR: whole. Does not: generate suggestions, hide itself while streaming.

Spec sample states: `default`.

### 7.5 Voice input

A slot only: the consumer's button goes in the toolbar's `start` slot. No Core API, no string, no part.

## 8. Group C: Agent activity

### 8.1 ToolCall: `createToolCallController`

Purpose: one tool invocation: its name, a one-line summary of its arguments, its status, and expandable input and output.

| Part       | Element   | Semantics                                                                                                         |
| ---------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| `root`     | `div`     | `role="group"`, `aria-labelledby` = trigger; `data-state` = open/closed; `data-status`                            |
| `trigger`  | `button`  | disclosure trigger (`aria-expanded`, `aria-controls`); content: name, summary, status, so its name says all three |
| `name`     | `span`    | `title` or `name`                                                                                                 |
| `summary`  | `span`    | `inputSummary`, or Core's: one-line JSON of `input`, cut at 80 characters with "…"                                |
| `status`   | `span`    | text `toolCall.status.<status>`, icon `aria-hidden`                                                               |
| `content`  | `div`     | disclosure content                                                                                                |
| `input`    | `section` | heading `toolCall.input` + `pre`                                                                                  |
| `output`   | `section` | heading `toolCall.output` + `pre`; or `toolCall.error` + the error text                                           |
| `showAll`  | `button`  | when input or output was cut at `maxChars`                                                                        |
| `approval` | `div`     | outside `content`, always visible while `awaiting-approval`: holds the consumer's `Confirmation`                  |

Options: `id`, `name: Live<string>`, `title`, `status: Live<ToolCallStatus>`, `input`, `inputSummary`, `output`, `error` (all `Live`), `open` / `defaultOpen` / `onOpenChange` (`false`), `maxChars` (`20000`), `formatValue(value: unknown): string` (default: strings as-is, everything else `JSON.stringify(value, null, 2)` with a guard for cycles). State: disclosure state + `{ showAll }`. Actions: `open/close/toggle`, `showAll()`, `syncStatus(status)`. Keyboard: Enter/Space on the trigger toggles. Announced: `failed` only ("{name} failed", polite); awaiting approval is the Confirmation's to announce; running and succeeded are silent. SSR: header with status; content `hidden` when closed (React renders it unmounted). Does not: run tools, render output as Markdown or HTML, open or close by itself when status changes.

Spec sample states: `pending`, `running`, `succeeded-open`, `failed`, `awaiting-approval`, `truncated`.

### 8.2 Reasoning: `createReasoningController`

Purpose: the model's thinking, collapsed by default, with its elapsed time and streaming state.

| Part       | Element  | Semantics                                                                                                                    |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `root`     | `div`    | `data-state` open/closed, `data-streaming`                                                                                   |
| `trigger`  | `button` | name: `reasoning.streaming` while streaming; `reasoning.done` with the duration when known; `reasoning.doneNoTime` otherwise |
| `elapsed`  | `span`   | `aria-hidden`; ticking seconds while streaming, client only                                                                  |
| `content`  | `div`    | `aria-busy` while streaming; holds the consumer's StreamingText with `announce: "off"`                                       |
| `redacted` | `p`      | `reasoning.redacted` when `redacted`                                                                                         |

Options: `id`, `streaming: Live<boolean>`, `startedAt: Live<number | undefined>`, `durationMs: Live<number | undefined>`, `redacted: Live<boolean>`, `open` / `defaultOpen` / `onOpenChange` (`false`). State: disclosure + `{ elapsedSeconds }`. Actions: `start()` (ticks every 1000 ms through the scheduler while streaming), `stop()`, disclosure actions. Keyboard: Enter/Space toggles. Announced: nothing. SSR: trigger with the duration if known, else "Thinking" with no seconds; content hidden. Does not: open or close by itself, summarize, count tokens.

Spec sample states: `streaming`, `done-with-duration`, `done-open`, `redacted`.

### 8.3 Citations: `createCitationsController`

Purpose: inline source markers with a hover/focus preview, and the message's numbered source list.

| Part         | Element   | Semantics                                                                                                        |
| ------------ | --------- | ---------------------------------------------------------------------------------------------------------------- |
| `marker`     | `a`       | `href="#{id}-source-{n}"`, text `n` (in `sup`), `aria-label` `citation.marker`, `aria-describedby` = its preview |
| `preview`    | `div`     | tooltip (`role="tooltip"`): title, host, snippet (200 characters); nothing focusable                             |
| `sources`    | `section` | heading `citation.sources`; `ol`                                                                                 |
| `source`     | `li`      | id `{id}-source-{n}`, `tabindex="-1"`                                                                            |
| `sourceLink` | `a`       | §11 link; text = title or URL; then host and kind                                                                |

Options: `id`, `sources: Live<readonly SourcePart[]>`, `numbers: Live<ReadonlyMap<string, number>>` (default `numberSources`), `linkTarget`, `allowedProtocols`. Actions: `activate(sourceId)` (focus and scroll to the source item, smooth unless reduced motion). Keyboard: Tab to a marker shows its preview (tooltip rules: Escape hides it, focus stays); Enter follows it to the source item. A marker whose source is unknown renders `[n]` as text and reports WUI207. Announced: nothing. SSR: markers and list; previews hidden. Does not: fetch titles or favicons, verify sources, merge sources across messages.

Spec sample states: `default`, `preview-open`, `missing-source`.

### 8.4 Confirmation: `createConfirmationController`

Purpose: an action the agent may take only with the user's approval: approve, deny, or edit.

| Part          | Element  | Semantics                                                                                                                                                                                               |
| ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`        | `div`    | inline: `role="region"`; dialog: `role="alertdialog"`, `aria-modal`. `aria-labelledby` = title, `aria-describedby` = description + warning; `data-state` = status; `data-destructive`; `data-resolving` |
| `title`       | heading  |                                                                                                                                                                                                         |
| `description` | `p`      |                                                                                                                                                                                                         |
| `warning`     | `p`      | `confirmation.irreversible` when `destructive`                                                                                                                                                          |
| `details`     | `div`    | consumer slot (arguments, diff)                                                                                                                                                                         |
| `deny`        | `button` | first in DOM and visual order                                                                                                                                                                           |
| `edit`        | `button` | only when `onEdit` is given                                                                                                                                                                             |
| `approve`     | `button` | last; `data-destructive` styles it as danger                                                                                                                                                            |
| `editor`      | `div`    | consumer slot, shown while `editing`                                                                                                                                                                    |
| `result`      | `p`      | `tabindex="-1"`; "Approved" / "Denied" / "Edited" once decided                                                                                                                                          |

| Option                                     | Type                                                    | Default                                                      |
| ------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------ |
| `id`                                       | `string`                                                | required                                                     |
| `title`                                    | `Live<string>`                                          | required                                                     |
| `description`                              | `Live<string \| undefined>`                             | —                                                            |
| `destructive`                              | `Live<boolean>`                                         | `false`                                                      |
| `status`                                   | `Live<"pending" \| "approved" \| "denied" \| "edited">` | required; the owner's                                        |
| `onApprove` / `onDeny`                     | `() => void`                                            | required                                                     |
| `onEdit`                                   | `() => void`                                            | — (no Edit button)                                           |
| `approveLabel` / `denyLabel` / `editLabel` | `Live<string \| undefined>`                             | `confirmation.approve` / `.deny` / `.edit`                   |
| `presentation`                             | `Live<"inline" \| "dialog">`                            | `"inline"`                                                   |
| `focusOnAppear`                            | `Live<boolean>`                                         | `false` inline; always `true` for dialog                     |
| `initialFocus`                             | `Live<"deny" \| "approve">`                             | `"deny"`; `"approve"` with `destructive` is ignored (WUI205) |
| `announce`                                 | `Live<boolean>`                                         | `true`                                                       |

State: `{ status, resolving, editing }`. Actions: `approve()`, `deny()`, `edit()`, `syncStatus(status)`. After Approve or Deny, `resolving` is true and every button is `aria-disabled` until the owner's `status` changes (no double activation). When the status leaves `pending`, the buttons go, `result` shows, and focus moves to `result` if it was on a button.

| Key             | Does                                                                    |
| --------------- | ----------------------------------------------------------------------- |
| Tab / Shift+Tab | between buttons                                                         |
| Enter / Space   | the focused button only; Enter anywhere else in the region does nothing |
| Escape          | inline: nothing. Dialog: Deny (the safe choice)                         |

No single-key shortcuts, no timer, no countdown, no auto-dismiss. Announced (polite): "Approval needed: {title}" when it appears pending after mount or turns pending; then "Approved" / "Denied". Focus is not moved on appear unless `focusOnAppear`, and then to `initialFocus`. SSR: inline region with buttons (they act after hydration); a dialog presentation renders inline on the server and opens on mount. Does not: perform the action, expire, remember "always allow" (a consumer checkbox in `details`).

Spec sample states: `pending`, `pending-destructive`, `resolving`, `approved`, `denied`, `editing`, variant `dialog`.

### 8.5 TaskList: `createTaskListController`

Purpose: the agent's plan: items pending, in progress, done or failed, possibly nested.

Parts: `root` (`div`); `header` (heading `taskList.label` + progress text `taskList.progress`); `list` (`ol`, `aria-labelledby` = header); `item` (`li`, `data-status`, `aria-current="step"` when in progress); `itemStatus` (visually hidden `taskList.status.<status>` + `aria-hidden` icon); `itemTitle`; `itemDetail`; `sublist` (nested `ol`). Options: `id`, `tasks: Live<readonly Task[]>`, `label: Live<string>`, `announce: Live<"failures" | "all" | "none">` (`"failures"`). State: `{ total, done, failed, inProgress }` (counting nested tasks). Actions: `syncTasks(tasks)`. Keyboard: none; nothing is focusable. Announced (polite): a task that turns failed; when every task is done or failed, `taskList.finished`; with `"all"`, each task that turns done. SSR: whole. Does not: let the user check, reorder or edit tasks; time them.

Spec sample states: `planning`, `in-progress`, `finished-with-failure`, `nested`.

### 8.6 UsageMeter: `createUsageMeterController`

Purpose: how much of a token or context budget is used.

Parts: `root` (`div`, `role="meter"`, `aria-valuemin="0"`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`, `aria-labelledby` = label, `data-level="ok"|"warn"|"critical"`); `label`; `bar` (`aria-hidden`, `style` `inline-size: <percent>%`); `value` (visible, compact: "12K / 200K"); `level` (text `usage.level.warn` / `.critical`; color is never the only signal). Options: `used: Live<number>`, `max: Live<number>`, `label: Live<string>` (`usage.label`), `thresholds: Live<{ warn: number; critical: number }>` (`{ warn: 0.8, critical: 0.95 }`), `valueText: Live<string | undefined>` (default `usage.valueText`), `compact: Live<boolean>` (`true`, `Intl.NumberFormat` `notation: "compact"`). State: `{ level, percent }`. Announced (polite): crossing into warn or critical (`usage.announce.warn` / `.critical`). SSR: whole. Does not: count tokens, price them, poll.

Spec sample states: `ok`, `warn`, `critical`.

### 8.7 MessageFeedback: `createMessageFeedbackController`

Purpose: thumbs up/down on a response, with an optional reason.

Parts: `root` (`role="group"`, `aria-label` `feedback.label`); `up`, `down` (`button`, `aria-pressed`, names `feedback.up` / `feedback.down`); `form` (`div`, after the buttons in DOM order, shown once a value asks for a reason); `reasons` (`role="group"`, `aria-labelledby` = its label `feedback.reasonLabel`); `reason` (`button`, `aria-pressed`); `comment` (`textarea`, label `feedback.comment`); `submit` (`button`); `thanks` (`p`). Options: `value` / `defaultValue` / `onValueChange` (`"up" | "down" | null`, `null`), `reasons: Live<readonly CollectionItem[] | undefined>`, `askReasonFor: Live<"down" | "both" | "none">` (`"down"`), `comment: Live<boolean>` (`true`), `onSubmit({ value, reasons, comment })`. Pressing the pressed button again clears the value. State: `{ value, reasons, comment, submitted }`. Keyboard: buttons; focus is not moved when the form appears. Announced (polite): `feedback.reasonLabel` when the form appears; `feedback.thanks` on submit. SSR: buttons in their state. Does not: send or store feedback.

Spec sample states: `none`, `up`, `down-with-form`, `submitted`.

### 8.8 SourceCard: `createSourceCardController`

Purpose: a reference to a source, file or artifact as one clickable card.

Parts: `root` (`a` with `href` from §11, or `button` when only `onOpen` is given; the whole card is one control, nothing interactive inside; name = title; `aria-describedby` = kind and host); `icon` (`img alt=""` or slot); `title`; `host`; `kind` (`sourceCard.kind.<kind>`); `newTab` (visually hidden). Options: `id`, `source: Live<SourcePart>`, `onOpen: (() => void) | undefined`, `linkTarget`, `allowedProtocols`. Keyboard: Enter (link), Enter/Space (button). Announced: nothing. SSR: whole. Does not: fetch previews, render artifacts.

Spec sample states: `web`, `file`, `artifact-button`.

### 8.9 ResponseError: `createResponseErrorController`

Purpose: a failed response with what went wrong and a retry.

Parts: `root` (`div`, `data-state="idle"|"retrying"`); `title` (`responseError.title` or given); `message`; `detailsTrigger` / `details` (disclosure, `pre`); `retry` (`button`; while retrying `aria-disabled` and label `responseError.retrying`). Options: `title`, `message`, `details` (all `Live<string | undefined>`), `retryable: Live<boolean>` (`true`), `retrying: Live<boolean>` (`false`), `onRetry`, `announce: Live<boolean>` (`false`: the Message's error status already announced), details `open` / `defaultOpen` / `onOpenChange`. Keyboard: buttons. When the retry button is removed while focused (retry succeeded), the binding moves focus to the closest message `article`. Announced: only with `announce`, assertive "{title}. {message}". SSR: whole. Does not: retry by itself, back off.

Spec sample states: `idle`, `retrying`, `details-open`, `not-retryable`.

### 8.10 WorkingStatus: `createWorkingStatusController`

Purpose: "the model is working", honest that it cannot say how long.

Parts: `root` (`div`); `status` (`span`, `role="status"`, holds only the label); `indicator` (`aria-hidden`, animated); `elapsed` (`aria-hidden`, outside `status`). Options: `label: Live<string | undefined>` (`working.label`), `active: Live<boolean>` (`true`), `startedAt: Live<number | undefined>`, `showElapsed: Live<boolean>` (`false`), `remindEvery: Live<number>` (ms, `10000`; `0` off), `minLabelInterval: number` (`2000`: a new label shows at most this often, so `role="status"` is not flooded). State: `{ label, elapsedSeconds }`. Actions: `start()`, `stop()` (client). Announced: label changes through the native `status` role; `working.still` through the announcer every `remindEvery` with nothing else said in that window. No percentage, no `progressbar`, no "almost done". SSR: label present (the region exists at load, so later changes are heard); no elapsed. Does not: estimate time left. Determinate progress is ProgressBar's.

Spec sample states: `active`, `active-with-elapsed`, `inactive`.

## 9. Motion

All motion uses `--wui-motion-duration-*` and `--wui-motion-easing-*`. The global reduced-motion rule in `a11y/motion.css` applies; in addition, every keyframe's last frame must be the resting state (the global rule runs an animation once at 0.01 ms).

| What                                | Full motion                                            | Reduced motion                       |
| ----------------------------------- | ------------------------------------------------------ | ------------------------------------ |
| Streamed text                       | none, ever: no per-token fade, slide or typewriter     | none                                 |
| Caret                               | blink, `steps()`, 1 s                                  | steady, visible                      |
| New message                         | opacity 0 → 1, `duration-fast`                         | none                                 |
| Stick to bottom while streaming     | none (instant)                                         | none                                 |
| Jump to latest, citation jump       | smooth scroll                                          | instant (`scrollBehavior "auto"`)    |
| Jump-to-latest button               | fade in/out, `duration-fast`                           | appears/disappears                   |
| ToolCall, Reasoning, details expand | block-size, `duration-base`                            | none                                 |
| WorkingStatus indicator             | pulse or shimmer, infinite                             | static icon; the text says "Working" |
| Reasoning elapsed                   | number changes                                         | same (not motion)                    |
| UsageMeter bar                      | inline-size, `duration-base`                           | none                                 |
| Drag-over highlight                 | outline fade, `duration-fast`                          | none                                 |
| Confirmation                        | no entrance animation (buttons usable as soon as seen) | none                                 |

## 10. Strings (step zero: `packages/core/src/ai/strings.ts`)

`aiText(key, values?, overrides?, locale = "en")`: `{name}` placeholders; a key with `_one`/`_other` variants is picked by `new Intl.PluralRules(locale).select(values.count)` (any CLDR category may be added, falling back to `_other`); numbers in `values` are formatted with `Intl.NumberFormat(locale)` before substitution. Strings name no direction (no "left"/"right"); layout uses logical properties only.

| Key                                    | English default                                    |
| -------------------------------------- | -------------------------------------------------- |
| `messageList.label`                    | Conversation                                       |
| `messageList.jumpToLatest`             | Jump to latest                                     |
| `messageList.jumpToLatestUnseen_one`   | Jump to latest, {count} new message                |
| `messageList.jumpToLatestUnseen_other` | Jump to latest, {count} new messages               |
| `messageList.loadingHistory`           | Loading earlier messages                           |
| `messageList.historyStart`             | Start of conversation                              |
| `messageList.historyLoaded_one`        | {count} earlier message loaded                     |
| `messageList.historyLoaded_other`      | {count} earlier messages loaded                    |
| `message.author.user`                  | You                                                |
| `message.author.assistant`             | Assistant                                          |
| `message.author.system`                | System                                             |
| `message.author.tool`                  | Tool                                               |
| `message.status.pending`               | Sending                                            |
| `message.status.stopped`               | Stopped                                            |
| `message.status.error`                 | Response failed                                    |
| `message.actions`                      | Message actions                                    |
| `announce.responding`                  | Responding                                         |
| `announce.complete`                    | Response complete                                  |
| `announce.stopped`                     | Response stopped                                   |
| `announce.error`                       | Response failed                                    |
| `announce.errorWithReason`             | Response failed: {reason}                          |
| `streamingText.newTab`                 | (opens in a new tab)                               |
| `streamingText.image`                  | Image: {alt}                                       |
| `streamingText.codeSummary_one`        | Code, {language}, {count} line                     |
| `streamingText.codeSummary_other`      | Code, {language}, {count} lines                    |
| `streamingText.codeSummaryPlain_one`   | Code, {count} line                                 |
| `streamingText.codeSummaryPlain_other` | Code, {count} lines                                |
| `streamingText.tableSummary`           | Table, {columns} columns, {rows} rows              |
| `codeBlock.copy`                       | Copy code                                          |
| `codeBlock.copied`                     | Copied                                             |
| `codeBlock.copyFailed`                 | Couldn't copy                                      |
| `codeBlock.wrap`                       | Wrap lines                                         |
| `codeBlock.region`                     | {language} code                                    |
| `codeBlock.regionPlain`                | Code                                               |
| `prompt.form`                          | Send a message                                     |
| `prompt.label`                         | Message                                            |
| `prompt.hint`                          | Enter to send, Shift+Enter for a new line          |
| `prompt.hintModEnter`                  | Control+Enter or Command+Enter to send             |
| `prompt.send`                          | Send message                                       |
| `prompt.stop`                          | Stop response                                      |
| `prompt.busy`                          | A response is in progress. Wait for it, or stop it |
| `attachments.pick`                     | Attach files                                       |
| `attachments.list`                     | Attachments                                        |
| `attachments.drop`                     | Drop files to attach                               |
| `attachments.uploading`                | Uploading {name}, {percent}%                       |
| `attachments.remove`                   | Remove {name}                                      |
| `attachments.retry`                    | Retry {name}                                       |
| `attachments.added_one`                | {name} attached                                    |
| `attachments.added_other`              | {count} files attached                             |
| `attachments.removed`                  | {name} removed                                     |
| `attachments.failed`                   | {name} failed to upload                            |
| `attachments.rejected.size`            | {name} is larger than {max}                        |
| `attachments.rejected.type`            | {name} is not a supported file type                |
| `attachments.rejected.count_one`       | Only {count} file can be attached                  |
| `attachments.rejected.count_other`     | Only {count} files can be attached                 |
| `trigger.results_one`                  | {count} result                                     |
| `trigger.results_other`                | {count} results                                    |
| `trigger.empty`                        | No matches                                         |
| `trigger.loading`                      | Loading                                            |
| `suggestions.label`                    | Suggestions                                        |
| `toolCall.status.pending`              | Preparing                                          |
| `toolCall.status.running`              | Running                                            |
| `toolCall.status.awaiting-approval`    | Needs approval                                     |
| `toolCall.status.succeeded`            | Done                                               |
| `toolCall.status.failed`               | Failed                                             |
| `toolCall.status.denied`               | Denied                                             |
| `toolCall.input`                       | Input                                              |
| `toolCall.output`                      | Output                                             |
| `toolCall.error`                       | Error                                              |
| `toolCall.showAll`                     | Show all                                           |
| `toolCall.truncated`                   | Shortened to {count} characters                    |
| `toolCall.announce.failed`             | {name} failed                                      |
| `reasoning.streaming`                  | Thinking                                           |
| `reasoning.done_one`                   | Thought for {count} second                         |
| `reasoning.done_other`                 | Thought for {count} seconds                        |
| `reasoning.doneNoTime`                 | Thoughts                                           |
| `reasoning.redacted`                   | Some reasoning is hidden                           |
| `citation.marker`                      | Source {index}                                     |
| `citation.sources`                     | Sources                                            |
| `confirmation.approve`                 | Approve                                            |
| `confirmation.deny`                    | Deny                                               |
| `confirmation.edit`                    | Edit                                               |
| `confirmation.irreversible`            | This can't be undone.                              |
| `confirmation.approved`                | Approved                                           |
| `confirmation.denied`                  | Denied                                             |
| `confirmation.edited`                  | Edited                                             |
| `confirmation.announce`                | Approval needed: {title}                           |
| `taskList.label`                       | Plan                                               |
| `taskList.progress`                    | {done} of {total} done                             |
| `taskList.status.pending`              | Not started                                        |
| `taskList.status.in-progress`          | In progress                                        |
| `taskList.status.done`                 | Done                                               |
| `taskList.status.failed`               | Failed                                             |
| `taskList.announce.failed`             | {title} failed                                     |
| `taskList.announce.done`               | {title} done                                       |
| `taskList.finished`                    | Plan finished: {done} of {total} done              |
| `usage.label`                          | Context used                                       |
| `usage.valueText`                      | {used} of {max} tokens used, {percent}             |
| `usage.level.warn`                     | Almost full                                        |
| `usage.level.critical`                 | Nearly full                                        |
| `usage.announce.warn`                  | Context almost full                                |
| `usage.announce.critical`              | Context nearly full                                |
| `feedback.label`                       | Rate this response                                 |
| `feedback.up`                          | Good response                                      |
| `feedback.down`                        | Bad response                                       |
| `feedback.reasonLabel`                 | What could be better?                              |
| `feedback.comment`                     | Comment                                            |
| `feedback.submit`                      | Send feedback                                      |
| `feedback.thanks`                      | Thanks for your feedback                           |
| `sourceCard.kind.web`                  | Web page                                           |
| `sourceCard.kind.file`                 | File                                               |
| `sourceCard.kind.artifact`             | Artifact                                           |
| `responseError.title`                  | Something went wrong                               |
| `responseError.retry`                  | Retry                                              |
| `responseError.retrying`               | Retrying                                           |
| `responseError.details`                | Details                                            |
| `working.label`                        | Working                                            |
| `working.still`                        | Still working                                      |
| `working.elapsed`                      | {seconds} s                                        |

A group that needs a string not listed here adds it to its own section of `strings.ts` (the file is split into three marked sections in step zero; each group edits only its own).

## 11. Security

Model output, tool input and output, source titles and snippets, and file names are untrusted.

| Content                           | Rendered as                                                                                                                                                                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Markdown text                     | elements built from Core's node tree; every string a text node (D2)                                                                                                                                                                                                             |
| Raw HTML in Markdown              | text, as typed. No `allowHtml` option exists; a consumer who needs HTML writes its own `code` slot/part renderer    and owns it (WUI206 when it is given without an allow-list)                                                                                                 |
| Links                             | `checkLink(raw, policy)` (step zero, `packages/core/src/ai/links.ts`): parsed with `new URL(raw)` with no base (relative links render as text), protocol in `allowedProtocols` (`https:`, `http:`, `mailto:`), no credentials in the URL. Rejected links render their text only |
| Link attributes                   | `rel="noopener noreferrer nofollow ugc"`; `target="_blank"` (`linkTarget`) with the visually hidden "(opens in a new tab)"; the host shown when the link text names another host (`linkHost: "mismatch"`), using `URL.hostname` (punycode, so look-alike hosts show as `xn--…`) |
| Images in Markdown                | text `Image: {alt}` unless `allowImage(url)` returns true; never fetched otherwise (D16)                                                                                                                                                                                        |
| Code blocks                       | text; highlighter output is tokens with a whitelisted style (§6.4)                                                                                                                                                                                                              |
| Tool input/output                 | text in `pre` via `formatValue`; never Markdown, never HTML; cut at `maxChars`                                                                                                                                                                                                  |
| Citations, source cards           | titles and snippets as text; URLs through `checkLink`; a source without a valid URL is not a link                                                                                                                                                                               |
| Code block `language`, file names | language filtered to `[A-Za-z0-9+#._-]{1,32}`; file names as text                                                                                                                                                                                                               |
| `data` parts                      | never rendered by WeiUI                                                                                                                                                                                                                                                         |

## 12. Files and ownership

### 12.1 Step zero (one person, before the groups start; one commit)

| File                                                                                                                                            | Content                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core/src/ai/model.ts`                                                                                                                 | §2 types, `numberSources`, `pairToolResults`, with tests                                                                                                                                                                                                    |
| `packages/core/src/ai/strings.ts`                                                                                                               | §10 table in three marked sections (A, B, C), `AiStrings`, `AiStringKey`, `aiText`                                                                                                                                                                          |
| `packages/core/src/ai/announcer.ts`                                                                                                             | §4.1, with tests                                                                                                                                                                                                                                            |
| `packages/core/src/ai/links.ts`                                                                                                                 | `checkLink`, `LinkPolicy`, `LINK_REL`, `linkAttributes(link, target)`, with tests                                                                                                                                                                           |
| `packages/core/src/ai/index.ts`                                                                                                                 | re-exports the above and `./conversation`, `./prompt`, `./activity`                                                                                                                                                                                         |
| `packages/core/src/ai/{conversation,prompt,activity}/index.ts`                                                                                  | empty modules                                                                                                                                                                                                                                               |
| `packages/core/src/ai/{conversation,prompt,activity}/{spec-samples,spec-facts,catalog}.ts`                                                      | empty records: samples, facts, registry catalog entries                                                                                                                                                                                                     |
| `packages/core/src/spec/samples.ts`, `facts.ts`, `packages/core/src/registry-catalog.ts`                                                        | spread the three per-group records                                                                                                                                                                                                                          |
| `packages/core/src/diagnostics.ts`                                                                                                              | WUI201–WUI210                                                                                                                                                                                                                                               |
| `packages/core/package.json`                                                                                                                    | export `./ai`                                                                                                                                                                                                                                               |
| `packages/react/src/ai-entry.ts`, `packages/react/src/ai-headless-entry.ts`                                                                     | re-export the per-group indexes below                                                                                                                                                                                                                       |
| `packages/react/src/ai/{headless,components}/{conversation,prompt,activity}/index.ts`                                                           | empty modules                                                                                                                                                                                                                                               |
| `packages/react/src/ai/headless/shared/ai-provider.tsx`                                                                                         | `AiProvider` (strings, locale, announce mode, announcer; renders the announcer regions), `useAiConfig`, `useAnnouncer`, `useReducedMotion`                                                                                                                  |
| `packages/react/package.json`                                                                                                                   | exports `./ai`, `./ai/headless`; both entries in the `tsup` build                                                                                                                                                                                           |
| `packages/react/src/headless/utils/dom-props.ts`                                                                                                | add `beforeinput`, `focusin`, `focusout` to `EVENT_PROPS`                                                                                                                                                                                                   |
| `packages/css/src/ai.css`, `packages/css/src/elements/ai-*.css` (18 empty files), `packages/css/scripts/build.mjs`, `packages/css/package.json` | the `ai.css` bundle built and exported beside `weiui.css`                                                                                                                                                                                                   |
| `packages/scenarios/src/driver.ts`                                                                                                              | `compose(text)` (compositionstart → input → keydown 229 → compositionend), `paste(files \| text)`, `drop(target, files)`, `scrollTo(element, distanceFromEnd)`, `announcements()` (texts the announcer regions held, in order), `advance(ms)` (fake timers) |
| `packages/scenarios/src/fixtures.ts`, `src/index.ts`                                                                                            | spread per-group fixture contracts and scenario lists from the files in 12.2                                                                                                                                                                                |
| `packages/react/src/__tests__/behavior/fixtures.tsx`                                                                                            | spread per-group fixture files                                                                                                                                                                                                                              |
| `scripts/baselines/size.txt`, `scripts/baselines/api/*`                                                                                         | rows for `@weiui/core/ai`, `@weiui/react/ai`, `@weiui/react/ai/headless`, `@weiui/css/ai.css`                                                                                                                                                               |

`pnpm verify` passes after step zero.

### 12.2 Per group (each writes only its own files)

| Area           | Group A: Conversation                                                                                                                                                                                     | Group B: Prompt input                                                                                                                                                         | Group C: Agent activity                                                                                                                                                                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core           | `packages/core/src/ai/conversation/`: `message-list.ts`, `message.ts`, `streaming-text.ts`, `markdown.ts`, `plain-text.ts`, `code-block.ts`, `index.ts`, `spec-samples.ts`, `spec-facts.ts`, `catalog.ts` | `packages/core/src/ai/prompt/`: `prompt-input.ts`, `attachments.ts`, `trigger.ts`, `caret.ts`, `suggestions.ts`, `index.ts`, `spec-samples.ts`, `spec-facts.ts`, `catalog.ts` | `packages/core/src/ai/activity/`: `tool-call.ts`, `reasoning.ts`, `citations.ts`, `confirmation.ts`, `task-list.ts`, `usage-meter.ts`, `feedback.ts`, `source-card.ts`, `response-error.ts`, `working-status.ts`, `format-value.ts`, `index.ts`, `spec-samples.ts`, `spec-facts.ts`, `catalog.ts` |
| Core tests     | `packages/core/src/__tests__/ai-conversation/*.test.ts`                                                                                                                                                   | `packages/core/src/__tests__/ai-prompt/*.test.ts`                                                                                                                             | `packages/core/src/__tests__/ai-activity/*.test.ts`                                                                                                                                                                                                                                               |
| React headless | `packages/react/src/ai/headless/conversation/{MessageList,Message,StreamingText,CodeBlock}/` (`use-<name>.ts` + parts)                                                                                    | `packages/react/src/ai/headless/prompt/{PromptInput,PromptAttachments,PromptTrigger,PromptSuggestions}/`                                                                      | `packages/react/src/ai/headless/activity/{ToolCall,Reasoning,Citations,Confirmation,TaskList,UsageMeter,MessageFeedback,SourceCard,ResponseError,WorkingStatus}/`                                                                                                                                 |
| React styled   | `packages/react/src/ai/components/conversation/<same names>/`                                                                                                                                             | `packages/react/src/ai/components/prompt/<same names>/`                                                                                                                       | `packages/react/src/ai/components/activity/<same names>/`                                                                                                                                                                                                                                         |
| CSS            | `packages/css/src/elements/ai-{message-list,message,streaming-text,code-block}.css`                                                                                                                       | `ai-{prompt-input,prompt-attachments,prompt-trigger,prompt-suggestions}.css`                                                                                                  | `ai-{tool-call,reasoning,citations,confirmation,task-list,usage-meter,message-feedback,source-card,response-error,working-status}.css`                                                                                                                                                            |
| Scenarios      | `packages/scenarios/src/components/ai-conversation.ts`, `src/fixtures/ai-conversation.ts`                                                                                                                 | `…/ai-prompt.ts`, `src/fixtures/ai-prompt.ts`                                                                                                                                 | `…/ai-activity.ts`, `src/fixtures/ai-activity.ts`                                                                                                                                                                                                                                                 |
| React fixtures | `packages/react/src/__tests__/behavior/fixtures-ai-conversation.tsx`                                                                                                                                      | `fixtures-ai-prompt.tsx`                                                                                                                                                      | `fixtures-ai-activity.tsx`                                                                                                                                                                                                                                                                        |
| `strings.ts`   | section A                                                                                                                                                                                                 | section B                                                                                                                                                                     | section C                                                                                                                                                                                                                                                                                         |

Generated files (`packages/core/src/spec/*.generated.ts`, `scripts/baselines/api/*`, `scripts/baselines/size.txt`) are regenerated, never hand-merged: each group runs `pnpm spec:update`, `pnpm api:update`, `pnpm size:update` on its branch; after merging, the integrator runs them once more. A group that needs anything in a step-zero file other than its own `strings.ts` section stops and asks; it does not edit it.

Not owned this round: a `MessageParts` renderer that maps every part type to these components (one follows once all three groups are in), and the Vue, Svelte and Elements bindings.

## 13. Acceptance

Each component's scenario ids go into its `spec-facts.ts`, as `facts.ts` does today. Scenarios use only roles, names, states, focus and `announcements()`. Core unit tests cover what assistive technology cannot see: the parser's tail rules (§3, one test per row), sentence batching (§4.3), scroll instructions (§6.1), the IME rule on a keydown with `keyCode` 229 and `isComposing` false.

| Component         | Scenarios                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MessageList       | `log-is-named-and-not-live`, `messages-are-articles-named-by-author`, `articles-carry-position`, `one-tab-stop-on-latest`, `page-down-and-up-move-between-messages`, `home-end-move-to-first-and-last`, `ctrl-end-leaves-to-prompt`, `scrolling-up-shows-jump-to-latest`, `unseen-count-in-jump-button-name`, `jump-to-latest-focuses-last-message`, `history-load-keeps-focus`, `history-load-is-announced` |
| Message           | `streaming-message-is-busy`, `status-text-for-error-and-stopped`, `actions-group-named`, `user-message-is-not-announced`, `hydration-announces-nothing`                                                                                                                                                                                                                                                      |
| StreamingText     | `status-mode-says-responding-then-complete`, `stopped-says-stopped`, `error-is-assertive-with-reason`, `sentences-mode-says-whole-sentences-only`, `complete-mode-says-text-once`, `open-fence-renders-as-code`, `partial-link-is-not-a-link`, `unsafe-link-is-text`, `external-link-says-new-tab`, `raw-html-is-text`, `image-is-text-by-default`, `headings-are-offset`, `user-text-is-literal`            |
| CodeBlock         | `copy-button-named-and-announces-copied`, `wrap-is-a-pressed-toggle`, `overflowing-code-is-a-focusable-named-region`, `language-shown`                                                                                                                                                                                                                                                                       |
| PromptInput       | `textarea-named-and-described-by-hint`, `enter-sends`, `shift-enter-adds-newline`, `mod-enter-sends`, `enter-while-composing-does-not-send`, `blank-prompt-does-not-send`, `send-becomes-stop-keeping-focus`, `stop-click-stops`, `typing-allowed-while-streaming`, `enter-while-streaming-explains`, `focus-stays-in-textarea-after-send`                                                                   |
| PromptAttachments | `pick-button-named`, `paste-file-attaches`, `drop-file-attaches`, `rejected-file-says-why`, `progress-reads-percent`, `failed-upload-reads-error-and-offers-retry`, `remove-button-named-per-file`, `remove-moves-focus-to-neighbour`                                                                                                                                                                        |
| PromptTrigger     | `slash-at-start-opens-commands`, `slash-mid-text-does-not-open`, `at-opens-mentions`, `textbox-points-at-listbox-while-open`, `arrows-move-active-option`, `enter-inserts-and-does-not-send`, `tab-inserts`, `escape-closes-and-keeps-text`, `space-closes-mentions`, `backspace-over-trigger-closes`, `result-count-announced`, `no-matches-shown`                                                          |
| PromptSuggestions | `group-named`, `click-fills-prompt-and-focuses-it`, `click-sends-in-send-mode`                                                                                                                                                                                                                                                                                                                               |
| ToolCall          | `trigger-is-collapsed-button-naming-tool-and-status`, `click-expands-input-and-output`, `failure-announced`, `approval-visible-while-collapsed`, `long-output-shortened-with-show-all`                                                                                                                                                                                                                       |
| Reasoning         | `collapsed-initially`, `named-thinking-while-streaming`, `named-with-duration-when-done`, `enter-and-space-toggle`, `reasoning-text-never-announced`                                                                                                                                                                                                                                                         |
| Citations         | `marker-is-link-named-source-n`, `focus-shows-preview-as-description`, `escape-hides-preview-and-keeps-focus`, `enter-moves-focus-to-source`, `sources-list-named`, `missing-source-is-text`                                                                                                                                                                                                                 |
| Confirmation      | `region-named-and-described`, `announced-without-taking-focus`, `focus-on-appear-goes-to-deny`, `destructive-never-focuses-approve-first`, `approve-disables-buttons-until-resolved`, `decision-moves-focus-to-result`, `still-pending-after-time-passes`, `enter-outside-buttons-does-nothing`, `dialog-is-alertdialog-with-deny-focused`, `dialog-escape-denies`                                           |
| TaskList          | `list-named-with-progress`, `items-read-their-status`, `in-progress-is-current-step`, `nested-tasks-in-nested-list`, `failure-announced`, `finish-announced`                                                                                                                                                                                                                                                 |
| UsageMeter        | `meter-named-with-value-text`, `level-in-text-not-color-alone`, `crossing-warn-announced`                                                                                                                                                                                                                                                                                                                    |
| MessageFeedback   | `group-of-toggle-buttons`, `down-reveals-reason-form-without-moving-focus`, `pressing-again-clears`, `submit-announces-thanks`                                                                                                                                                                                                                                                                               |
| SourceCard        | `card-is-one-link-named-by-title`, `kind-and-host-describe`, `button-when-no-url`                                                                                                                                                                                                                                                                                                                            |
| ResponseError     | `error-text-and-retry-button`, `retry-disabled-while-retrying`, `details-disclosure`                                                                                                                                                                                                                                                                                                                         |
| WorkingStatus     | `status-role-with-label`, `no-progress-value-exposed`, `label-change-heard-once`, `reminder-after-interval`                                                                                                                                                                                                                                                                                                  |
| Announcer         | `regions-present-at-load`, `same-text-twice-is-said-twice`, `content-before-status-in-one-flush`                                                                                                                                                                                                                                                                                                             |

Done means, per group: every scenario above passes in React; `pnpm verify` passes; every controller has a spec sample with the listed states; axe finds nothing at AAA contrast in light and dark for each styled component; every interactive part is at least 44×44 CSS px.

## 14. Sources

- [S1] WAI-ARIA 1.2, `textbox` supported properties; `aria-controls` global: https://www.w3.org/TR/wai-aria-1.2/
- [S2] ARIA Authoring Practices, Feed pattern (keys, `aria-posinset`, `aria-setsize="-1"`, `aria-busy`): https://www.w3.org/WAI/ARIA/apg/patterns/feed/
- [S3] MDN, `log` role (implicit `aria-live="polite"`, `aria-atomic="false"`, name required): https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role ; `aria-busy`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy
- [S4] MDN, `keydown` event, IME composition note (`isComposing`, `keyCode` 229): https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
- [S5] MUI X Chat, accessibility (log + separate status region, "never per streamed token"): https://mui.com/x/react-chat/accessibility/
- [S6] azukiazusa, announcing streamed chat responses to screen readers (status region; `aria-busy` not to be relied on; NVDA reads a live log chunk by chunk): https://azukiazusa.dev/en/blog/accessible-streaming-chat-ui
- [S7] ARIA in HTML, `textarea` (role `textbox` only): https://www.w3.org/TR/html-aria/
- [S8] Smashing Magazine, Making Immersive LLM Chat Experiences More Accessible (one live region; focus stays in the input; summaries for code and tables): https://smashingmagazine.com/2026/11/making-immersive-llm-chat-experiences-more-accessible/
- [S9] OWASP Top 10 for LLM Applications, Improper Output Handling (encode output; image-based exfiltration): https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/

## Resolved during step zero

Points this document left open or that met the codebase differently, decided so the three groups stay file-disjoint.

| #   | Point                    | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Announcer batch          | A batch opens with the first announcement to a region (which empties it) and is written `ANNOUNCE_DELAY` (100 ms) later: everything said to that region in the window, not only in the same tick, is joined, content first. Timing goes through the scheduler alone (no microtask), so a test clock drives it. `clearAfter: 0` keeps the text. Both regions carry `aria-live` and `aria-atomic="true"`.                                                                                                                                                            |
| R2  | Shared controller pieces | `packages/core/src/ai/options.ts` (step zero's): `AiControllerOptions` (the five common options; a controller's options extend it) and `aiTextFor(options)`. `announcer.ts` also exports `announceThrough(announcer, component, text, options)`, which reports WUI208 when there is no announcer. `@weiui/core/ai` re-exports the types `Controller`, `Live`, `Scheduler`.                                                                                                                                                                                         |
| R3  | Links                    | `checkLink(raw, policy)` returns `CheckedLink \| undefined` (`{ href, protocol, host, external }`, `external` for http/https). `linkAttributes(link, target)` sets `target="_blank"` only on an external link: `mailto:` never opens a tab. `DEFAULT_ALLOWED_PROTOCOLS` is exported.                                                                                                                                                                                                                                                                               |
| R4  | Strings                  | The table is `AI_STRINGS`; `aiText` takes a plural key without its suffix (`aiText("trigger.results", { count })`). A plural resolves: the owner's exact form, the owner's `_other`, the default exact form, the default `_other`. `AiStrings` accepts any CLDR category of a plural key (`_few`).                                                                                                                                                                                                                                                                 |
| R5  | Specification plumbing   | The sample types, `sample` and `still` moved to `packages/core/src/spec/sample.ts` (a group's `spec-samples.ts` imports them from there; `samples.ts` would be a cycle). §12.1 has no file for part parents: each group's `spec-facts.ts` also exports `<group>Parents`, spread into `spec/parents.ts`. Exports are `conversationSamples` / `Facts` / `Parents` / `Catalog`, and the same for `prompt` and `activity`. `scripts/spec.ts` and `scripts/check-api-consistency.mjs` read controllers from `src/controllers.ts` and `src/ai/index.ts`.                 |
| R6  | Step zero's Core tests   | `packages/core/src/__tests__/ai-shared/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| R7  | `AiProvider`             | Exported from `@weiui/react/ai` and `@weiui/react/ai/headless`. Props `strings`, `locale`, `announce`, `announcer`. An inner provider merges its strings over the outer one's and speaks through the outer announcer; a provider renders regions only for an announcer it created or was given. `useAiConfig()` gives `{ strings, locale, announce, announcer, text, provided }`: `provided` is how `MessageList` knows whether to render its own. The regions also carry the `wui-sr-only` class. `useReducedMotion()` returns a boolean (`false` on the server). |
| R8  | React events             | React has no focusin/focusout props; its `onFocus`/`onBlur` bubble as they do, so `focusin` → `onFocus`, `focusout` → `onBlur`. `beforeinput` → `onBeforeInput`, React's synthetic event (it has `data`, no `inputType`): a binding that needs `inputType` adds a native listener.                                                                                                                                                                                                                                                                                 |
| R9  | CSS                      | The announcer's hiding is a 19th fragment, `elements/ai-announcer.css` (step zero's). `ai.css` and its fragments are built to `dist/` beside `weiui.css` but stay out of `bundle-manifest.json`, which describes `weiui.css`; a fragment is reachable as `@weiui/css/elements/ai-<name>.css`. The CSS test fails on a class selector in `ai.css` (D19).                                                                                                                                                                                                            |
| R10 | Driver                   | `compose(text, { endBeforeKeydown })` sends the order above by default and Safari's with the option. `drop` drops only when `dragover` was prevented, else `dragleave`. `announcements({ priority })` returns the texts since the current mount, finding the regions by `data-wui-component="announcer"`. `advance(ms)` needs the adapter's optional `advance(ms)`; without it, it throws.                                                                                                                                                                         |
| R11 | Clock in React's run     | React's behavior run installs fake timers for every scenario (`installScenarioClock`) that also follow the real clock: pure fake timers stall jsdom's frames and 59 existing scenarios. So a scenario asserts what happened after an `advance`, never that something has not happened yet across a real wait.                                                                                                                                                                                                                                                      |
| R12 | Scenarios' own tests     | `packages/scenarios` has a `test` script and `vitest.config.ts` (jsdom). jsdom is not in its `devDependencies` (step zero installed nothing); it resolves from the workspace, as Core's tests resolve `vitest`. Declare it at the next lockfile change.                                                                                                                                                                                                                                                                                                            |
| R13 | Announcer scenarios      | §13's `Announcer` row cannot be recorded in the specification: `createAnnouncer` is not a `create…Controller`, and the React run requires every scenario's component to have a specification entry. Group A writes them under `MessageList`, which renders the provider when none is above it. Step zero tests the same three behaviors in Core and React unit tests.                                                                                                                                                                                              |
| R14 | Fixture types            | Each group's `src/fixtures/ai-<group>.ts` exports `ai<Group>FixtureContracts` and `Ai<Group>FixtureName`; React's `fixtures-ai-<group>.tsx` exports `ai<Group>Fixtures: Record<Ai<Group>FixtureName, ComponentType>`, so a contract without a React fixture does not type-check.                                                                                                                                                                                                                                                                                   |
| R15 | Diagnostics page         | Step zero wrote the WUI201–WUI210 sections of `apps/docs/src/app/docs/diagnostics/page.mdx`; no group edits it.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

### Group B (prompt input)

| #   | Point                     | Decision                                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | `hasAttachments`          | Named `attached`: the consistency rule forbids `is…`/`has…` booleans. `attachmentsPending` blocks Send too. React derives both from an enclosing `PromptAttachments`.                                                                                                                                                              |
| B2  | Veto and failed sends     | `onSubmit(value)` returns `unknown`: `false` vetoes (text and attachments stay). A thenable clears at once; if it rejects or resolves `false` and the textarea is still empty, the text is given back (a rejection is rethrown). `submit(value?)`: an explicit value (suggestions' "send") sends it and leaves the draft alone.    |
| B3  | Disabled prompt           | `readonly` + `aria-disabled`, not `disabled`: the textarea keeps focus and stays in the Tab order. Send is `aria-disabled` (never `disabled`) when blank or blocked, so focus survives Send → Stop → Send on one element.                                                                                                          |
| B4  | Writing into the textarea | Core returns an edit (`{ start, end, text, value, caret }`); `insertText(text, selection?)`, `editText()` and the trigger's `write` option hand it to the binding. React applies it with `setSelectionRange` + `execCommand("insertText")` so undo takes it back, else sets the value and the caret after render.                  |
| B5  | Trigger choice            | Enter is always prevented while the list is open (choose, or close an empty list): it never sends. Tab chooses when an item is highlighted, else closes and moves on. `onSelect(kind, item)` returning `false` leaves the typed text and closes. A closed occurrence (Escape, choice, space) does not reopen until a new trigger.  |
| B6  | Trigger popup placement   | Caret measured by `caretRect` (mirror element, injectable `measureCaret`); `place()` puts the popup bottom-start of the caret, flipping to top, with inline `position: fixed` + physical `left/top` (client coordinates) and `data-placement`. Unmeasured (no layout), CSS keeps it above the composer, logically placed.          |
| B7  | Trigger status            | The status part (count, "No matches", loading) is plain text, not a live region: the count is announced through the announcer 500 ms after typing settles (`TRIGGER_ANNOUNCE_DELAY`). Loading shows no items. Options are named by an `itemLabel` part (`aria-labelledby`), the description by `aria-describedby`.                 |
| B8  | Attachment parts          | Added `itemName` (names the progress bar), `rejections` (the reasons as text); `dropTarget` and `pasteTarget` props are unmarked listeners merged onto the root and textarea. Actions `update`, `clear`, `syncAttachments`, `removeButtonId`, `isPending`, `getDropText`. Ids are `<id>-attachment-<n>`.                           |
| B9  | Gatekeeping files         | `createFileUploadController` checks type, size and count; group B localizes its messages. `multiple: false` keeps one and rejects the rest by count. Pasted text with only images (e.g. a copied web snippet) is text: the files are left to the browser.                                                                          |
| B10 | Failures                  | An owner-held list turning an item to `error` is announced politely (`attachments.failedWithReason`, new strings `uploadingUnknown`, `failedWithReason`, `errorUnknown`); the item is described by its error. Retry calls `onRetry` (a self-held list sets it back to pending); focus goes to the item's Remove as Retry unmounts. |
| B11 | React composition         | `PromptAttachments` and `PromptTrigger` render no element: they are providers around `PromptInput`, which merges their props onto the form and textarea. `PromptInputTextarea` renders the hint (`hint={false}` to leave it out). React's `onSubmit(value, { attachments })`; a successful send clears the attachments.            |
| B12 | Strings                   | Section B gained `attachments.uploadingUnknown`, `attachments.failedWithReason`, `attachments.errorUnknown`.                                                                                                                                                                                                                       |
| B13 | Needs a real browser      | Caret measurement and popup placement, `field-sizing` growth (jsdom has no layout; the fallback measures `scrollHeight`), `execCommand` undo, a real IME (the driver's `compose` covers both event orders), drag-and-drop visuals.                                                                                                 |

### Group C (agent activity)

| #   | Point                        | Decision                                                                                                                                                                                                                                                                                                                                                      |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Reasoning's duration         | The option is `duration` (milliseconds), not `durationMs`: the consistency rule forbids unit suffixes. Elapsed seconds tick for the eye only (`aria-hidden`); the trigger's name is "Thinking" until it ends. New string `reasoning.elapsed` ("{seconds} s").                                                                                                 |
| C2  | Confirmation while streaming | New option `streaming` (default `false`): while the tool's arguments still stream, Approve is `aria-disabled` and does nothing, `initialFocus: "approve"` is ignored, Deny works. Scenario `approve-unavailable-while-arguments-stream`.                                                                                                                      |
| C3  | Confirmation keys            | Approve and Deny act on click (Enter and Space through the native button); a held key (`event.repeat`) on them is ignored, so a key held down when it appears approves nothing. Enter elsewhere in it does nothing. `destructive` with `initialFocus: "approve"` focuses Deny and warns (WUI205).                                                             |
| C4  | Confirmation status          | `status` is read live, so the parts follow the owner in the same render; the store keeps the last status only to detect changes (announce "Approved"/"Denied"/"Edited" once). Focus goes to the result when the decision removes the button that had it (tracked by focusin/focusout on the root; React moves it).                                            |
| C5  | Confirmation dialog          | `presentation: "dialog"` composes `createDialogController` only while pending: role `alertdialog`, `aria-modal`, focus trapped, Escape denies. Decided, it renders inline. Extra part `actions` (React `ConfirmationActions`, default Deny · Edit · Approve) and React `ConfirmationEditor`.                                                                  |
| C6  | Extra parts                  | ToolCall `statusIcon`, `inputLabel`/`inputValue`, `outputLabel`/`outputValue`, `truncated`; Citations `anchor`, `previewTitle`/`Host`/`Snippet`, `sourcesHeading`, `sourcesList`, `sourceHost`, `sourceKind`, `newTab`; TaskList `heading`, `itemIcon`; UsageMeter `track`; MessageFeedback `reasonLabel`.                                                    |
| C7  | ToolCall text                | Input and output go through `formatValue` (strings as they are, the rest JSON) and render as text in `pre`, never HTML (scenario `output-is-text-not-markup`); a tool error replaces the output, labelled "Error". Over `maxChars` (20 000) it is cut by code point with "Show all".                                                                          |
| C8  | Unknown citation             | A marker whose source the message lacks renders "[n]" (or "[?]") as text, not a link, and warns once (WUI207).                                                                                                                                                                                                                                                |
| C9  | UsageMeter value text        | `aria-valuetext` is the value text plus the level's words when not ok ("…, Almost full"); the level shows as text too. A value outside 0–max is clamped (WUI209).                                                                                                                                                                                             |
| C10 | SourceCard, WorkingStatus    | SourceCard's controller holds no state (no store): it follows `source`. WorkingStatus has no `id`; any speech through the announcer counts as non-silence for its "Still working" reminder; its label is heard through its own `status`, never also announced.                                                                                                |
| C11 | Appearing                    | Confirmation and ResponseError have an `appear()` action a runtime calls once mounted (announce "Approval needed: …"; ResponseError only with `announce`). ResponseError's Retry, removed while focused, sends focus to the closest `article` (React).                                                                                                        |
| C12 | React                        | Disclosure contents (ToolCall, Reasoning, ResponseError details) are unmounted when closed. Styled `ToolCall` and `Confirmation` render their whole anatomy when given no children (`approval`, `details` slots); the other styled components are the headless parts themselves, styled by `ai.css` (D19).                                                    |
| C13 | CSS                          | Status is a shape as well as a color (ring, spinning arc, disc, square, diamond; task check and cross); words for status and "opens in a new tab" stay in the DOM as visually hidden parts. Drawn icons, never generated text, which would join accessible names. Expand uses `interpolate-size`/`@starting-style` where supported, none with reduced motion. |
| C14 | Needs a real browser         | Smooth citation scroll, preview placement, the expand transition, the dialog's backdrop and focus trap in a real browser, forced-colors rendering.                                                                                                                                                                                                            |

### Group A (conversation)

| #   | Point                    | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | `hasMoreHistory`         | Named `moreHistory`: the consistency rule forbids `is…`/`has…` booleans.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| A2  | Live arrival vs. history | A first status or text is a silent baseline (hydration, history). `MessageList.arrival(index)` says whether a message mounting now arrived live (the list has synced once, is not loading history, `prepending()` was not called, and the index is at or past the count it last saw); `sync()` is called after every render in which `count` or `loadingHistory` changed, after the messages' own effects. A live message calls `messageAppended(role)` and `Message.arrived()` (speaks its status as a change from nothing, once, before or after the first `syncStatus`); its StreamingText calls `arrived()` (in `sentences`/`complete` a text already complete is spoken whole). `prepending()` also marks the next added messages as history.                                                                                                                                                                                                                                                                                                                                                              |
| A3  | Who says what            | Message speaks status ("Responding", "Response complete", "Response stopped", the error, assertive); StreamingText speaks only content, as `kind: "content"`, so the announcer puts it first in a flush. In `status` mode StreamingText says nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| A4  | Sentence batching        | Three timers: a batch armed by the first delta after a flush (`announceInterval`, rule 3a), a pause timer re-armed by each delta (`announcePause`, 3b), and a cool-down after a flush (rule 4). Only whole sentences are spoken (`Intl.Segmenter`, else a scan cutting after `.!?。！？` and line breaks); a sentence ended by a closed block counts as whole. The end speaks the rest. Spoken text is trimmed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| A5  | Citations in text        | `CitationRef.end` offsets become marker characters inserted into the source before parsing (private-use U+E000 + index); private-use characters in model output are replaced by U+FFFD first, so output cannot forge a marker. A citation without `end` goes after the last block's text. Extra option `sourceNumbers: Live<ReadonlyMap<string, number>>` gives the numbers a message's sources show; without it, numbers follow first citation order. A change to `markdown`, `citations` or the numbers re-parses everything.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| A6  | Images                   | When `allowImage` admits a URL, an `image` inline node `{ src, alt }` and part `image` (`img`, `loading="lazy"`, `referrerpolicy="no-referrer"`). An image whose syntax is incomplete renders nothing, a trailing `!` included. WUI206 is reported once when `allowImage` admits `https://unknown-host.invalid/probe.png` (it admits any host).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| A7  | Parser limits            | Line-based: a block closes when the line that decides its end is complete; closed blocks are frozen and keep their objects, only the open tail is re-parsed. While the last line is incomplete up to two trailing blocks may be unstable (`data-stable` absent). A table's header row must start with `\|`; no lazy continuation lines; a tight list item renders its text without `p`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A8  | CodeBlock naming         | State `copied: CodeBlockCopyState` (`"idle" \| "copied" \| "failed"`). `copyText` may return nothing (copied at once). `measured()` is called by the binding from a ResizeObserver on `pre`. The `code` region's name without a language is `codeBlock.regionPlain` ("Code").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| A9  | Scroll plumbing          | `@weiui/core/ai` exports `scrollMetricsOf(element)` and `applyScrollInstruction(element, instruction)` for bindings. The jump button's `click` listener is Core's: it applies the instruction to the scroller it finds and focuses the last message when the button had focus. Core ignores its own scroll landing (and every step of a smooth glide) when deciding release.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| A10 | Part method signatures   | `getItemProps(index)`, `getTimeProps(dateTime?)` (emits `datetime`), `getAvatarProps(image?)` (`alt=""` for an image, else `aria-hidden`), `getBlockProps(block)`, `getLinkProps(node)`, `getImageProps(node)`, `getLineProps(index)`, `getTokenProps(token)`. React writes `datetime`/`referrerpolicy` as `dateTime`/`referrerPolicy`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A11 | React layer              | `MessageList` renders root › scroller › content (history status first, then the children) and the jump button; its context carries the list state so messages render again when it changes. `Message` takes an `index` (its place among loaded messages); without one it reads it from the page after mounting (no tab stop on the server). `MessageBody` maps `parts` through `render` (text parts default to StreamingText, `markdown` off for the user's) and reports WUI204 for a type with no renderer; WUI202 is reported for two messages with one id. `StreamingText` takes `text` (a text extending the last one is appended) or, through `useStreamingText` + `StreamingTextView`, `append`; blocks are memoised by object, so a settled block never renders again; the headless slots `renderCitation`/`renderCode` are read when a block renders. The styled layer (`@weiui/react/ai`) is generated from the blueprints (2026-12-17): `MessageBody`'s `part` slot `{ part, index }`, StreamingText's `citation`/`code` slots, MessageList's `jumpToLatest` slot; `ai.css` styles Core's attributes. |
| A12 | Scenarios and `article`  | The shared accessibility reader maps no implicit role for `article`; group A's scenarios find messages by element and assert only names, states and focus. In a test DOM every scroll is near the start (no heights), so a scroll asks for history; scenarios let it load. The `ai-code-block` fixture gives its `pre` the widths a browser would.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| A13 | CSS                      | Reversed scroller (`column-reverse`, `overflow-anchor: none`) keeps the newest message in view from the first paint; jump button fades with `@starting-style` and `display` `allow-discrete`; caret blinks with `steps(1)` over 1 s only under `prefers-reduced-motion: no-preference`; a user's author name is visually hidden; line numbers by CSS counter under `[data-line-numbers]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| A14 | Needs a real browser     | Scroll anchoring and growth compensation on real layout, stick-to-bottom while content grows (ResizeObserver), smooth jump-to-latest, overflow measurement of code, `column-reverse` first paint, the fade/blink motion and forced colors. Their logic is covered by Core tests against injected measurements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| A15 | Keys for runtimes        | Identity is given where structures are made, so React's `key`, Vue's `:key` and Svelte's keyed `each` use it: every inline node has `key` (its path in the block, `n0`, `n1.0`), table cells are `TableCell { key: "c0", inlines }`, rows and list items keep `r0`/`i0`, blocks `b0`; CodeBlock lines are `CodeLine { key: "l0", … }` with `CodeToken { key: "l0.t0" }`; `messagePartKeys(parts)` keys a message's parts (a tool call's `toolCallId`, a source's `sourceId`, else type and place among that type). A settled node keeps its object and its key across deltas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
