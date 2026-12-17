import { activityFacts } from "../ai/activity/spec-facts";
import { conversationFacts } from "../ai/conversation/spec-facts";
import { promptFacts } from "../ai/prompt/spec-facts";
import type { ComponentFacts } from "./types";

/**
 * Per-component facts a controller cannot report by being called, keyed by the specification's
 * name (`Accordion`, `Select`…). `pnpm spec:update` copies each into its entry's `facts`.
 *
 * A fact goes in with the work that establishes it, never as a guess. `scenarios` names the
 * behavior scenarios of `packages/scenarios` that every runtime runs; React's run checks that this
 * list and the scenarios agree. Server-rendering safety comes with a check that renders the parts
 * on the server.
 */
export const componentFacts: Readonly<Record<string, ComponentFacts>> = {
  Accordion: {
    scenarios: [
      "headers-are-collapsed-buttons-in-headings",
      "click-toggles-panel",
      "enter-and-space-toggle",
      "single-keeps-one-open",
      "multiple-keeps-several-open",
      "arrows-move-between-headers",
      "home-end-move-to-first-and-last",
      "tab-visits-enabled-headers",
      "disabled-header-stays-collapsed",
    ],
  },
  Checkbox: {
    scenarios: [
      "named-with-state",
      "click-toggles",
      "space-toggles",
      "mixed-becomes-checked",
      "disabled-is-inert",
    ],
  },
  Combobox: {
    scenarios: [
      "field-with-list-autocomplete",
      "typing-filters",
      "arrow-down-activates-first-option",
      "arrows-move",
      "enter-chooses",
      "click-chooses",
      "chosen-option-reads-selected",
      "escape-closes-and-keeps-text",
      "disabled-option-is-inert",
      "outside-press-closes",
    ],
  },
  Dialog: {
    scenarios: [
      "closed-initially",
      "click-opens-with-focus-inside",
      "enter-and-space-open",
      "escape-closes-and-returns-focus",
      "close-button-returns-focus",
      "tab-stays-inside",
    ],
  },
  Menu: {
    scenarios: [
      "closed-initially",
      "click-opens",
      "enter-opens-on-first-item",
      "space-opens-on-first-item",
      "arrow-down-opens-on-first-item",
      "arrow-up-opens-on-last-item",
      "arrows-skip-disabled-and-wrap",
      "home-end-move-to-first-and-last",
      "type-ahead",
      "enter-chooses-and-returns-focus",
      "space-chooses",
      "click-chooses",
      "disabled-item-is-inert",
      "escape-closes-and-returns-focus",
      "tab-closes-and-moves-on",
      "checkbox-item-toggles",
      "outside-press-closes",
    ],
  },
  Popover: {
    scenarios: [
      "closed-initially",
      "click-opens-with-focus-inside",
      "enter-opens",
      "escape-closes-and-returns-focus",
      "close-button-returns-focus",
      "trigger-toggles",
      "outside-press-closes-and-keeps-focus",
    ],
  },
  Select: {
    scenarios: [
      "closed-initially",
      "click-toggles-listbox",
      "arrow-down-opens-on-first-option",
      "enter-and-space-open",
      "focus-stays-on-combobox",
      "arrows-move",
      "home-end-move-to-first-and-last",
      "type-ahead",
      "enter-chooses-and-returns-focus",
      "space-chooses",
      "click-chooses-and-returns-focus",
      "escape-closes-without-choosing",
      "disabled-option-is-inert",
      "outside-press-closes",
    ],
  },
  Switch: {
    scenarios: ["named-with-state", "click-toggles", "space-toggles", "disabled-is-inert"],
  },
  Tabs: {
    scenarios: [
      "structure",
      "tab-enters-on-selected-then-panel",
      "arrows-select",
      "arrows-skip-disabled-and-wrap",
      "home-end-select-first-and-last",
      "click-selects",
      "disabled-tab-is-inert",
    ],
  },
  Tooltip: {
    scenarios: [
      "hidden-initially",
      "hover-shows-and-describes",
      "pointer-leave-hides",
      "focus-shows",
      "blur-hides",
      "escape-hides-and-keeps-focus",
    ],
  },
  ...conversationFacts,
  ...promptFacts,
  ...activityFacts,
};
