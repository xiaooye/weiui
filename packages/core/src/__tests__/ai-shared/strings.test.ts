import { describe, expect, it } from "vitest";
import { AI_STRINGS, type AiStringKey, aiText, aiTextFor } from "../../ai";

/** The table of docs/design/ai-components.md §10, key by key, as the groups were promised it. */
const SPECIFIED: Readonly<Record<string, string>> = {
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
  "attachments.remove": "Remove {name}",
  "attachments.retry": "Retry {name}",
  "attachments.added_one": "{name} attached",
  "attachments.added_other": "{count} files attached",
  "attachments.removed": "{name} removed",
  "attachments.failed": "{name} failed to upload",
  "attachments.rejected.size": "{name} is larger than {max}",
  "attachments.rejected.type": "{name} is not a supported file type",
  "attachments.rejected.count_one": "Only {count} file can be attached",
  "attachments.rejected.count_other": "Only {count} files can be attached",
  "trigger.results_one": "{count} result",
  "trigger.results_other": "{count} results",
  "trigger.empty": "No matches",
  "trigger.loading": "Loading",
  "suggestions.label": "Suggestions",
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
};

describe("AI strings", () => {
  it("hold every key the specification lists, with its English default", () => {
    for (const [key, text] of Object.entries(SPECIFIED))
      expect(AI_STRINGS[key as keyof typeof AI_STRINGS], key).toBe(text);
  });

  it("give both forms of every plural, and name no direction", () => {
    const keys = Object.keys(AI_STRINGS);
    for (const key of keys) {
      const plural = /^(.*)_(one|other)$/.exec(key);
      if (plural)
        expect(keys, key).toContain(`${plural[1]}_${plural[2] === "one" ? "other" : "one"}`);
      expect(AI_STRINGS[key as AiStringKey & keyof typeof AI_STRINGS]).not.toMatch(
        /\b(left|right)\b/i,
      );
    }
  });

  it("fill placeholders, numbers formatted for the locale", () => {
    expect(aiText("announce.errorWithReason", { reason: "timeout" })).toBe(
      "Response failed: timeout",
    );
    expect(aiText("toolCall.truncated", { count: 20000 })).toBe("Shortened to 20,000 characters");
    expect(aiText("toolCall.truncated", { count: 20000 }, {}, "de")).toBe(
      "Shortened to 20.000 characters",
    );
    expect(aiText("citation.marker")).toBe("Source {index}");
  });

  it("pick the plural form for the count, and _other without one", () => {
    expect(aiText("messageList.historyLoaded", { count: 1 })).toBe("1 earlier message loaded");
    expect(aiText("messageList.historyLoaded", { count: 3 })).toBe("3 earlier messages loaded");
    expect(aiText("messageList.historyLoaded", { count: 0 })).toBe("0 earlier messages loaded");
    expect(aiText("reasoning.done")).toBe("Thought for {count} seconds");
  });

  it("take overrides over the defaults, any CLDR category included", () => {
    const russian = {
      "messageList.historyLoaded_one": "Загружено {count} сообщение",
      "messageList.historyLoaded_few": "Загружено {count} сообщения",
      "messageList.historyLoaded_many": "Загружено {count} сообщений",
      "messageList.historyLoaded_other": "Загружено {count} сообщения",
      "trigger.empty": "Нет совпадений",
    };
    expect(aiText("trigger.empty", undefined, russian, "ru")).toBe("Нет совпадений");
    expect(aiText("messageList.historyLoaded", { count: 1 }, russian, "ru")).toBe(
      "Загружено 1 сообщение",
    );
    expect(aiText("messageList.historyLoaded", { count: 3 }, russian, "ru")).toBe(
      "Загружено 3 сообщения",
    );
    expect(aiText("messageList.historyLoaded", { count: 5 }, russian, "ru")).toBe(
      "Загружено 5 сообщений",
    );
  });

  it("fall back to the owner's _other before an English form", () => {
    const japanese = { "trigger.results_other": "{count} 件" };
    expect(aiText("trigger.results", { count: 1 }, japanese, "ja")).toBe("1 件");
    // A tweak of one English form leaves the others as they were.
    const tweak = { "trigger.results_one": "One result" };
    expect(aiText("trigger.results", { count: 1 }, tweak)).toBe("One result");
    expect(aiText("trigger.results", { count: 2 }, tweak)).toBe("2 results");
  });

  it("bind to a controller's live strings and locale", () => {
    let strings = {};
    const text = aiTextFor({ strings: () => strings, locale: "en" });
    expect(text("working.label")).toBe("Working");
    strings = { "working.label": "Busy" };
    expect(text("working.label")).toBe("Busy");
    expect(aiTextFor({})("working.elapsed", { seconds: 1234 })).toBe("1,234 s");
  });
});
