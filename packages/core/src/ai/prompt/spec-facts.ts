import type { ComponentFacts } from "../../spec/types";

/**
 * Group B's facts for the specification (`src/spec/facts.ts` spreads them in), keyed by the
 * specification's name: above all `scenarios`, the ids of its behavior scenarios.
 */
export const promptFacts: Readonly<Record<string, ComponentFacts>> = {
  PromptInput: {
    scenarios: [
      "textarea-named-and-described-by-hint",
      "enter-sends",
      "shift-enter-adds-newline",
      "mod-enter-sends",
      "enter-while-composing-does-not-send",
      "blank-prompt-does-not-send",
      "send-becomes-stop-keeping-focus",
      "stop-click-stops",
      "typing-allowed-while-streaming",
      "enter-while-streaming-explains",
      "focus-stays-in-textarea-after-send",
      "submits-without-a-handler",
      "a-replaced-handler-is-the-one-called",
    ],
  },
  PromptAttachments: {
    scenarios: [
      "pick-button-named",
      "paste-file-attaches",
      "drop-file-attaches",
      "rejected-file-says-why",
      "progress-reads-percent",
      "failed-upload-reads-error-and-offers-retry",
      "remove-button-named-per-file",
      "remove-moves-focus-to-neighbour",
    ],
  },
  PromptTrigger: {
    scenarios: [
      "slash-at-start-opens-commands",
      "slash-mid-text-does-not-open",
      "at-opens-mentions",
      "textbox-points-at-listbox-while-open",
      "arrows-move-active-option",
      "enter-inserts-and-does-not-send",
      "tab-inserts",
      "escape-closes-and-keeps-text",
      "space-closes-mentions",
      "backspace-over-trigger-closes",
      "result-count-announced",
      "no-matches-shown",
    ],
  },
  PromptSuggestions: {
    scenarios: ["group-named", "click-fills-prompt-and-focuses-it", "click-sends-in-send-mode"],
  },
};

/**
 * Where group B's parts sit (`src/spec/parents.ts` spreads them in), by `data-wui-component`:
 * child part → the part that holds it, `null` for a sibling of the top part.
 */
export const promptParents: Readonly<Record<string, Readonly<Record<string, string | null>>>> = {
  "prompt-input": { submit: "toolbar" },
  // No root of its own: its parts go where the prompt puts them, the items inside the list.
  "prompt-attachments": {
    input: null,
    list: null,
    item: "list",
    itemName: "item",
    itemProgress: "item",
    itemError: "item",
    itemRetry: "item",
    itemRemove: "item",
    dropOverlay: null,
    rejections: null,
  },
  "prompt-trigger": {
    listbox: "popup",
    item: "listbox",
    itemLabel: "item",
    itemDescription: "item",
    status: "popup",
  },
};
