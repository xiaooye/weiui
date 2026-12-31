// Generated from packages/core/src/blueprint/components/virtual-list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 33288f9a5e50ea3c
import {
  holdOrder,
  lastMove,
  listStrings,
  type RowKey,
  readDirection,
  type VirtualItem,
  type VirtualListController,
} from "@weiui/core";
import { createVirtualListController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  stateOf,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { entries, fill } from "./runtime/filled.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { el, list } from "./runtime/render.js";

/** The events `<wui-virtual-list>` and its parts dispatch. */
export interface WuiVirtualListEventMap extends HTMLElementEventMap {
  /**
   * VirtualList's `reachEnd`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  reachEnd: CustomEvent<unknown>;
  /**
   * VirtualList's `reorder`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  reorder: CustomEvent<unknown>;
}

/** VirtualList's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "virtual-list",
  root: {
    n: "VirtualList",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-virtual-list"]);
        },
        (pl: Place) => {
          const each1 = (x: X, pl: Place, k: string, of: unknown): void =>
            entries(
              x,
              pl,
              k,
              list(of).map((v) => {
                const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["row", v]]));
                const k1 = JSON.stringify((it(x1, "row") as unknown as Dyn)?.key);
                return [
                  k1,
                  () => {
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.3`,
                      { m: ["div", "item"], g: 1 },
                      (node: Element) => {
                        w(x1, node, x1.c.getItemProps?.(it(x1, "row")), ["wui-virtual-list__item"]);
                      },
                      (pl: Place) => {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.4`,
                          { m: ["div", "row"], g: 1 },
                          (node: Element) => {
                            w(x1, node, x1.c.getRowProps?.(), ["wui-virtual-list__row"]);
                          },
                          (pl: Place) => {
                            fill(x1, pl, { index: (it(x1, "row") as unknown as Dyn)?.index });
                          },
                        );
                      },
                    );
                  },
                ];
              }),
            );
          each1(x, pl, "2", x.c.getItems?.());
        },
      );
    },
    p: {
      count: [4],
      getKey: [16],
      estimateSize: [20, 48],
      lanes: [4],
      minLaneWidth: [4],
      maxLanes: [4],
      gap: [4, 0],
      rowGap: [4],
      isHeading: [16],
      isWide: [16],
      overscan: [4, 1],
      label: [2],
      content: [16],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.n.o) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
          {
            w: (x: X) => ls(x, "reorder"),
            run: (x: X) =>
              holdOrder(
                x.n.o as never,
                (() => x.emit("reorder", lastMove(x.n.o as never))) as never,
                listStrings.moved as never,
              ),
          },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "row"],
        ["div", "item"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "item"],
      ["div", "row"],
    ],
  },
  k: ["item", "root", "row"],
  ctl: (x: X) =>
    createVirtualListController({
      count: () => x.p("count"),
      get getKey() {
        return x.p("getKey");
      },
      get estimateSize() {
        return x.p("estimateSize");
      },
      lanes: () => x.p("lanes"),
      minLaneWidth: () => x.p("minLaneWidth"),
      maxLanes: () => x.p("maxLanes"),
      gap: () => x.p("gap"),
      rowGap: () => x.p("rowGap"),
      get isHeading() {
        return x.p("isHeading");
      },
      get isWide() {
        return x.p("isWide");
      },
      overscan: () => x.p("overscan"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      area: () => ctx(x, "wui-scroll-area"),
      direction: readDirection,
      onReachEnd: (d?: unknown) => x.emit("reachEnd", d),
    } as never),
  cb: binding,
  h: hear,
  names: ["aria-label"],
};

/**
 * `<wui-virtual-list>`: VirtualList, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiVirtualListElement extends WuiElement<WuiVirtualListEventMap> {
  static override readonly family: Family = family;

  /** How many rows there are. */
  declare count: number;

  /**
   * What tells the row at an index from every other, wherever it stands: its ID. Rows that come
   * in before the others are then known as new.
   */
  declare getKey: ((index: number) => RowKey) | undefined;

  /**
   * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function
   * of its index and the width of its lane. The nearer, the steadier the scroll bar.
   */
  declare estimateSize: number | ((index: number, laneWidth: number) => number);

  /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
  declare lanes: number | undefined;

  /** The least a lane is wide, in pixels: there are as many as fit. */
  declare minLaneWidth: number | undefined;

  /** The most lanes `minLaneWidth` makes. */
  declare maxLanes: number | undefined;

  /** The room between two lanes, in pixels. */
  declare gap: number;

  /** The room between two rows, in pixels. */
  declare rowGap: number | undefined;

  /**
   * Whether the row at an index is a heading: it takes all lanes, the rows after it start level,
   * and it stays at the top of the view for as long as they show.
   */
  declare isHeading: ((index: number) => boolean) | undefined;

  /**
   * Whether the row at an index takes all lanes, a large first card in a wall: the rows after it
   * start level. Unlike a heading it goes with the others.
   */
  declare isWide: ((index: number) => boolean) | undefined;

  /** How many screens of rows are on the page above the view, and below it. */
  declare overscan: number;

  /** What the rows are, for a screen reader. */
  declare label: string | undefined;

  /**
   * What an entry holds: a function of what the entry is, asked once for each and again only when
   * another function is set. It gives a node, several in a fragment, or text.
   */
  declare content:
    | ((scope: {
        index: NonNullable<
          NonNullable<readonly VirtualItem[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => Node | string | null | undefined)
    | undefined;

  /** Core's method of this name; it does nothing until the element is on the page. */
  scrollToKey(...given: Parameters<VirtualListController["scrollToKey"]>): void {
    (stateOf(this)?.c as VirtualListController | undefined)?.scrollToKey(...given);
  }
}

/** Registers `<wui-virtual-list>`; safe to call more than once. */
export function defineVirtualList(): void {
  define("wui-virtual-list", WuiVirtualListElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-virtual-list": WuiVirtualListElement;
  }
}
