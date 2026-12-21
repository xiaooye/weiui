// Generated from packages/core/src/blueprint/components/ai/citations.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 2fceda60bf74a379
import { createCitationsController, type SourcePart } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { it } from "../runtime/item.js";
import { documentKeys } from "../runtime/keys.js";
import { binding } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, lit, slot, text } from "../runtime/render.js";

/** The events `<wui-citations>` and its parts dispatch. */
export interface WuiCitationsEventMap extends HTMLElementEventMap {}

/** Citations's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "citations",
  root: {
    n: "Citations",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: { id: [2], sources: [88], numbers: [16], linkTarget: [2, "_blank"], allowedProtocols: [8] },
    b: [
      [documentKeys, { w: (x: X) => x.c.getState?.().preview !== undefined, c: "documentKeyDown" }],
    ],
    sl: { default: [] },
  },
  parts: {
    anchor: {
      n: "CitationMarker",
      r: (x: X, pl: Place) => {
        if (
          (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.known &&
          (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.number !== undefined
        ) {
          el(
            x,
            pl,
            "3",
            { m: ["span", "anchor", 1] },
            (node: Element) => {
              w(x, node, x.c.getAnchorProps?.(), []);
            },
            (pl: Place) => {
              el(x, pl, "4", { m: ["sup"], q: [["a", "marker"]], w: 1 }, undefined, (pl: Place) => {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["a", "marker"], r: "link" },
                  (node: Element) => {
                    w(x, node, x.c.getMarkerProps?.(x.p("sourceId")), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "6", x.c.getMarkerText?.(x.p("sourceId")));
                  },
                );
              });
              el(
                x,
                pl,
                "7",
                {
                  m: ["span", "preview"],
                  q: [
                    ["span", "previewTitle"],
                    ["span", "previewHost"],
                    ["span", "previewSnippet"],
                  ],
                },
                (node: Element) => {
                  w(x, node, x.c.getPreviewProps?.(x.p("sourceId")), []);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "8",
                    { m: ["span", "previewTitle"] },
                    (node: Element) => {
                      w(x, node, x.c.getPreviewTitleProps?.(), []);
                    },
                    (pl: Place) => {
                      text(x, pl, "9", (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.title);
                    },
                  );
                  if (
                    !(
                      ((x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.host as unknown) === ""
                    )
                  ) {
                    lit(x, pl, "11", " ");
                    el(
                      x,
                      pl,
                      "12",
                      { m: ["span", "previewHost"] },
                      (node: Element) => {
                        w(x, node, x.c.getPreviewHostProps?.(), []);
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "13",
                          (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.host,
                        );
                      },
                    );
                  } else {
                    hide(x, [["span", "previewHost"]]);
                  }
                  if (
                    !(
                      ((x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.snippet as unknown) ===
                      ""
                    )
                  ) {
                    lit(x, pl, "15", " ");
                    el(
                      x,
                      pl,
                      "16",
                      { m: ["span", "previewSnippet"] },
                      (node: Element) => {
                        w(x, node, x.c.getPreviewSnippetProps?.(), []);
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "17",
                          (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.snippet,
                        );
                      },
                    );
                  } else {
                    hide(x, [["span", "previewSnippet"]]);
                  }
                },
              );
            },
          );
          hide(x, [["span", "marker"]]);
        } else {
          el(
            x,
            pl,
            "18",
            { m: ["span", "marker"] },
            (node: Element) => {
              w(x, node, x.c.getMarkerProps?.(x.p("sourceId")), []);
            },
            (pl: Place) => {
              text(x, pl, "19", x.c.getMarkerText?.(x.p("sourceId")));
            },
          );
          hide(x, [
            ["span", "anchor", 1],
            ["a", "marker"],
            ["span", "preview"],
            ["span", "previewTitle"],
            ["span", "previewHost"],
            ["span", "previewSnippet"],
          ]);
        }
      },
      fr: 1,
      p: { sourceId: [2] },
      fw: ["a", "marker"],
      rf: [["link", ["a", "marker"]]],
    },
    sources: {
      n: "CitationSources",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "20",
          { m: ["section", "sources", 1] },
          (node: Element) => {
            w(x, node, x.c.getSourcesProps?.(), []);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "21",
              {
                t: (x: X) => `h${x.p("headingLevel") ?? ""}`,
                m: ["h{headingLevel}", "sourcesHeading"],
              },
              (node: Element) => {
                w(x, node, x.c.getSourcesHeadingProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "22", x.c.getSourcesLabel?.());
              },
            );
            el(
              x,
              pl,
              "23",
              { m: ["ol", "sourcesList"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getSourcesListProps?.(), []);
              },
              (pl: Place) => {
                slot(x, pl, "default", (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["source", v]]));
                      const k1 = JSON.stringify((it(x1, "source") as unknown as Dyn)?.sourceId);
                      part(x1, pl, `${k}.${k1}.26`, "li", "source", {
                        sourceId: (it(x1, "source") as unknown as Dyn)?.sourceId,
                      });
                    }
                  };
                  each1(x, pl, "25", x.c.getSources?.());
                });
              },
            );
          },
        );
      },
      p: { headingLevel: [4, 4] },
      sl: {
        default: [
          ["ol", "sourcesList"],
          ["section", "sources", 1],
        ],
      },
      pe: [
        ["h{headingLevel}", "sourcesHeading"],
        ["ol", "sourcesList"],
      ],
    },
    source: {
      n: "CitationSource",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "27",
          { m: ["li", "source", 1] },
          (node: Element) => {
            w(x, node, x.c.getSourceProps?.(x.p("sourceId")), []);
          },
          (pl: Place) => {
            if ((x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.link !== undefined) {
              el(
                x,
                pl,
                "29",
                { m: ["a", "sourceLink"], q: [["span", "newTab"]] },
                (node: Element) => {
                  w(x, node, x.c.getSourceLinkProps?.(x.p("sourceId")), []);
                },
                (pl: Place) => {
                  text(x, pl, "30", (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.title);
                  if ((x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.newTab) {
                    el(
                      x,
                      pl,
                      "32",
                      { m: ["span", "newTab"] },
                      (node: Element) => {
                        w(x, node, x.c.getNewTabProps?.(), []);
                      },
                      (pl: Place) => {
                        lit(x, pl, "33", " ");
                        text(x, pl, "34", x.c.getNewTabText?.());
                      },
                    );
                  } else {
                    hide(x, [["span", "newTab"]]);
                  }
                },
              );
              hide(x, [["span", "sourceLink"]]);
            } else {
              el(
                x,
                pl,
                "35",
                { m: ["span", "sourceLink"] },
                (node: Element) => {
                  w(x, node, x.c.getSourceLinkProps?.(x.p("sourceId")), []);
                },
                (pl: Place) => {
                  text(x, pl, "36", (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.title);
                },
              );
              hide(x, [
                ["a", "sourceLink"],
                ["span", "newTab"],
              ]);
            }
            if (!(((x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.host as unknown) === "")) {
              lit(x, pl, "38", " ");
              el(
                x,
                pl,
                "39",
                { m: ["span", "sourceHost"] },
                (node: Element) => {
                  w(x, node, x.c.getSourceHostProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "40", (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.host);
                },
              );
            } else {
              hide(x, [["span", "sourceHost"]]);
            }
            lit(x, pl, "41", " ");
            el(
              x,
              pl,
              "42",
              { m: ["span", "sourceKind"] },
              (node: Element) => {
                w(x, node, x.c.getSourceKindProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "43", (x.c.getSource?.(x.p("sourceId")) as unknown as Dyn)?.kind);
              },
            );
          },
        );
      },
      p: { sourceId: [2] },
    },
  },
  k: [
    "anchor",
    "marker",
    "newTab",
    "preview",
    "previewHost",
    "previewSnippet",
    "previewTitle",
    "source",
    "sourceHost",
    "sourceKind",
    "sourceLink",
    "sources",
    "sourcesHeading",
    "sourcesList",
  ],
  ctl: (x: X) =>
    createCitationsController({
      id: x.s.id(),
      sources: () => x.p("sources"),
      numbers: () => x.p("numbers"),
      linkTarget: x.p("linkTarget"),
      allowedProtocols: x.p("allowedProtocols"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-citations>`: Citations, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiCitationsElement extends WuiElement<WuiCitationsEventMap> {
  static override readonly family: Family = family;

  /** The message's sources. */
  declare sources: readonly SourcePart[];

  /** Each source's number. */
  declare numbers: ReadonlyMap<string, number> | undefined;

  declare linkTarget: "_blank" | "_self";

  declare allowedProtocols: readonly string[] | undefined;
}

/** Registers `<wui-citations>`; safe to call more than once. */
export function defineCitations(): void {
  define("wui-citations", WuiCitationsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-citations": WuiCitationsElement;
  }
}
