import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes, HTMLDialogAttributes } from "svelte/elements";

export interface DialogProps {
  /** The dialog's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the dialog holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state: `bind:open`. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the rest of the page is out of reach while it is open. @default true */
  modal?: boolean;
  children?: Snippet;
}

/** A trigger or close button: its own `<button>`, or the element `child` renders with `props`. */
export interface DialogButtonProps extends HTMLButtonAttributes {
  /** Renders the element in place of the part's own `<button>`: spread `props` on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DialogTriggerProps extends DialogButtonProps {}
export interface DialogCloseProps extends DialogButtonProps {}

export interface DialogContentProps extends HTMLDialogAttributes {
  /** Width of the dialog. @default "md" */
  size?: "sm" | "md" | "lg" | "full";
}

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {}
export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {}
