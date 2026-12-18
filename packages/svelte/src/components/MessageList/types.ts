// Generated from packages/core/src/blueprint/components/ai/message-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 28cfdff0b0c71a17
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot
 * replaces the jump button's visible label.
 */
export interface MessageListProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "label"
    | "labelledBy"
    | "count"
    | "total"
    | "moreHistory"
    | "loadingHistory"
    | "historyThreshold"
    | "stickThreshold"
    | "announce"
    | "onLoadHistory"
    | "onStuckChange"
    | "onRequestVisible"
    | "onLeave"
    | "jumpToLatest"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The list's name. */
  label?: string;
  /** The id of the element that names the list. */
  labelledBy?: string;
  /** How many messages are loaded. */
  count: number;
  /** How many messages the whole conversation has, when known. */
  total?: number;
  /** Whether earlier messages can still be loaded. */
  moreHistory?: boolean;
  /** Whether earlier messages are being loaded now. */
  loadingHistory?: boolean;
  /** How close to the start, in pixels, asks for history. */
  historyThreshold?: number;
  /** How close to the end, in pixels, still counts as at the end. */
  stickThreshold?: number;
  /**
   * How much of a response is spoken; the provider's when absent (the provider it renders is
   * given it).
   */
  announce?: "status" | "sentences" | "complete";
  onLoadHistory?: () => void;
  onStuckChange?: (stuck: boolean) => void;
  onRequestVisible?: (index: number) => void;
  onLeave?: (direction: "before" | "after") => void;
  /** The content. */
  children?: Snippet;
  /** The content of its jumpToLatest slot. */
  jumpToLatest?: Snippet;
}
