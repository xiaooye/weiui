// Generated from packages/core/src/blueprint/components/stack.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 928a9d4187d73fa0
import { atGap, atInset, atSizes, atValue, type SpacingInset, type StackAt } from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Stack's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "stack",
  k: [],
  p: {
    direction: [2, "column"],
    wrap: [2, "nowrap"],
    gap: [4],
    rowGap: [4],
    columnGap: [4],
    paddingInline: [12],
    paddingBlock: [12],
    justifyContent: [2],
    alignItems: [2],
    alignContent: [2],
    at: [16],
    inline: [1],
    tone: [2],
  },
  r: (node: HTMLElement, host: WuiStackElement) => {
    put(
      node,
      ["wui-stack", (host.tone as unknown) === "dark" ? "dark" : undefined],
      {
        "data-wui-component": "stack",
        "data-part": "root",
        "data-at": atSizes(host.at),
        "data-direction": host.direction,
        "data-wrap": host.wrap,
        "data-gap": host.gap,
        "data-row-gap": host.rowGap,
        "data-column-gap": host.columnGap,
        "data-justify-content": host.justifyContent,
        "data-align-items": host.alignItems,
        "data-align-content": host.alignContent,
        "data-inline": host.inline ? "" : undefined,
      },
      {},
      {
        "padding-inline": atInset(host.at, "paddingInline", host.paddingInline),
        "padding-block": atInset(host.at, "paddingBlock", host.paddingBlock),
        "row-gap": atGap(host.at, "rowGap", host.rowGap, host.gap),
        "column-gap": atGap(host.at, "columnGap", host.columnGap, host.gap),
        "flex-direction": atValue(host.at, "direction", host.direction, "column"),
        "flex-wrap": atValue(host.at, "wrap", host.wrap, "nowrap"),
        "align-items": atValue(host.at, "alignItems", host.alignItems, "normal"),
        "justify-content": atValue(host.at, "justifyContent", host.justifyContent, "normal"),
      },
    );
  },
};

/**
 * `<wui-stack>`: Stack. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiStackElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * The main axis, CSS `flex-direction`: `row` follows the text's inline direction (right to left
   * in a right-to-left page). The `-reverse` values draw the children in the opposite order to
   * the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2, 2.4.3): reverse
   * only where that order means nothing. The `direction` attribute. Default: "column".
   */
  declare direction: "row" | "row-reverse" | "column" | "column-reverse";

  /**
   * Whether its items wrap onto more lines, CSS `flex-wrap`: `wrap-reverse` stacks the lines in
   * the opposite order. The `wrap` attribute. Default: "nowrap".
   */
  declare wrap: "nowrap" | "wrap" | "wrap-reverse";

  /**
   * The `gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). The `gap`
   * attribute.
   */
  declare gap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The `row-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). Over
   * `gap` for the rows. The `row-gap` attribute.
   */
  declare rowGap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The `column-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`).
   * Over `gap` for the columns. The `column-gap` attribute.
   */
  declare columnGap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The room between its edges and its items, CSS `padding-inline`: a step of the spacing scale
   * for both sides, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   * The `padding-inline` attribute.
   */
  declare paddingInline: SpacingInset | undefined;

  /**
   * The room between its edges and its items, CSS `padding-block`: a step of the spacing scale
   * for both sides, or two for its top and its bottom (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   * The `padding-block` attribute.
   */
  declare paddingBlock: SpacingInset | undefined;

  /**
   * How the free space on the main axis is shared out, CSS `justify-content`. Unset: `normal`
   * (packed at the start). The `justify-content` attribute.
   */
  declare justifyContent:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "flex-start"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly"
    | undefined;

  /**
   * Where its items sit on the cross axis, CSS `align-items`; a `StackItem`'s `alignSelf`
   * overrides it. Unset: `normal` (stretched). The `align-items` attribute.
   */
  declare alignItems:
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
    | "last baseline"
    | undefined;

  /**
   * How its lines share the free space on the cross axis, CSS `align-content`: only once the
   * items wrap (`wrap`). Unset: `normal`. The `align-content` attribute.
   */
  declare alignContent:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "flex-start"
    | "flex-end"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly"
    | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `direction`, `wrap`, the gaps, the paddings, `alignItems` and `justifyContent`. The `at`
   * attribute, as JSON.
   */
  declare at: StackAt | undefined;

  /**
   * Whether it lays out inline with the text around it, CSS `display: inline-flex`, rather than
   * as a block (`display: flex`). The `inline` attribute.
   */
  declare inline: boolean | undefined;

  /**
   * `dark` has what it holds in the dark theme, whatever the page's: controls over a picture. The
   * `tone` attribute.
   */
  declare tone: "dark" | undefined;
}

/** Registers `<wui-stack>`; safe to call more than once. */
export function defineStack(): void {
  defineVisual("wui-stack", WuiStackElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-stack": WuiStackElement;
  }
}
