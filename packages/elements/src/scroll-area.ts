// Generated from packages/core/src/blueprint/components/scroll-area.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f42bc75bd0abaed5
import {
  cssLength,
  type ScrollAxis,
  type ScrollFollow,
  type ScrollPlace,
  type ScrollPull,
  type SpacingInset,
  scrollAreaStrings,
  semanticPart,
  spacingInset,
  spinnerStrings,
} from "@weiui/core";
import { createScrollAreaController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Part,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { chevronLeftIcon } from "./runtime/glyphs.js";
import { binding } from "./runtime/models.js";
import { advance, el, hide, make, slot, text, use } from "./runtime/render.js";

/** The events `<wui-scroll-area>` and its parts dispatch. */
export interface WuiScrollAreaEventMap extends HTMLElementEventMap {
  /**
   * `onPull` as an event, for a page that sets no property: dispatched on its element each time
   * ScrollArea hands a pull over, before the `onPull` set (if any) is called, with the pull as
   * the detail; it bubbles.
   */
  "pull-down": CustomEvent<{ pull: ScrollPull }>;
  /**
   * ScrollArea's `anchor`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  anchor: CustomEvent<unknown>;
  /**
   * ScrollArea's `reachEnd`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  reachEnd: CustomEvent<unknown>;
  /**
   * ScrollArea's `followChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  followChange: CustomEvent<unknown>;
}

/** ScrollArea's plan, compiled: its parts, its models and its controller. */
const spinnerPart: Part = {
  n: "Spinner",
  r: (x: X, pl: Place) => {
    el(
      x,
      pl,
      "13",
      { m: ["div", undefined, 1] },
      (node: Element) => {
        w(
          x,
          node,
          { attributes: semanticPart("spinner", "root", {} as never) },
          [
            "wui-spinner",
            !((x.p("color") as unknown) === "default")
              ? x.p("color") === undefined || x.p("color") === null
                ? undefined
                : `wui-spinner--${x.p("color")}`
              : undefined,
          ],
          {
            d: { role: "status" },
            a: { "aria-label": x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label },
            s: {
              width:
                (x.p("size") as unknown) === "sm"
                  ? "16px"
                  : (x.p("size") as unknown) === "lg"
                    ? "32px"
                    : "24px",
              height:
                (x.p("size") as unknown) === "sm"
                  ? "16px"
                  : (x.p("size") as unknown) === "lg"
                    ? "32px"
                    : "24px",
            },
          },
        );
      },
      (pl: Place) => {
        el(
          x,
          pl,
          "14",
          { m: ["span"] },
          (node: Element) => {
            w(x, node, undefined, ["wui-sr-only"]);
          },
          (pl: Place) => {
            text(x, pl, "15", x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label);
          },
        );
      },
    );
  },
  p: { size: [2, "md"], label: [2], color: [2, "default"] },
};
const family: Family = {
  t: "scroll-area",
  root: {
    n: "ScrollArea",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-scroll-area",
              !((x.p("axis") as unknown) === "x" || x.p("maxHeight") !== undefined)
                ? "wui-scroll-area--fill"
                : undefined,
              x.p("maxHeight") !== undefined ? "wui-scroll-area--bounded" : undefined,
              x.p("controls") && (x.p("axis") as unknown) === "x"
                ? "wui-scroll-area--controls"
                : undefined,
              (x.p("axis") as unknown) === "x" &&
              (x.p("gap") !== undefined || x.p("itemWidth") !== undefined)
                ? "wui-scroll-area--lane"
                : undefined,
              (x.p("axis") as unknown) === "x" &&
              (x.p("gap") !== undefined || x.p("itemWidth") !== undefined) &&
              x.p("align") !== undefined
                ? x.p("align") === undefined || x.p("align") === null
                  ? undefined
                  : `wui-scroll-area--align-${x.p("align")}`
                : undefined,
              (x.p("axis") as unknown) === "x" &&
              (x.p("gap") !== undefined || x.p("itemWidth") !== undefined) &&
              x.p("itemHeight") !== undefined &&
              x.p("itemWidth") !== undefined
                ? "wui-scroll-area--sparing"
                : undefined,
              x.p("fade") ? "wui-scroll-area--fade" : undefined,
              x.p("gutter") ? "wui-scroll-area--gutter" : undefined,
              x.p("snap") === undefined || x.p("snap") === null
                ? undefined
                : `wui-scroll-area--snap-${x.p("snap")}`,
            ],
            {
              s: {
                "--wui-scroll-area-inset": spacingInset(x.p("inset") as never),
                "--wui-scroll-area-fade-size": spacingInset(x.p("fadeSize") as never),
                "max-block-size": cssLength(x.p("maxHeight") as never),
                "--wui-scroll-area-gap": spacingInset(x.p("gap") as never),
                "--wui-scroll-area-item": cssLength(x.p("itemWidth") as never),
                "--wui-scroll-area-item-height": cssLength(x.p("itemHeight") as never),
                "--wui-scroll-area-inset-block": spacingInset(x.p("insetBlock") as never),
              },
              hn: 1,
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div", "viewport"], q: [["div", "content"]], sl: ["default"], r: "viewport" },
            (node: Element) => {
              w(x, node, x.c.getViewportProps?.(), ["wui-scroll-area__viewport"], { fa: 1 });
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["div", "content"], sl: ["default"], r: "content" },
                (node: Element) => {
                  w(x, node, x.c.getContentProps?.(), ["wui-scroll-area__content"]);
                },
                (pl: Place) => {
                  slot(x, pl, "default");
                },
              );
            },
          );
          if (x.p("controls") && (x.p("axis") as unknown) === "x") {
            el(
              x,
              pl,
              "6",
              { m: ["button", "previous"] },
              (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getPreviousProps?.(),
                  ["wui-scroll-area__control", "wui-scroll-area__control--previous"],
                  { a: { "aria-label": scrollAreaStrings.previous } },
                );
              },
              (pl: Place) => {
                advance(
                  pl,
                  make(x, pl, "7", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
            el(
              x,
              pl,
              "8",
              { m: ["button", "next"] },
              (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getNextProps?.(),
                  ["wui-scroll-area__control", "wui-scroll-area__control--next"],
                  { a: { "aria-label": scrollAreaStrings.next } },
                );
              },
              (pl: Place) => {
                advance(
                  pl,
                  make(x, pl, "9", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
          } else {
            hide(x, [
              ["button", "previous"],
              ["button", "next"],
            ]);
          }
          if (!((x.c.getState?.().refresh as unknown) === "none")) {
            el(
              x,
              pl,
              "11",
              { m: ["div", "refresh"] },
              (node: Element) => {
                w(x, node, x.c.getRefreshProps?.(), ["wui-scroll-area__refresh"]);
              },
              (pl: Place) => {
                use(x, pl, spinnerPart, {});
              },
            );
          } else {
            hide(x, [["div", "refresh"]]);
          }
        },
      );
    },
    p: {
      axis: [2, "y"],
      restoreKey: [2],
      anchor: [16],
      pull: [2],
      onPull: [16],
      reachMargin: [4, 1200],
      follow: [16],
      label: [2],
      inset: [12],
      gap: [4],
      insetBlock: [12],
      align: [2],
      itemHeight: [6],
      itemWidth: [6],
      maxHeight: [6],
      fade: [1, false],
      fadeSize: [4],
      gutter: [1, false],
      snap: [2],
      controls: [1, false],
    },
    fw: ["div", "viewport"],
    rf: [
      ["viewport", ["div", "viewport"]],
      ["content", ["div", "content"]],
    ],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.ref("viewport"), x.ref("content")) },
          { f: (x: X) => x.c.getRules?.(), run: (x: X) => x.c.sync?.() },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "content"],
        ["div", "viewport"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "viewport"],
      ["div", "content"],
      ["button", "previous"],
      ["button", "next"],
      ["div", "refresh"],
    ],
  },
  k: ["content", "next", "previous", "refresh", "root", "viewport"],
  ctl: (x: X) =>
    createScrollAreaController({
      axis: () => x.p("axis"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => attr(x, "aria-labelledby"),
      restoreKey: () => x.p("restoreKey"),
      anchor: () => x.p("anchor"),
      onAnchor: (d?: unknown) => x.emit("anchor", d),
      pull: () => x.p("pull"),
      get onPull() {
        const given = x.p("onPull") as ((...args: unknown[]) => unknown) | undefined;
        return (pull: unknown) => {
          x.emit("pull-down", { pull });
          return given?.(pull);
        };
      },
      onReachEnd: (d?: unknown) => x.emit("reachEnd", d),
      reachMargin: () => x.p("reachMargin"),
      lane: () =>
        (x.p("axis") as unknown) === "x" &&
        (x.p("gap") !== undefined || x.p("itemWidth") !== undefined),
      follow: () => x.p("follow"),
      onFollowChange: (d?: unknown) => x.emit("followChange", d),
    } as never),
  cb: binding,
  names: ["aria-label", "aria-labelledby"],
};

