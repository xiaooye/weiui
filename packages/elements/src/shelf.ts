// Generated from packages/core/src/blueprint/components/shelf.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8fa1554249c78ee2
import { readDirection, type ShelfController, type ShelfSection } from "@weiui/core";
import { createShelfController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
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
import { chevronDownIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { advance, el, hide, list, lit, make, text } from "./runtime/render.js";

/** The events `<wui-shelf>` and its parts dispatch. */
export interface WuiShelfEventMap extends HTMLElementEventMap {
  /** The folds a user asked for. Cancelable: preventing it keeps the folds as it was. */
  "folds-change": CustomEvent<Readonly<Record<string, boolean>>>;
  /**
   * Shelf's `reachEnd`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  reachEnd: CustomEvent<unknown>;
}

/** Shelf's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "shelf",
  root: {
    n: "Shelf",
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
                            if ((it(x1, "row") as unknown as Dyn)?.id !== undefined) {
                              fill(x1, pl, { id: x1.c.getId?.(it(x1, "row")) });
                              hide(x1, [["button", "trigger"]]);
                            } else {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.7`,
                                {
                                  t: (x: X) => `h${x.p("headingLevel") ?? ""}`,
                                  m: ["h{headingLevel}"],
                                  q: [["button", "trigger"]],
                                },
                                (node: Element) => {
                                  w(x1, node, undefined, ["wui-shelf__heading"]);
                                },
                                (pl: Place) => {
                                  if (
                                    ((it(x1, "row") as unknown as Dyn)?.section as unknown as Dyn)
                                      ?.collapsible
                                  ) {
                                    el(
                                      x1,
                                      pl,
                                      `${k}.${k1}.9`,
                                      { m: ["button", "trigger"] },
                                      (node: Element) => {
                                        w(
                                          x1,
                                          node,
                                          x1.c.getTriggerProps?.(
                                            (it(x1, "row") as unknown as Dyn)?.section,
                                          ),
                                          ["wui-shelf__trigger"],
                                        );
                                      },
                                      (pl: Place) => {
                                        text(
                                          x1,
                                          pl,
                                          `${k}.${k1}.10`,
                                          (
                                            (it(x1, "row") as unknown as Dyn)
                                              ?.section as unknown as Dyn
                                          )?.title,
                                        );
                                        lit(x1, pl, `${k}.${k1}.11`, " ");
                                        el(
                                          x1,
                                          pl,
                                          `${k}.${k1}.12`,
                                          { m: ["span"] },
                                          (node: Element) => {
                                            w(x1, node, undefined, ["wui-shelf__count"]);
                                          },
                                          (pl: Place) => {
                                            text(
                                              x1,
                                              pl,
                                              `${k}.${k1}.13`,
                                              x1.c.getCount?.(
                                                (it(x1, "row") as unknown as Dyn)?.section,
                                              ),
                                            );
                                          },
                                        );
                                        el(
                                          x1,
                                          pl,
                                          `${k}.${k1}.14`,
                                          { m: ["span"] },
                                          (node: Element) => {
                                            w(x1, node, undefined, ["wui-shelf__icon"], {
                                              a: { "aria-hidden": "true" },
                                            });
                                          },
                                          (pl: Place) => {
                                            advance(
                                              pl,
                                              make(x1, pl, `${k}.${k1}.15`, () =>
                                                chevronDownIcon(x1.s.h.ownerDocument),
                                              ),
                                            );
                                          },
                                        );
                                      },
                                    );
                                  } else {
                                    text(
                                      x1,
                                      pl,
                                      `${k}.${k1}.16`,
                                      ((it(x1, "row") as unknown as Dyn)?.section as unknown as Dyn)
                                        ?.title,
                                    );
                                    lit(x1, pl, `${k}.${k1}.17`, " ");
                                    el(
                                      x1,
                                      pl,
                                      `${k}.${k1}.18`,
                                      { m: ["span"] },
                                      (node: Element) => {
                                        w(x1, node, undefined, ["wui-shelf__count"]);
                                      },
                                      (pl: Place) => {
                                        text(
                                          x1,
                                          pl,
                                          `${k}.${k1}.19`,
                                          x1.c.getCount?.(
                                            (it(x1, "row") as unknown as Dyn)?.section,
                                          ),
                                        );
                                      },
                                    );
                                    hide(x1, [["button", "trigger"]]);
                                  }
                                },
                              );
                            }
                          },
                        );
                      },
                    );
                  },
                ];
              }),
            );
          each1(x, pl, "2", x.c.getRows?.());
        },
      );
    },
    p: {
      sections: [88],
      defaultFolds: [16, undefined, undefined, "folds"],
      minItemWidth: [4, 150],
      maxLanes: [4],
      lanes: [4],
      gap: [4, 16],
      estimateSize: [16],
      overscan: [4],
      current: [2],
      label: [2],
      headingLevel: [4, 2],
      content: [16],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.n.o) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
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
      ["button", "trigger"],
    ],
  },
  k: ["item", "root", "row", "trigger"],
  models: { folds: [16, "folds-change", (x: X) => x.c.getState?.().folds, "defaultFolds"] },
  ctl: (x: X) =>
    createShelfController({
      sections: () => x.p("sections"),
      folds: () => ov(x.s, "folds"),
      defaultFolds: x.p("defaultFolds"),
      onFoldsChange: (v: unknown) => ch(x.s, undefined, "folds", v),
      minItemWidth: () => x.p("minItemWidth"),
      maxLanes: () => x.p("maxLanes"),
      lanes: () => x.p("lanes"),
      gap: () => x.p("gap"),
      get estimateSize() {
        return x.p("estimateSize");
      },
      overscan: () => x.p("overscan"),
      current: () => x.p("current"),
      label: () => x.p("label"),
      onReachEnd: (d?: unknown) => x.emit("reachEnd", d),
      area: () => ctx(x, "wui-scroll-area"),
      direction: readDirection,
    } as never),
  cb: binding,
};

/**
 * `<wui-shelf>`: Shelf, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiShelfElement extends WuiElement<WuiShelfEventMap> {
  static override readonly family: Family = family;

  declare sections: readonly ShelfSection[];

  /** The least an entry is wide, in pixels: there are as many side by side as fit. */
  declare minItemWidth: number;

  /** The most side by side. */
  declare maxLanes: number | undefined;

  /** How many side by side, whatever the width. */
  declare lanes: number | undefined;

  /** The room between two entries, in pixels. */
  declare gap: number;

  /** How tall an entry is at a width, until one has been on the page. */
  declare estimateSize: ((width: number) => number) | undefined;

  declare overscan: number | undefined;

  /**
   * The entry the reader is at, by its ID: its section is open, and the shelf opens with it in
   * the middle of the view.
   */
  declare current: string | undefined;

  declare label: string | undefined;

  /** The level of the sections' headings in the page's outline. */
  declare headingLevel: 2 | 3 | 4 | 5 | 6;

  /**
   * What an entry holds: a function of what the entry is, asked once for each and again only when
   * another function is set. It gives a node, several in a fragment, or text.
   */
  declare content: ((scope: { id: string }) => Node | string | null | undefined) | undefined;

  /**
   * The folds now: setting it changes it without an event. Its attribute `folds` is where it
   * starts (what is folded (`true`) or opened at first, by the section's ID).
   */
  declare folds: Readonly<Record<string, boolean>>;

  /** Core's method of this name; it does nothing until the element is on the page. */
  scrollToKey(...given: Parameters<ShelfController["scrollToKey"]>): void {
    (stateOf(this)?.c as ShelfController | undefined)?.scrollToKey(...given);
  }
}

/** Registers `<wui-shelf>`; safe to call more than once. */
export function defineShelf(): void {
  define("wui-shelf", WuiShelfElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-shelf": WuiShelfElement;
  }
}
