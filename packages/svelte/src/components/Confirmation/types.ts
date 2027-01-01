// Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 95b3c08abafce48c
import type { ConfirmationStatus } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ConfirmationProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "title"
    | "description"
    | "destructive"
    | "status"
    | "streaming"
    | "approveLabel"
    | "denyLabel"
    | "editLabel"
    | "presentation"
    | "focusOnAppear"
    | "initialFocus"
    | "announce"
    | "variant"
    | "onApprove"
    | "onDeny"
    | "onEdit"
    | "details"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  title: string;
  description?: string;
  /** Whether the action cannot be undone: a warning, a danger Approve, Deny always first. */
  destructive?: boolean;
  /** The owner's: the choice once it has acted on it. */
  status: ConfirmationStatus;
  /**
   * Whether the action's arguments are still arriving. Approve does nothing until they are
   * complete: no one approves what they have not seen whole.
   */
  streaming?: boolean;
  approveLabel?: string;
  denyLabel?: string;
  editLabel?: string;
  presentation?: "inline" | "dialog";
  /** Whether focus moves to it when it appears; a dialog always takes it. */
  focusOnAppear?: boolean;
  /** The button focus goes to. "approve" is ignored on a destructive confirmation. */
  initialFocus?: "deny" | "approve";
  /** Whether it says "Approval needed: …" and the decision. */
  announce?: boolean;
  /**
   * `framed`: a card of its own, its edge in the color of a warning. `bare`: no edge, ground or
   * padding, where what holds it has them; a dialog is framed always.
   */
  variant?: "framed" | "bare";
  onApprove?: () => void;
  onDeny?: () => void;
  onEdit?: () => void;
  /** The content. */
  children?: Snippet;
  /** The content of its details slot. */
  details?: Snippet;
}

/** The title: the confirmation's `title`, unless its content replaces it. */
export interface ConfirmationTitleProps
  extends Omit<SvelteHTMLElements["div"], "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The content. */
  children?: Snippet;
}

/**
 * The description (the confirmation's `description`, unless its content replaces it), then — for
 * a destructive action — "This can't be undone." Both describe the root.
 */
export interface ConfirmationDescriptionProps extends Omit<SvelteHTMLElements["p"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** What the action would do: its arguments, a diff, an "always allow" checkbox. */
export interface ConfirmationDetailsProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while
 * the choice is pending; gone once it is made.
 */
export interface ConfirmationActionsProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The safe choice: first in order, first to take focus. */
export interface ConfirmationDenyProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** Asks to edit, when the owner listens for `edit`. */
export interface ConfirmationEditProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** Approves: last in order; a danger button when destructive; inert while the arguments stream. */
export interface ConfirmationApproveProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The consumer's editor, shown once Edit was chosen. */
export interface ConfirmationEditorProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it);
 * focus moves here when it was on a button that went.
 */
export interface ConfirmationResultProps extends Omit<SvelteHTMLElements["p"], "children"> {
  /** The content. */
  children?: Snippet;
}
