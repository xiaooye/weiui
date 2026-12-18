import type { ComponentFacts } from "../../spec/types";

/**
 * Group C's facts for the specification (`src/spec/facts.ts` spreads them in), keyed by the
 * specification's name (`MessageList`…): above all `scenarios`, the ids of its behavior scenarios.
 */
export const activityFacts: Readonly<Record<string, ComponentFacts>> = {
  ToolCall: {
    keyboard: [{ part: "trigger", keys: ["Enter", "Space"], effect: "toggles input and output" }],
    scenarios: [
      "trigger-is-collapsed-button-naming-tool-and-status",
      "click-expands-input-and-output",
      "failure-announced",
      "approval-visible-while-collapsed",
      "long-output-shortened-with-show-all",
      "output-is-text-not-markup",
    ],
  },
  Reasoning: {
    keyboard: [{ part: "trigger", keys: ["Enter", "Space"], effect: "toggles the reasoning" }],
    scenarios: [
      "collapsed-initially",
      "named-thinking-while-streaming",
      "named-with-duration-when-done",
      "enter-and-space-toggle",
      "reasoning-text-never-announced",
    ],
  },
  Citations: {
    keyboard: [
      { part: "marker", keys: ["Enter"], effect: "moves focus to the source in the list" },
      { part: "marker", keys: ["Escape"], effect: "hides the preview; focus stays" },
    ],
    scenarios: [
      "marker-is-link-named-source-n",
      "focus-shows-preview-as-description",
      "escape-hides-preview-and-keeps-focus",
      "pointer-can-move-onto-preview",
      "enter-moves-focus-to-source",
      "sources-list-named",
      "missing-source-is-text",
    ],
  },
  Confirmation: {
    keyboard: [
      { part: "deny", keys: ["Enter", "Space"], effect: "denies" },
      { part: "approve", keys: ["Enter", "Space"], effect: "approves (a held-down key does not)" },
      { part: "root", keys: ["Escape"], effect: "dialog presentation only: denies" },
    ],
    scenarios: [
      "region-named-and-described",
      "announced-without-taking-focus",
      "focus-on-appear-goes-to-deny",
      "destructive-never-focuses-approve-first",
      "approve-disables-buttons-until-resolved",
      "decision-moves-focus-to-result",
      "still-pending-after-time-passes",
      "enter-outside-buttons-does-nothing",
      "approve-unavailable-while-arguments-stream",
      "dialog-is-alertdialog-with-deny-focused",
      "dialog-escape-denies",
    ],
  },
  TaskList: {
    scenarios: [
      "list-named-with-progress",
      "items-read-their-status",
      "in-progress-is-current-step",
      "nested-tasks-in-nested-list",
      "failure-announced",
      "finish-announced",
    ],
  },
  UsageMeter: {
    scenarios: [
      "meter-named-with-value-text",
      "level-in-text-not-color-alone",
      "crossing-warn-announced",
    ],
  },
  MessageFeedback: {
    scenarios: [
      "group-of-toggle-buttons",
      "down-reveals-reason-form-without-moving-focus",
      "pressing-again-clears",
      "submit-announces-thanks",
    ],
  },
  SourceCard: {
    scenarios: ["card-is-one-link-named-by-title", "kind-and-host-describe", "button-when-no-url"],
  },
  ResponseError: {
    scenarios: [
      "error-text-and-retry-button",
      "retry-disabled-while-retrying",
      "details-disclosure",
    ],
  },
  WorkingStatus: {
    scenarios: [
      "status-role-with-label",
      "no-progress-value-exposed",
      "label-change-heard-once",
      "reminder-after-interval",
    ],
  },
};

/**
 * Where group C's parts sit (`src/spec/parents.ts` spreads them in), by `data-wui-component`:
 * child part → the part that holds it, `null` for a sibling of the top part.
 */
export const activityParents: Readonly<Record<string, Readonly<Record<string, string | null>>>> = {
  "tool-call": {
    name: "trigger",
    summary: "trigger",
    status: "trigger",
    statusIcon: "status",
    input: "content",
    inputLabel: "input",
    inputValue: "input",
    output: "content",
    outputLabel: "output",
    outputValue: "output",
    truncated: "content",
    showAll: "content",
  },
  reasoning: { elapsed: "trigger", redacted: "content" },
  citations: {
    anchor: null,
    marker: "anchor",
    preview: "anchor",
    previewTitle: "preview",
    previewHost: "preview",
    previewSnippet: "preview",
    sources: null,
    sourcesHeading: "sources",
    sourcesList: "sources",
    source: "sourcesList",
    sourceLink: "source",
    sourceHost: "source",
    sourceKind: "source",
    newTab: "sourceLink",
  },
  confirmation: { deny: "actions", edit: "actions", approve: "actions" },
  "task-list": {
    heading: "header",
    progress: "header",
    item: "list",
    itemIcon: "item",
    itemStatus: "item",
    itemTitle: "item",
    itemDetail: "item",
    sublist: "item",
  },
  "usage-meter": { bar: "track" },
  "message-feedback": {
    reasonLabel: "form",
    reasons: "form",
    reason: "reasons",
    comment: "form",
    submit: "form",
  },
};
