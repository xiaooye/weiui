// Generated from packages/core/src/blueprint/components/timeline.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 6744518273786a9e
import { semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { discover } from "./runtime/parts.js";
import { el, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-timeline>` and its parts dispatch. */
export interface WuiTimelineEventMap extends HTMLElementEventMap {}

/** Timeline's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "timeline",
  root: {
    n: "Timeline",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["ol", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("timeline", "root", {} as never) },
            ["wui-timeline"],
            { d: { role: "list" }, a: { "data-mode": x.p("mode") } },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { mode: [2, "default"] },
    sl: { default: [["ol", undefined, 1]] },
  },
  parts: {
    item: {
      n: "TimelineItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["li", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-timeline-item"], {
              a: {
                "data-color": (x.p("color") as unknown) === "destructive" ? "danger" : x.p("color"),
              },
            });
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "4",
              { m: ["div"], sl: ["dot"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-timeline-item__indicator"]);
              },
              (pl: Place) => {
                if (slotted(x, "dot")) {
                  el(
                    x,
                    pl,
                    "6",
                    { m: ["div"], sl: ["dot"] },
                    (node: Element) => {
                      w(x, node, undefined, [
                        "wui-timeline-item__dot",
                        "wui-timeline-item__dot--custom",
                      ]);
                    },
                    (pl: Place) => {
                      slot(x, pl, "dot");
                    },
                  );
                } else {
                  el(x, pl, "8", { m: ["div"] }, (node: Element) => {
                    w(x, node, undefined, ["wui-timeline-item__dot"]);
                  });
                }
                el(x, pl, "9", { m: ["div"] }, (node: Element) => {
                  w(x, node, undefined, ["wui-timeline-item__line"], {
                    a: { "aria-hidden": "true" },
                  });
                });
              },
            );
            el(
              x,
              pl,
              "10",
              { m: ["div"], sl: ["title", "description", "time", "default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-timeline-item__content"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "11",
                  { m: ["div"], sl: ["title"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-timeline-item__title"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "title", (pl: Place) => {
                      text(x, pl, "13", x.p("title"));
                    });
                  },
                );
                if (slotted(x, "description") || x.p("description") !== undefined) {
                  el(
                    x,
                    pl,
                    "15",
                    { m: ["div"], sl: ["description"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-timeline-item__description"]);
                    },
                    (pl: Place) => {
                      slot(x, pl, "description", (pl: Place) => {
                        text(x, pl, "17", x.p("description"));
                      });
                    },
                  );
                } else {
                }
                if (slotted(x, "time") || x.p("time") !== undefined) {
                  el(
                    x,
                    pl,
                    "19",
                    { m: ["div"], sl: ["time"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-timeline-item__time"]);
                    },
                    (pl: Place) => {
                      slot(x, pl, "time", (pl: Place) => {
                        text(x, pl, "21", x.p("time"));
                      });
                    },
                  );
                } else {
                }
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      },
      p: { title: [2], description: [2], time: [2], color: [2, "default"] },
      sl: {
        dot: [["li", undefined, 1]],
        title: [["li", undefined, 1]],
        description: [["li", undefined, 1]],
        time: [["li", undefined, 1]],
        default: [["li", undefined, 1]],
      },
    },
  },
  k: ["item"],
  pd: discover,
};

/**
 * `<wui-timeline>`: Timeline, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiTimelineElement extends WuiElement<WuiTimelineEventMap> {
  static override readonly family: Family = family;

  /**
   * Where the content sits: after the dots (`default`, `left`), before them (`right`), or
   * alternating.
   */
  declare mode: "default" | "alternate" | "left" | "right";
}

/** Registers `<wui-timeline>`; safe to call more than once. */
export function defineTimeline(): void {
  define("wui-timeline", WuiTimelineElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-timeline": WuiTimelineElement;
  }
}
