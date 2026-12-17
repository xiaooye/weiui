import type { TooltipGroup } from "@weiui/core";
import type { HTMLAttributes } from "svelte/elements";
import type { DialogButtonProps } from "../Dialog/types.ts";

export interface TooltipProps extends HTMLAttributes<HTMLSpanElement> {
  /** The tooltip's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Milliseconds between hover or focus and the opening. @default 0 */
  openDelay?: number;
  /** Milliseconds between leave or blur and the closing. @default 0 */
  closeDelay?: number;
  /** Called with the open state an interaction or a delay brings about. */
  onOpenChange?: (open: boolean) => void;
  /** Tooltips that share a group open without delay just after one of them closed. */
  group?: TooltipGroup;
}

/** The element the tooltip describes: its own `<button>`, or the element `child` renders. */
export interface TooltipTriggerProps extends DialogButtonProps {}

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {}
