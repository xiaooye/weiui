/*
 * Every built-in string of the AI components, keyed (docs/design/ai-components.md §10), and
 * `aiText`, which picks one, plural form and all, and fills in its values.
 *
 * Three sections, one per group: each group adds the strings it needs to its own section and edits
 * no other. A key with `_one` / `_other` variants is a plural; `aiText` takes it without the suffix.
 * Strings name no direction ("left", "right"): layout is logical.
 */

/* ── Section A: Conversation (MessageList, Message, StreamingText, CodeBlock) ──────────────── */
const conversationStrings = {
  "messageList.label": "Conversation",
  "messageList.jumpToLatest": "Jump to latest",
  "messageList.jumpToLatestUnseen_one": "Jump to latest, {count} new message",
  "messageList.jumpToLatestUnseen_other": "Jump to latest, {count} new messages",
  "messageList.loadingHistory": "Loading earlier messages",
  "messageList.historyStart": "Start of conversation",
  "messageList.historyLoaded_one": "{count} earlier message loaded",
  "messageList.historyLoaded_other": "{count} earlier messages loaded",
  "message.author.user": "You",
  "message.author.assistant": "Assistant",
  "message.author.system": "System",
  "message.author.tool": "Tool",
  "message.status.pending": "Sending",
  "message.status.stopped": "Stopped",
  "message.status.error": "Response failed",
  "message.actions": "Message actions",
  "announce.responding": "Responding",
  "announce.complete": "Response complete",
  "announce.stopped": "Response stopped",
  "announce.error": "Response failed",
  "announce.errorWithReason": "Response failed: {reason}",
  "streamingText.newTab": "(opens in a new tab)",
  "streamingText.image": "Image: {alt}",
  "streamingText.codeSummary_one": "Code, {language}, {count} line",
  "streamingText.codeSummary_other": "Code, {language}, {count} lines",
  "streamingText.codeSummaryPlain_one": "Code, {count} line",
  "streamingText.codeSummaryPlain_other": "Code, {count} lines",
  "streamingText.tableSummary": "Table, {columns} columns, {rows} rows",
  "codeBlock.copy": "Copy code",
  "codeBlock.copied": "Copied",
  "codeBlock.copyFailed": "Couldn't copy",
  "codeBlock.wrap": "Wrap lines",
  "codeBlock.region": "{language} code",
  "codeBlock.regionPlain": "Code",
} as const;
/* ── End of section A ─────────────────────────────────────────────────────────────────────── */

/* ── Section B: Prompt input (PromptInput, PromptAttachments, PromptTrigger, PromptSuggestions) */
const promptStrings = {
  "prompt.form": "Send a message",
  "prompt.label": "Message",
  "prompt.hint": "Enter to send, Shift+Enter for a new line",
  "prompt.hintModEnter": "Control+Enter or Command+Enter to send",
  "prompt.send": "Send message",
  "prompt.stop": "Stop response",
  "prompt.busy": "A response is in progress. Wait for it, or stop it",
  "attachments.pick": "Attach files",
  "attachments.list": "Attachments",
  "attachments.drop": "Drop files to attach",
  "attachments.uploading": "Uploading {name}, {percent}%",
  "attachments.uploadingUnknown": "Uploading {name}",
  "attachments.remove": "Remove {name}",
  "attachments.retry": "Retry {name}",
  "attachments.added_one": "{name} attached",
  "attachments.added_other": "{count} files attached",
  "attachments.removed": "{name} removed",
  "attachments.failed": "{name} failed to upload",
  "attachments.failedWithReason": "{name} failed to upload: {reason}",
  "attachments.errorUnknown": "Upload failed",
  "attachments.rejected.size": "{name} is larger than {max}",
  "attachments.rejected.type": "{name} is not a supported file type",
  "attachments.rejected.count_one": "Only {count} file can be attached",
  "attachments.rejected.count_other": "Only {count} files can be attached",
  "trigger.results_one": "{count} result",
  "trigger.results_other": "{count} results",
  "trigger.empty": "No matches",
  "trigger.loading": "Loading",
  "suggestions.label": "Suggestions",
} as const;
/* ── End of section B ─────────────────────────────────────────────────────────────────────── */

