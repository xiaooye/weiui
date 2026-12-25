// Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a0c6b113cb543250
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Content that belongs together, on a surface of its own. What is given as its `picture` fills
 * it, behind all the rest: not with `asChild`.
 */
export interface CardProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "tint" | "scheme" | "variant" | "picture" | "child"
  > {
  /** A color that shines over it from the corner that faces the light: a service's, a cover's. */
  tint?: string;
  /** `dark`: a card that is dark on a light page as well, for what is shown by its own light. */
  scheme?: "dark";
  /**
   * @remarks Surface treatment of the card: elevated, outlined, filled, or `flat` (the raised
   * surface with no line and no shadow, padded itself: its parts add none).
   */
  variant?: "elevated" | "outlined" | "filled" | "flat";
  /** The content of its picture slot. */
  picture?: Snippet;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface CardHeaderProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface CardContentProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface CardFooterProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
