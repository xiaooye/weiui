// Generated from packages/core/src/blueprint/components/avatar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 4b4ed72a928cfca7
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AvatarProps
  extends Omit<
    SvelteHTMLElements["span"],
    "children" | "name" | "colorFromName" | "src" | "alt" | "size"
  > {
  /** Whose it is: their initials stand in for a picture. */
  name?: string;
  /** Whether its background is the color of its name. Default: when it has a name. */
  colorFromName?: boolean;
  /** The picture. */
  src?: string;
  /** What the picture shows. Default: the name. */
  alt?: string;
  /** @remarks Diameter of the avatar. */
  size?: "sm" | "md" | "lg" | "xl";
  /** The content. */
  children?: Snippet;
}

/** Its picture, written out. */
export interface AvatarImageProps extends Omit<SvelteHTMLElements["img"], "children" | "alt"> {
  /** Describe the image, or pass an empty string for a decorative picture. */
  alt?: string;
}

/** What stands in for its picture, written out. */
export interface AvatarFallbackProps
  extends Omit<SvelteHTMLElements["span"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
