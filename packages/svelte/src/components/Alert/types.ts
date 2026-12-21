// Generated from packages/core/src/blueprint/components/alert.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f0765bbbac58ae5d
import type { AlertVariant } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AlertProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "color" | "dismissible" | "onDismiss" | "icon" | "action"
  > {
  /**
   * How severe the message is: its intent, as `color` names it on every component. Shown as the
   * root's `data-variant`.
   */
  color?: AlertVariant;
  /** Whether it has a dismiss button. */
  dismissible?: boolean;
  onDismiss?: () => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
  /** The content of its action slot. */
  action?: Snippet;
}

/** Its title. */
export interface AlertTitleProps extends Omit<SvelteHTMLElements["h5"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** What it says. */
export interface AlertDescriptionProps extends Omit<SvelteHTMLElements["p"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
