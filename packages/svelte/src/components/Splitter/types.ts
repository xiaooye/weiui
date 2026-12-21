// Generated from packages/core/src/blueprint/components/splitter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 71b35b0bd07341ab
import type { SplitterOrientation } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SplitterProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "orientation" | "sizes" | "defaultSizes" | "onSizesChange" | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** `"horizontal"` sets the panels side by side; `"vertical"`, one above the other. */
  orientation?: SplitterOrientation;
  /**
   * The owner's sizes, while it holds one: shown as given, and changes are only reported.
   * `bind:sizes`.
   */
  sizes?: readonly number[];
  /**
   * The sizes at first, in percent, one per panel. Without them, or when the number of panels
   * changes, each panel takes its `defaultSize` and the rest share what is left evenly.
   */
  defaultSizes?: readonly number[];
  /** Called with the sizes an interaction asks for. */
  onSizesChange?: (sizes: readonly number[]) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * A panel of the splitter, and the separator after it (unless it is the last), which resizes it.
 */
export interface SplitterPanelProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "minSize" | "maxSize" | "defaultSize" | "collapsible" | "collapsedSize" | "label"
  > {
  /** Its smallest size, in percent. */
  minSize?: number;
  /** Its largest size, in percent. */
  maxSize?: number;
  /** Its size at first, in percent; without one, it shares what the others leave. */
  defaultSize?: number;
  /** Enter or a double click on a separator beside it collapses it, and again restores it. */
  collapsible?: boolean;
  /** Its size collapsed, in percent. */
  collapsedSize?: number;
  /**
   * Its name, which the separator after it takes; without one, the separator is named by the
   * panel's content.
   */
  label?: string;
  /** The content. */
  children?: Snippet;
}
