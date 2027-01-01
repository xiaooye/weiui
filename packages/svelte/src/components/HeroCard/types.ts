// Generated from packages/core/src/blueprint/components/hero-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 091835e8a239804d
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The card a page opens with: a picture as its ground, a large title, a few words, how far along
 * it is, and up to three things to do.
 */
export interface HeroCardProps
  extends Omit<
    SvelteHTMLElements["section"],
    | "children"
    | "title"
    | "headingLevel"
    | "eyebrow"
    | "description"
    | "progress"
    | "progressLabel"
    | "size"
    | "leadingWidth"
    | "soft"
    | "tint"
    | "picture"
    | "corner"
    | "leading"
    | "end"
    | "logo"
    | "actions"
  > {
  /** Its heading; the `title` slot can stand in for it. A snippet can stand in for the text. */
  title?: string | Snippet;
  /** The heading's level in the page's outline. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A few words over the title: what kind it is. A snippet can stand in for the text. */
  eyebrow?: string | Snippet;
  /** The words under the title, three lines of them. A snippet can stand in for the text. */
  description?: string | Snippet;
  /** How far along it is, 0 to 1. */
  progress?: number;
  /** How far along it is in words ("12 minutes left"), read and shown. */
  progressLabel?: string;
  /**
   * `lg` keeps a height of its own for its picture, by the window's. `md` is as tall as its
   * words, with `leading` beside them in a narrow card too.
   */
  size?: "md" | "lg";
  /** How wide `leading` is; a number is pixels. Default: by the card's width. */
  leadingWidth?: string | number;
  /**
   * Its picture is a ground of colour and no more: blurred, for a cover shown whole in `leading`.
   */
  soft?: boolean;
  /** Without a picture: the color of its ground. */
  tint?: string;
  /** The content of its picture slot. */
  picture?: Snippet;
  /** The content of its corner slot. */
  corner?: Snippet;
  /** The content of its leading slot. */
  leading?: Snippet;
  /** The content of its end slot. */
  end?: Snippet;
  /** The content of its logo slot. */
  logo?: Snippet;
  /** The content of its actions slot. */
  actions?: Snippet;
  /** The content. */
  children?: Snippet;
}
