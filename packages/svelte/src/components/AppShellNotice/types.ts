// Generated from packages/core/src/blueprint/components/app-shell-notice.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 825ab62ea144335f
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * One line at the edge of the dock, in the middle of the content, or of the pane open over it.
 * Keep it on the page, closed, and open it with its words: it keeps no time of its own.
 */
export interface AppShellNoticeProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "open" | "label" | "action" | "urgent" | "above" | "onAction" | "onHold"
  > {
  /** Whether it says something. */
  open?: boolean;
  /** What it says. */
  label?: string;
  /** What can be done about it, as a button after the words: "Undo". */
  action?: string;
  /** Has a screen reader say it at once, over what it is reading: something was not saved. */
  urgent?: boolean;
  /**
   * What floats over the page at that edge, such as a small window that goes on playing: the line
   * stands above one it would cover.
   */
  above?: readonly Element[];
  onAction?: () => void;
  onHold?: (held: boolean) => void;
}
