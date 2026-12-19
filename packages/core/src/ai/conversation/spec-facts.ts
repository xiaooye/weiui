import type { ComponentFacts } from "../../spec/types";

/**
 * Group A's facts for the specification (`src/spec/facts.ts` spreads them in), keyed by the
 * specification's name (`MessageList`…): above all `scenarios`, the ids of its behavior scenarios.
 */
export const conversationFacts: Readonly<Record<string, ComponentFacts>> = {
  MessageList: {
    scenarios: [
      "log-is-named-and-not-live",
      "messages-are-articles-named-by-author",
      "articles-carry-position",
      "one-tab-stop-on-latest",
      "page-down-and-up-move-between-messages",
      "home-end-move-to-first-and-last",
      "ctrl-end-leaves-to-prompt",
      "scrolling-up-shows-jump-to-latest",
      "unseen-count-in-jump-button-name",
      "jump-to-latest-focuses-last-message",
      "history-load-keeps-focus",
      "history-load-is-announced",
      "loading-history-keeps-the-reading-position",
      // The announcer's (§13, R13): MessageList renders the provider when none is above it.
      "regions-present-at-load",
      "same-text-twice-is-said-twice",
      "content-before-status-in-one-flush",
    ],
  },
  Message: {
    scenarios: [
      "streaming-message-is-busy",
      "status-text-for-error-and-stopped",
      "actions-group-named",
      "user-message-is-not-announced",
      "hydration-announces-nothing",
    ],
  },
  StreamingText: {
    scenarios: [
      "status-mode-says-responding-then-complete",
      "stopped-says-stopped",
      "error-is-assertive-with-reason",
      "sentences-mode-says-whole-sentences-only",
      "complete-mode-says-text-once",
      "open-fence-renders-as-code",
      "partial-link-is-not-a-link",
      "unsafe-link-is-text",
      "external-link-says-new-tab",
      "raw-html-is-text",
      "image-is-text-by-default",
      "headings-are-offset",
      "user-text-is-literal",
    ],
  },
  CodeBlock: {
    scenarios: [
      "copy-button-named-and-announces-copied",
      "wrap-is-a-pressed-toggle",
      "overflowing-code-is-a-focusable-named-region",
      "language-shown",
    ],
  },
};

/**
 * Where group A's parts sit (`src/spec/parents.ts` spreads them in), by `data-wui-component`:
 * child part → the part that holds it, `null` for a sibling of the top part.
 */
export const conversationParents: Readonly<
  Record<string, Readonly<Record<string, string | null>>>
> = {
  "message-list": { content: "scroller", historyStatus: "content" },
  "streaming-text": {
    link: "block",
    newTab: "link",
    host: "block",
    image: "block",
    caret: "block",
  },
  "code-block": { language: "header", copy: "header", wrap: "header", line: "code" },
};
