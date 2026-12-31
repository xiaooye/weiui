// Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 14e07cdc64e9d24e
import type { SpacingInset, StackAt } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Lays its children out in one direction, as a flex container. */
export interface StackProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "direction"
    | "wrap"
    | "gap"
    | "rowGap"
    | "columnGap"
    | "paddingInline"
    | "paddingBlock"
    | "justifyContent"
    | "alignItems"
    | "alignContent"
    | "at"
    | "inline"
    | "tone"
    | "child"
  > {
  /**
   * The main axis, CSS `flex-direction`: `row` follows the text's inline direction (right to left
   * in a right-to-left page). The `-reverse` values draw the children in the opposite order to
   * the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2, 2.4.3): reverse
   * only where that order means nothing.
   */
  direction?: "row" | "row-reverse" | "column" | "column-reverse";
  /**
   * Whether its items wrap onto more lines, CSS `flex-wrap`: `wrap-reverse` stacks the lines in
   * the opposite order.
   */
  wrap?: "nowrap" | "wrap" | "wrap-reverse";
  /** The `gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). */
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The `row-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). Over
   * `gap` for the rows.
   */
  rowGap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The `column-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`).
   * Over `gap` for the columns.
   */
  columnGap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The room between its edges and its items, CSS `padding-inline`: a step of the spacing scale
   * for both sides, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   */
  paddingInline?: SpacingInset;
  /**
   * The room between its edges and its items, CSS `padding-block`: a step of the spacing scale
   * for both sides, or two for its top and its bottom (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   */
  paddingBlock?: SpacingInset;
  /**
   * How the free space on the main axis is shared out, CSS `justify-content`. Unset: `normal`
   * (packed at the start).
   */
  justifyContent?:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "flex-start"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly";
  /**
   * Where its items sit on the cross axis, CSS `align-items`; a `StackItem`'s `alignSelf`
   * overrides it. Unset: `normal` (stretched).
   */
  alignItems?:
    | "normal"
    | "stretch"
    | "start"
    | "end"
    | "center"
    | "self-start"
    | "self-end"
    | "flex-start"
    | "flex-end"
    | "baseline"
    | "first baseline"
    | "last baseline";
  /**
   * How its lines share the free space on the cross axis, CSS `align-content`: only once the
   * items wrap (`wrap`). Unset: `normal`.
   */
  alignContent?:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "flex-start"
    | "flex-end"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `direction`, `wrap`, the gaps, the paddings, `alignItems` and `justifyContent`.
   */
  at?: StackAt;
  /**
   * Whether it lays out inline with the text around it, CSS `display: inline-flex`, rather than
   * as a block (`display: flex`).
   */
  inline?: boolean;
  /** `dark` has what it holds in the dark theme, whatever the page's: controls over a picture. */
  tone?: "dark";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
