// Generated from packages/core/src/blueprint/components/image.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated d42fc8860ef5c07b
import type { ImageFit } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * A picture in a frame that keeps its size before the picture comes, once it has, and if it never
 * does.
 */
export interface ImageProps
  extends Omit<
    SvelteHTMLElements["span"],
    | "children"
    | "src"
    | "srcSet"
    | "placeholder"
    | "sizes"
    | "alt"
    | "ratio"
    | "fit"
    | "position"
    | "loading"
    | "priority"
    | "width"
    | "fallbackText"
    | "fallbackDirection"
    | "fallbackTone"
    | "badge"
    | "badgeTone"
    | "progress"
    | "soft"
    | "scrim"
    | "radius"
    | "fade"
    | "ground"
    | "onRetry"
    | "onBadge"
    | "fallback"
  > {
  /** The picture. Without it, the frame holds what stands in for it. */
  src?: string;
  /** The same picture in other sizes, for the browser to choose from. */
  srcSet?: string;
  /**
   * A colour or the `data:` URL of a tiny picture, blurred to fill the frame until the picture is
   * decoded.
   */
  placeholder?: string;
  /** How wide the picture is shown, for the browser to choose from `srcSet`. */
  sizes?: string;
  /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
  alt?: string;
  /**
   * The frame's width over its height: `3 / 4`, or `"16 / 9"`. The frame keeps it before the
   * picture comes and if it never does. Without it the picture keeps its own shape or, with `fit`
   * given as `cover` or `contain`, fills the box it is in.
   */
  ratio?: number | string;
  /**
   * How a picture of another shape sits in the frame: whole (`contain`), or filling it and cut
   * (`cover`). `auto` cuts one that is within a tenth of the frame's shape, and keeps any other
   * whole.
   */
  fit?: ImageFit;
  /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
  position?: string;
  /** `lazy` waits until the picture is near the screen. */
  loading?: "lazy" | "eager";
  /** For a picture the page is about: it is loaded at once, before the others. */
  priority?: boolean;
  /** Its width: pixels, or a CSS length. Default: all of its container's. */
  width?: string | number;
  /**
   * A name written in the place of a picture there is none of, or that did not load; the
   * `fallback` slot can stand in for it.
   */
  fallbackText?: string;
  /** How `fallbackText` is written: across, or down as on a book, its first eight letters. */
  fallbackDirection?: "horizontal" | "vertical";
  /**
   * The colour behind `fallbackText`: the frame's own, or one of eight, always the same for the
   * same name.
   */
  fallbackTone?: "default" | "name";
  /**
   * A few words in its top corner: how many, how long. A button where `onBadge` is given; the
   * `badge` slot can stand in for it. A snippet can stand in for the text.
   */
  badge?: string | Snippet;
  /** `danger` for what is about to end. */
  badgeTone?: "default" | "danger";
  /** How far the reader has got, from 0 to 1: a line along its bottom edge, none at 0. */
  progress?: number;
  /** Out of focus and dimmed: the ground of the words that lie on it, in its own colors. */
  soft?: boolean;
  /** How much it is darkened, from 0 to 1, for what lies on it to be read. */
  scrim?: number;
  /** @remarks Its corners, from the theme; `none` for a picture that runs from edge to edge. */
  radius?: "none" | "sm" | "base" | "md" | "lg" | "full";
  /** @remarks `bottom` lets its lower part run out into the page, on a dark theme only. */
  fade?: "none" | "bottom";
  /**
   * @remarks What a picture that does not fill the frame rests on. `white`, on a dark theme too,
   * for what was taken on white, as goods are: the picture has no edge then.
   */
  ground?: "sunken" | "white";
  onRetry?: () => void;
  onBadge?: () => void;
  /** The content of its fallback slot. */
  fallback?: Snippet;
  /** The content. */
  children?: Snippet;
}
