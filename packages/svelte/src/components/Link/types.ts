// Generated from packages/core/src/blueprint/components/link.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 41282eca317078e8
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface LinkProps
  extends Omit<
    SvelteHTMLElements["a"],
    "children" | "href" | "external" | "underline" | "showExternalIcon" | "child"
  > {
  /** Where it leads. */
  href?: string;
  /** Whether it leads off the site. Default: told from `href`. */
  external?: boolean;
  /** When its text is underlined. */
  underline?: "always" | "hover" | "none";
  /** Whether an external link draws its icon. */
  showExternalIcon?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
