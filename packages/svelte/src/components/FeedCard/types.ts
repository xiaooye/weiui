// Generated from packages/core/src/blueprint/components/feed-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b353d9d9e12a7879
import type { ListItemAction } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip,
 * small facts and what can be done with it. A press anywhere on it is that of its title; the
 * controls in its slots keep theirs.
 */
export interface FeedCardProps
  extends Omit<
    SvelteHTMLElements["article"],
    | "children"
    | "textOpen"
    | "defaultTextOpen"
    | "disabled"
    | "href"
    | "external"
    | "selected"
    | "current"
    | "expanded"
    | "swipeStart"
    | "swipeEnd"
    | "title"
    | "titleLines"
    | "titleRoom"
    | "headingLevel"
    | "plain"
    | "author"
    | "source"
    | "time"
    | "text"
    | "textLines"
    | "mediaRatio"
    | "mediaWidth"
    | "flushMedia"
    | "mediaLabel"
    | "progress"
    | "facts"
    | "padding"
    | "read"
    | "tint"
    | "density"
    | "onTextOpenChange"
    | "onSelect"
    | "avatar"
    | "byline"
    | "media"
    | "actions"
    | "cover"
  > {
  /**
   * The owner's textOpen, while it holds one: shown as given, and changes are only reported.
   * `bind:textOpen`.
   */
  textOpen?: boolean;
  /** Whether all of the text shows at first. */
  defaultTextOpen?: boolean;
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
   * Whether what a press on it opens below it is open now: said to a screen reader on its title.
   * Left out, it opens nothing there.
   */
  expanded?: boolean;
  /** What swiping it towards the end of the line does, by finger or pen. */
  swipeStart?: ListItemAction<string>;
  /** What swiping it towards the start of the line does, by finger or pen. */
  swipeEnd?: ListItemAction<string>;
  /**
   * What the entry is; the `title` slot can stand in for it. A snippet can stand in for the text.
   */
  title?: string | Snippet;
  /** The most lines the title takes. */
  titleLines?: number;
  /** The lines kept for the title, whether it takes them: cards beside each other end level. */
  titleRoom?: number;
  /** Has the title be a heading of this level: an entry that is open. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * Without a surface and its padding, for a `tile` or a `full` one on a paper that is there
   * already.
   */
  plain?: boolean;
  /** Who wrote it. */
  author?: string;
  /** Where it is from, after the author. */
  source?: string;
  /** When it was written, in words. */
  time?: string;
  /** How it begins; the `text` slot can stand in for it. A snippet can stand in for the text. */
  text?: string | Snippet;
  /**
   * The lines the text is folded to. A longer one gets a button that shows all of it, on the last
   * of these lines, so that nothing moves when it comes.
   */
  textLines?: number;
  /**
   * The shape kept for the `media`, width by height ("4 / 3", 1.5): its place is there before a
   * picture is. Default: 3 / 2.
   */
  mediaRatio?: string | number;
  /**
   * How wide the media of a `row` is; a number is pixels. Default: 72 to 96 pixels, by the room.
   */
  mediaWidth?: string | number;
  /** The media of a `tile` reaches the card's edges. */
  flushMedia?: boolean;
  /** Small text on the media: how long a clip is, "+6" for more pictures. */
  mediaLabel?: string;
  /** How far the reader came with it, 0 to 1: a line under the media. */
  progress?: number;
  /**
   * Small text at its foot; the `facts` slot can stand in for it. A snippet can stand in for the
   * text.
   */
  facts?: string | Snippet;
  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** A color that shines over it from its corner: its site's. */
  tint?: string;
  /**
   * @remarks `row`: a dense line of a list, its picture small at the end and its buttons on the
   * last line beside it. `tile`: a card of a wall, its picture over the words. `full`: one below
   * the other at reading width, large, its picture whole.
   */
  density?: "row" | "tile" | "full";
  /** Called with the textOpen an interaction asks for. */
  onTextOpenChange?: (textOpen: boolean) => void;
  onSelect?: () => void;
  /** The content of its avatar slot. */
  avatar?: Snippet;
  /** The content of its byline slot. */
  byline?: Snippet;
  /** The content of its media slot. */
  media?: Snippet;
  /** The content of its actions slot. */
  actions?: Snippet;
  /** The content. */
  children?: Snippet;
  /** The content of its cover slot. */
  cover?: Snippet;
}
