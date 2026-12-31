// Generated from packages/core/src/blueprint/components/list-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5709b2d3a70fa8c3
import type { ListItemAction, ListItemChoice } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere
 * on the item, and slots around it whose own controls keep theirs.
 */
export interface ListItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "options"
    | "choice"
    | "href"
    | "external"
    | "checked"
    | "disabled"
    | "selected"
    | "current"
    | "expanded"
    | "swipeStart"
    | "swipeEnd"
    | "title"
    | "description"
    | "value"
    | "handle"
    | "arrived"
    | "chevron"
    | "titleLines"
    | "descriptionLines"
    | "padding"
    | "read"
    | "unlined"
    | "density"
    | "status"
    | "metaWidth"
    | "trailingWidth"
    | "variant"
    | "color"
    | "onSelect"
    | "onCheckedChange"
    | "onChoiceChange"
    | "leading"
    | "meta"
    | "trailing"
  > {
  /**
   * The values the setting it stands for may have, one of which is its `choice`: side by side at
   * its end where they are few and short and there is room, else in a menu the whole item opens.
   */
  options?: readonly ListItemChoice[];
  /** Which of `options` it has now. */
  choice?: string;
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: string;
  /** Whether that leads off the site: it opens in a new tab. */
  external?: boolean;
  /**
   * Whether the setting it stands for is on: the item is a switch then, and a press anywhere on
   * it asks for the other state. Not with `href`.
   */
  checked?: boolean;
  /** Out of reach: it cannot be chosen, nor swiped. */
  disabled?: boolean;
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
   * What the item is; the `title` slot can stand in for it. A snippet can stand in for the text.
   */
  title?: string | Snippet;
  /**
   * Smaller text under the title; the `description` slot can stand in for it. A snippet can stand
   * in for the text.
   */
  description?: string | Snippet;
  /**
   * What the setting it stands for is now, in faint text at its end. The `trailing` slot stands
   * in for it, for `checked` and for `chevron`.
   */
  value?: string;
  /**
   * A handle at its end that moves it, in a List with `onReorder`: held by a finger or a mouse,
   * or with the arrow keys on it.
   */
  handle?: boolean;
  /**
   * The reader came for it, from a link or a search: it is scrolled into view and marked for a
   * moment, each time this turns true.
   */
  arrived?: boolean;
  /** The sign at its end that a press goes on from here: to a page, a choice. */
  chevron?: boolean;
  /** The most lines the title takes, the rest cut with an ellipsis. */
  titleLines?: number;
  /** The most lines the description takes, the rest cut with an ellipsis. */
  descriptionLines?: number;
  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** A row without the thin line over it, where a picture at its start keeps the rows apart. */
  unlined?: boolean;
  /**
   * The room a row takes, over its List's. Default: the List's. A `dense` cover is a low one: its
   * words stand near its lower edge.
   */
  density?: "dense" | "comfortable" | "relaxed";
  /** A dot before its description, in the color of how the thing it stands for is. */
  status?: "success" | "warning" | "neutral";
  /**
   * The width kept for `meta`, whether it has any: for rows that share no List, a virtual list's.
   * A number is pixels.
   */
  metaWidth?: string | number;
  /**
   * The width kept for `trailing`, whether it has any: for rows that share no List, a virtual
   * list's. A number is pixels.
   */
  trailingWidth?: string | number;
  /**
   * @remarks `row` is inset from its edges and has a thin line over it. `bare` draws nothing: a
   * picture on top, the title under it, `meta` and `trailing` on the last line; it is there for
   * the press, the tint and the swipes. `cover` is its `leading`, a picture, with its words on
   * it.
   */
  variant?: "row" | "bare" | "cover";
  /** @remarks `warning` gives its title the colour of something that needs a look. */
  color?: "default" | "warning";
  onSelect?: () => void;
  onCheckedChange?: (checked: boolean) => void;
  onChoiceChange?: (value: string) => void;
  /** The content of its leading slot. */
  leading?: Snippet;
  /** The content of its meta slot. */
  meta?: Snippet;
  /** The content of its trailing slot. */
  trailing?: Snippet;
  /** The content. */
  children?: Snippet;
}
