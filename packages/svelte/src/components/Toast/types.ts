// Generated from packages/core/src/blueprint/components/toast.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6eb7109cf650a126
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ToastProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "duration"
    | "variant"
    | "title"
    | "description"
    | "actionLabel"
    | "index"
    | "total"
    | "expanded"
    | "onDismiss"
    | "onAction"
  > {
  /** How long it stays once shown, in milliseconds; 0 or less stays until dismissed. */
  duration?: number;
  /** How it looks; a destructive or a warning toast is urgent, an alert. */
  variant?: "default" | "success" | "destructive" | "warning" | "loading";
  /** Its title; the `title` slot can stand in for it. A snippet can stand in for the text. */
  title?: string | Snippet;
  /**
   * Its description; the `description` slot can stand in for it. A snippet can stand in for the
   * text.
   */
  description?: string | Snippet;
  /** The label of its action button, shown while given: `action` runs it. */
  actionLabel?: string;
  /** Its place in the stack, oldest first. */
  index?: number;
  /** How many toasts the stack holds. */
  total?: number;
  /** Whether the stack is spread out. */
  expanded?: boolean;
  onDismiss?: () => void;
  onAction?: () => void;
}