/**
 * `<wui-scroll-area>`: ScrollArea, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiScrollAreaElement extends WuiElement<WuiScrollAreaEventMap> {
  static override readonly family: Family = family;

  /** Which way it scrolls. */
  declare axis: ScrollAxis;

  /**
   * Remembers where its reader was under this name, until the page is left: an area that comes
   * back, or is given the name again, begins there. With another name, or none, it holds
   * something else, which begins at its top. `anchor` is used over it.
   */
  declare restoreKey: string | undefined;

  /**
   * Where it begins: with this item, this far from the top. Given another one later, it goes
   * there at once, unless that is the one `onAnchor` last told: the reader is there already.
   */
  declare anchor: ScrollPlace | null | undefined;

  /** What a finger does that pulls it down from its top; `onPull` is called for it. */
  declare pull: ScrollPull | undefined;

  /**
   * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the top
   * stays until the promise this gives back is settled.
   */
  declare onPull: ((pull: ScrollPull) => unknown) | undefined;

  /** How much is left to scroll, in pixels, as `onReachEnd` is called. */
  declare reachMargin: number;

  /**
   * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon as
   * the reader scrolls, until `follow` is taken away and given again.
   */
  declare follow: ScrollFollow | null | undefined;

  /** What it holds. A screen reader finds an area with a name as a region of the page. */
  declare label: string | undefined;

  /**
   * The room between its sides and what it holds: a step of the spacing scale for both, or two
   * for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`). The scroll bar stays at
   * the edge.
   */
  declare inset: SpacingInset | undefined;

  /**
   * With `axis="x"`, a lane: its children stand side by side, this far apart (a step of the
   * spacing scale), and the arrow keys go from one to the next.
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
   * The room over and under the items of a lane, a step of the spacing scale or two: for their
   * shadows and focus rings, which are cut at its edge.
   */
  declare insetBlock: SpacingInset | undefined;

  /**
   * How the items of a lane stand beside each other, each as tall as it is. Default: all as tall
   * as the tallest.
   */
  declare align: "start" | "center" | "end" | undefined;

  /**
   * With itemWidth, about how tall the items of a lane are, pixels or a CSS length: those out of
   * sight are then left undrawn and keep that room, so that a long lane costs what a short one
   * does and its height is steady.
   */
  declare itemHeight: string | number | undefined;

  /**
   * How wide each item of a lane is: pixels, or a CSS length (`80cqi` is 80% of the area,
   * `min(80cqi, 18rem)` at most 18rem). Default: each as wide as it is.
   */
  declare itemWidth: string | number | undefined;

  /**
   * Its height is that of what it holds, up to this: pixels, or a CSS length. Default: it fills
   * what it stands in.
   */
  declare maxHeight: string | number | undefined;

  /** Whether what goes on past an edge fades out towards it. */
  declare fade: boolean;

  /**
   * How far from the edge it begins to fade: a step of the spacing scale. Default: 1.5rem at the
   * top and the bottom; along the line a quarter of the area, 7rem at most.
   */
  declare fadeSize:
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
   * Whether it keeps the room of its scroll bar where nothing is left to scroll, so that what it
   * holds stays where it is as it becomes longer or shorter.
   */
  declare gutter: boolean;

  /**
   * Where it comes to rest: `start` with an item at its start; `center` with one of its children
   * at a time, each as large as the view, and no scroll bar.
   */
  declare snap: "start" | "center" | undefined;

  /** Whether an area that scrolls along the line has a button at each end, for a mouse. */
  declare controls: boolean;
}

/** Registers `<wui-scroll-area>`; safe to call more than once. */
export function defineScrollArea(): void {
  define("wui-scroll-area", WuiScrollAreaElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-scroll-area": WuiScrollAreaElement;
  }
}