/* ── Section C: Agent activity (ToolCall … WorkingStatus) ─────────────────────────────────── */
const activityStrings = {
  "toolCall.status.pending": "Preparing",
  "toolCall.status.running": "Running",
  "toolCall.status.awaiting-approval": "Needs approval",
  "toolCall.status.succeeded": "Done",
  "toolCall.status.failed": "Failed",
  "toolCall.status.denied": "Denied",
  "toolCall.input": "Input",
  "toolCall.output": "Output",
  "toolCall.error": "Error",
  "toolCall.showAll": "Show all",
  "toolCall.truncated": "Shortened to {count} characters",
  "toolCall.announce.failed": "{name} failed",
  "reasoning.streaming": "Thinking",
  "reasoning.done_one": "Thought for {count} second",
  "reasoning.done_other": "Thought for {count} seconds",
  "reasoning.doneNoTime": "Thoughts",
  "reasoning.redacted": "Some reasoning is hidden",
  "reasoning.elapsed": "{seconds} s",
  "citation.marker": "Source {index}",
  "citation.sources": "Sources",
  "confirmation.approve": "Approve",
  "confirmation.deny": "Deny",
  "confirmation.edit": "Edit",
  "confirmation.irreversible": "This can't be undone.",
  "confirmation.approved": "Approved",
  "confirmation.denied": "Denied",
  "confirmation.edited": "Edited",
  "confirmation.announce": "Approval needed: {title}",
  "taskList.label": "Plan",
  "taskList.progress": "{done} of {total} done",
  "taskList.status.pending": "Not started",
  "taskList.status.in-progress": "In progress",
  "taskList.status.done": "Done",
  "taskList.status.failed": "Failed",
  "taskList.announce.failed": "{title} failed",
  "taskList.announce.done": "{title} done",
  "taskList.finished": "Plan finished: {done} of {total} done",
  "usage.label": "Context used",
  "usage.valueText": "{used} of {max} tokens used, {percent}",
  "usage.level.warn": "Almost full",
  "usage.level.critical": "Nearly full",
  "usage.announce.warn": "Context almost full",
  "usage.announce.critical": "Context nearly full",
  "feedback.label": "Rate this response",
  "feedback.up": "Good response",
  "feedback.down": "Bad response",
  "feedback.reasonLabel": "What could be better?",
  "feedback.comment": "Comment",
  "feedback.submit": "Send feedback",
  "feedback.thanks": "Thanks for your feedback",
  "sourceCard.kind.web": "Web page",
  "sourceCard.kind.file": "File",
  "sourceCard.kind.artifact": "Artifact",
  "responseError.title": "Something went wrong",
  "responseError.retry": "Retry",
  "responseError.retrying": "Retrying",
  "responseError.details": "Details",
  "working.label": "Working",
  "working.still": "Still working",
  "working.elapsed": "{seconds} s",
} as const;
/* ── End of section C ─────────────────────────────────────────────────────────────────────── */

/** The English default of every key, all three sections together. */
export const AI_STRINGS = {
  ...conversationStrings,
  ...promptStrings,
  ...activityStrings,
} as const;

/** The CLDR plural categories a plural key may have a variant for. */
export type AiPluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

type DefaultKey = keyof typeof AI_STRINGS;
type BaseOf<Key> = Key extends `${infer Base}_${AiPluralCategory}` ? Base : Key;
type PluralBase = DefaultKey extends infer Key
  ? Key extends `${infer Base}_${AiPluralCategory}`
    ? Base
    : never
  : never;

/**
 * The whole string table: every default key, and any plural category a translation adds to a
 * plural key (`messageList.historyLoaded_few`).
 */
export type AiStrings = { readonly [Key in DefaultKey]: string } & {
  readonly [Key in `${PluralBase}_${AiPluralCategory}`]?: string;
};

/** Every key of the table, plural variants spelled out. */
export type AiStringKey = keyof AiStrings;

/** A key as `aiText` takes it: a plural without its `_one` / `_other` suffix. */
export type AiTextKey = BaseOf<DefaultKey>;

/** The values a string's `{placeholders}` take. Numbers are formatted for the locale. */
export type AiTextValues = Readonly<Record<string, string | number>>;

type Table = Readonly<Record<string, string | undefined>>;

function isPlural(key: string): boolean {
  return `${key}_other` in AI_STRINGS;
}

function template(key: string, values: AiTextValues | undefined, own: Table, locale: string) {
  const defaults = AI_STRINGS as Table;
  if (!isPlural(key)) return own[key] ?? defaults[key] ?? key;
  const count = values?.count;
  const category = typeof count === "number" ? new Intl.PluralRules(locale).select(count) : "other";
  // The owner's `_other` comes before an English default of the exact form: a translation into a
  // language with fewer forms than English is never patched with an English one. A form the owner
  // holds only because its table starts from the English one (a provider's merged table) is
  // English, not the owner's.
  const owned = (form: string) => (own[form] === defaults[form] ? undefined : own[form]);
  return (
    owned(`${key}_${category}`) ??
    owned(`${key}_other`) ??
    defaults[`${key}_${category}`] ??
    defaults[`${key}_other`] ??
    key
  );
}

/**
 * The string for `key`, with `overrides` over the English defaults: `{name}` placeholders filled
 * from `values` (numbers formatted with `Intl.NumberFormat(locale)`), and for a plural key the
 * variant `Intl.PluralRules(locale)` picks for `values.count`, falling back to `_other`. A
 * placeholder with no value stays as written.
 */
export function aiText(
  key: AiTextKey,
  values?: AiTextValues,
  overrides: Partial<AiStrings> = {},
  locale = "en",
): string {
  const text = template(key, values, overrides as Table, locale);
  if (values === undefined) return text;
  let format: Intl.NumberFormat | undefined;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    if (value === undefined) return whole;
    if (typeof value === "string") return value;
    format ??= new Intl.NumberFormat(locale);
    return format.format(value);
  });
}
