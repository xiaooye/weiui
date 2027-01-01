// Generated from packages/core/src/blueprint/components/poster-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e82646eedc2ccaed
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * An upright cover that fills its frame, or one drawn from its title, with the title on or below
 * it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.
 */
export interface PosterCardProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "disabled"
    | "href"
    | "external"
    | "selected"
    | "current"
    | "title"
    | "titleLines"
    | "titleRoom"
    | "showAction"
    | "read"
    | "lift"
    | "titleAt"
    | "description"
    | "ratio"
    | "badge"
    | "progress"
    | "onSelect"
    | "picture"
    | "stills"
    | "action"
    | "controls"
    | "aside"
    | "trailing"
  > {
  /** Out of reach: it cannot be chosen, nor swiped. */
  disabled?: boolean;
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: string;
  /** Whether that leads off the site: it opens in a new tab. */
  external?: boolean;
  /** Whether it is the one open beside the list: tinted, and said so to a screen reader. */
  selected?: boolean;
  /** Whether it is the current one, what plays or runs now: its title takes the accent colour. */
  current?: boolean;
  /**
   * What it is; the `title` slot can stand in for it. The drawn cover shows it. A snippet can
   * stand in for the text.
   */
  title?: string | Snippet;
  /** The most lines the title takes. */
  titleLines?: number;
  /** The lines kept for the title, whether it takes them: covers beside each other end level. */
  titleRoom?: number;
  /**
   * Its `action` is always seen, not only under a pointer or with the focus: a touch screen then
   * says what a press on the cover does.
   */
  showAction?: boolean;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** Its cover rises a little under a pointer. */
  lift?: boolean;
  /** Where the title stands: below the cover, or on its lower end. */
  titleAt?: "below" | "on";
  /** One line of small text under the title. */
  description?: string;
  /** The shape of the cover, width by height. Default: "2 / 3". */
  ratio?: string | number;
  /** A mark at the cover's corner. A snippet can stand in for the text. */
  badge?: string | Snippet;
  /** How far along it is, 0 to 1. */
  progress?: number;
  onSelect?: () => void;
  /** The content of its picture slot. */
  picture?: Snippet;
  /** The content of its stills slot. */
  stills?: Snippet;
  /** The content of its action slot. */
  action?: Snippet;
  /** The content of its controls slot. */
  controls?: Snippet;
  /** The content of its aside slot. */
  aside?: Snippet;
  /** The content. */
  children?: Snippet;
  /** The content of its trailing slot. */
  trailing?: Snippet;
}
