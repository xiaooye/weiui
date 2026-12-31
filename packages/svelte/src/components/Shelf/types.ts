// Generated from packages/core/src/blueprint/components/shelf.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 82a19e426ff6c0a4
import type { ShelfSection } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of
 * which only those near the view are on the page. It stands in a ScrollArea.
 */
export interface ShelfProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "sections"
    | "folds"
    | "defaultFolds"
    | "minItemWidth"
    | "maxLanes"
    | "lanes"
    | "gap"
    | "estimateSize"
    | "overscan"
    | "current"
    | "label"
    | "headingLevel"
    | "onFoldsChange"
    | "onReachEnd"
  > {
  sections: readonly ShelfSection[];
  /**
   * The owner's folds, while it holds one: shown as given, and changes are only reported.
   * `bind:folds`.
   */
  folds?: Readonly<Record<string, boolean>>;
  /** What is folded (`true`) or opened at first, by the section's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** The least an entry is wide, in pixels: there are as many side by side as fit. */
  minItemWidth?: number;
  /** The most side by side. */
  maxLanes?: number;
  /** How many side by side, whatever the width. */
  lanes?: number;
  /** The room between two entries, in pixels. */
  gap?: number;
  /** How tall an entry is at a width, until one has been on the page. */
  estimateSize?: (width: number) => number;
  overscan?: number;
  /**
   * The entry the reader is at, by its ID: its section is open, and the shelf opens with it in
   * the middle of the view.
   */
  current?: string;
  label?: string;
  /** The level of the sections' headings in the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Called with the folds an interaction asks for. */
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  onReachEnd?: () => void;
  /** The content. */
  children?: Snippet<[{ id: string }]>;
}
