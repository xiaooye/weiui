// Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6bb2d5c89d68d856
import type {
  CaretMeasure,
  PromptTriggerItem as CorePromptTriggerItem,
  PromptTriggerDefinition,
} from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no
 * element of its own. `onSelect` may answer `false` to write nothing (a command that runs at
 * once).
 */
export interface PromptTriggerProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  triggers: readonly PromptTriggerDefinition[];
  /** An item was chosen. `false` skips the insertion: a command that runs at once. */
  onSelect?: (kind: string, item: CorePromptTriggerItem) => unknown;
  /** The arrow keys wrap around the list. */
  loop?: boolean;
  /** Where the caret is drawn, for `placeAt`. */
  measureCaret?: CaretMeasure;
  onQueryChange?: (kind: string, query: string) => void;
  /** The content. */
  children?: Snippet;
}

/**
 * The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No
 * matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and
 * the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index
 * }`) replaces only each item's content.
 */
export interface PromptTriggerPopupProps
  extends Omit<SvelteHTMLElements["div"], "children" | "item"> {
  /** The content. */
  children?: Snippet;
  /** The content of its item slot. */
  item?: Snippet<
    [
      {
        item: NonNullable<readonly CorePromptTriggerItem[]> extends readonly (infer Each)[]
          ? Each
          : unknown;
        index: number;
      },
    ]
  >;
}

/**
 * One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By
 * default its label, then its description.
 */
export interface PromptTriggerItemProps
  extends Omit<SvelteHTMLElements["div"], "children" | "index"> {
  /** Its place among the items shown. */
  index: number;
  /** The content. */
  children?: Snippet;
}

/**
 * The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
 */
export interface PromptTriggerEmptyProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}
