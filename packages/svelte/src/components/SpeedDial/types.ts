// Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e606c89f915ca773
import type { SpeedDialDirection, SpeedDialTriggerMode } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** The dial: its trigger, then its menu of the actions in its default slot. */
export interface SpeedDialProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "open"
    | "defaultOpen"
    | "label"
    | "direction"
    | "trigger"
    | "closeDelay"
    | "onInteractOutside"
    | "onOpenChange"
    | "icon"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The accessible name of the dial and of its menu of actions. */
  label?: string;
  direction?: SpeedDialDirection;
  trigger?: SpeedDialTriggerMode;
  /**
   * Milliseconds the dial stays open after the pointer leaves it, when it opens on hover: a grace
   * period for a pointer that strays and comes back.
   */
  closeDelay?: number;
  /**
   * Called when a press lands outside the dial (its trigger and its menu). Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}

/** The menu of actions, shown while the dial is open; the dial renders it. */
export interface SpeedDialMenuProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** An action: a menu item named by its label, its icon in its default slot. */
export interface SpeedDialActionProps
  extends Omit<SvelteHTMLElements["button"], "children" | "label"> {
  /** Its name. */
  label: string;
  /** The content. */
  children?: Snippet;
}
