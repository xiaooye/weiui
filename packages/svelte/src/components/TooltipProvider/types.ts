// Generated from packages/core/src/blueprint/components/tooltip-provider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c21ef0ece4a37a9e
import type { Snippet } from "svelte";

/**
 * Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once.
 * Every Tooltip inside it belongs to its group.
 */
export interface TooltipProviderProps {
  /**
   * Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its
   * own.
   */
  openDelay?: number;
  /** Milliseconds after the last tooltip closed in which the next opens at once. */
  skipDelayDuration?: number;
  /** The content. */
  children?: Snippet;
}
