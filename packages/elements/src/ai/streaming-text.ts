// Generated from packages/core/src/blueprint/components/ai/streaming-text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 018417641e5e603b
import {
  type CitationRef,
  createStreamingTextController,
  fenceCode,
  tableCellAlign,
  tightItemInlines,
} from "@weiui/core/ai";
import { defineCodeBlock } from "../ai/code-block.js";
import { announce, announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import { ctx } from "../runtime/context.js";
import { dispose } from "../runtime/dispose.js";
import { effects } from "../runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { concat, method } from "../runtime/expr.js";
import { it } from "../runtime/item.js";
import { binding } from "../runtime/models.js";
import { nest } from "../runtime/nest.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, lit, text } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-streaming-text>` and its parts dispatch. */
export interface WuiStreamingTextEventMap extends HTMLElementEventMap {}

/** StreamingText's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "streaming-text",
  root: {
    n: "StreamingText",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), []);
        },
        (pl: Place) => {
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["block", v]]));
              const k1 = JSON.stringify((it(x1, "block") as unknown as Dyn)?.key);
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "paragraph") {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.4`,
                  {
                    m: ["p", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k2 = JSON.stringify((it(x2, "node") as unknown as Dyn)?.key);
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x2, pl, `${k}.${k2}.7`, (it(x2, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(x2, pl, `${k}.${k2}.9`, { m: ["strong"] }, undefined, (pl: Place) => {
                            each2(
                              x2,
                              pl,
                              `${k}.${k2}.10`,
                              (it(x2, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x2, pl, `${k}.${k2}.12`, { m: ["em"] }, undefined, (pl: Place) => {
                            each2(
                              x2,
                              pl,
                              `${k}.${k2}.13`,
                              (it(x2, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x2, pl, `${k}.${k2}.15`, { m: ["s"] }, undefined, (pl: Place) => {
                            each2(
                              x2,
                              pl,
                              `${k}.${k2}.16`,
                              (it(x2, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x2, pl, `${k}.${k2}.18`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(x2, pl, `${k}.${k2}.19`, (it(x2, "node") as unknown as Dyn)?.text);
                          });
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x2, pl, `${k}.${k2}.21`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x2,
                            pl,
                            `${k}.${k2}.23`,
                            x2.c.getImageText?.((it(x2, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x2, pl, `${k}.${k2}.25`, { m: ["img", "image"] }, (node: Element) => {
                            w(x2, node, x2.c.getImageProps?.(it(x2, "node")), [], {
                              a: { alt: (it(x2, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x2, [["img", "image"]]);
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x2, pl, `${k}.${k2}.28`, x2.c.getCitationText?.(it(x2, "node")));
                        } else {
                        }
                        if (((it(x2, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.30`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x2, node, x2.c.getLinkProps?.(it(x2, "node")), []);
                            },
                            (pl: Place) => {
                              each2(
                                x2,
                                pl,
                                `${k}.${k2}.31`,
                                (it(x2, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x2, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x2,
                                  pl,
                                  `${k}.${k2}.33`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x2, node, x2.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x2,
                                      pl,
                                      `${k}.${k2}.34`,
                                      concat(" ", x2.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x2, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x2, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x2, pl, `${k}.${k2}.36`, " ");
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.37`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x2, node, x2.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x2,
                                  pl,
                                  `${k}.${k2}.38`,
                                  concat("(", (it(x2, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x2, [["span", "host"]]);
                          }
                        } else {
                          hide(x2, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each2(x1, pl, `${k}.${k1}.5`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.40`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["p", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 1
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.42`,
                  {
                    m: ["h1", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x3 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k3 = JSON.stringify((it(x3, "node") as unknown as Dyn)?.key);
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x3, pl, `${k}.${k3}.45`, (it(x3, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(x3, pl, `${k}.${k3}.47`, { m: ["strong"] }, undefined, (pl: Place) => {
                            each3(
                              x3,
                              pl,
                              `${k}.${k3}.48`,
                              (it(x3, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x3, pl, `${k}.${k3}.50`, { m: ["em"] }, undefined, (pl: Place) => {
                            each3(
                              x3,
                              pl,
                              `${k}.${k3}.51`,
                              (it(x3, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x3, pl, `${k}.${k3}.53`, { m: ["s"] }, undefined, (pl: Place) => {
                            each3(
                              x3,
                              pl,
                              `${k}.${k3}.54`,
                              (it(x3, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x3, pl, `${k}.${k3}.56`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(x3, pl, `${k}.${k3}.57`, (it(x3, "node") as unknown as Dyn)?.text);
                          });
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x3, pl, `${k}.${k3}.59`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x3,
                            pl,
                            `${k}.${k3}.61`,
                            x3.c.getImageText?.((it(x3, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x3, pl, `${k}.${k3}.63`, { m: ["img", "image"] }, (node: Element) => {
                            w(x3, node, x3.c.getImageProps?.(it(x3, "node")), [], {
                              a: { alt: (it(x3, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x3, [["img", "image"]]);
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x3, pl, `${k}.${k3}.66`, x3.c.getCitationText?.(it(x3, "node")));
                        } else {
                        }
                        if (((it(x3, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x3,
                            pl,
                            `${k}.${k3}.68`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x3, node, x3.c.getLinkProps?.(it(x3, "node")), []);
                            },
                            (pl: Place) => {
                              each3(
                                x3,
                                pl,
                                `${k}.${k3}.69`,
                                (it(x3, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x3, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x3,
                                  pl,
                                  `${k}.${k3}.71`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x3, node, x3.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x3,
                                      pl,
                                      `${k}.${k3}.72`,
                                      concat(" ", x3.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x3, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x3, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x3, pl, `${k}.${k3}.74`, " ");
                            el(
                              x3,
                              pl,
                              `${k}.${k3}.75`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x3, node, x3.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x3,
                                  pl,
                                  `${k}.${k3}.76`,
                                  concat("(", (it(x3, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x3, [["span", "host"]]);
                          }
                        } else {
                          hide(x3, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each3(x1, pl, `${k}.${k1}.43`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.78`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h1", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 2
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.80`,
                  {
                    m: ["h2", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each4 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x4 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k4 = JSON.stringify((it(x4, "node") as unknown as Dyn)?.key);
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x4, pl, `${k}.${k4}.83`, (it(x4, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(x4, pl, `${k}.${k4}.85`, { m: ["strong"] }, undefined, (pl: Place) => {
                            each4(
                              x4,
                              pl,
                              `${k}.${k4}.86`,
                              (it(x4, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x4, pl, `${k}.${k4}.88`, { m: ["em"] }, undefined, (pl: Place) => {
                            each4(
                              x4,
                              pl,
                              `${k}.${k4}.89`,
                              (it(x4, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x4, pl, `${k}.${k4}.91`, { m: ["s"] }, undefined, (pl: Place) => {
                            each4(
                              x4,
                              pl,
                              `${k}.${k4}.92`,
                              (it(x4, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x4, pl, `${k}.${k4}.94`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(x4, pl, `${k}.${k4}.95`, (it(x4, "node") as unknown as Dyn)?.text);
                          });
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x4, pl, `${k}.${k4}.97`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x4,
                            pl,
                            `${k}.${k4}.99`,
                            x4.c.getImageText?.((it(x4, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x4, pl, `${k}.${k4}.101`, { m: ["img", "image"] }, (node: Element) => {
                            w(x4, node, x4.c.getImageProps?.(it(x4, "node")), [], {
                              a: { alt: (it(x4, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x4, [["img", "image"]]);
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x4, pl, `${k}.${k4}.104`, x4.c.getCitationText?.(it(x4, "node")));
                        } else {
                        }
                        if (((it(x4, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x4,
                            pl,
                            `${k}.${k4}.106`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x4, node, x4.c.getLinkProps?.(it(x4, "node")), []);
                            },
                            (pl: Place) => {
                              each4(
                                x4,
                                pl,
                                `${k}.${k4}.107`,
                                (it(x4, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x4, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x4,
                                  pl,
                                  `${k}.${k4}.109`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x4, node, x4.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x4,
                                      pl,
                                      `${k}.${k4}.110`,
                                      concat(" ", x4.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x4, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x4, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x4, pl, `${k}.${k4}.112`, " ");
                            el(
                              x4,
                              pl,
                              `${k}.${k4}.113`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x4, node, x4.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x4,
                                  pl,
                                  `${k}.${k4}.114`,
                                  concat("(", (it(x4, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x4, [["span", "host"]]);
                          }
                        } else {
                          hide(x4, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each4(x1, pl, `${k}.${k1}.81`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.116`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h2", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 3
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.118`,
                  {
                    m: ["h3", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each5 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x5 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k5 = JSON.stringify((it(x5, "node") as unknown as Dyn)?.key);
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x5, pl, `${k}.${k5}.121`, (it(x5, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(
                            x5,
                            pl,
                            `${k}.${k5}.123`,
                            { m: ["strong"] },
                            undefined,
                            (pl: Place) => {
                              each5(
                                x5,
                                pl,
                                `${k}.${k5}.124`,
                                (it(x5, "node") as unknown as Dyn)?.children,
                              );
                            },
                          );
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x5, pl, `${k}.${k5}.126`, { m: ["em"] }, undefined, (pl: Place) => {
                            each5(
                              x5,
                              pl,
                              `${k}.${k5}.127`,
                              (it(x5, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x5, pl, `${k}.${k5}.129`, { m: ["s"] }, undefined, (pl: Place) => {
                            each5(
                              x5,
                              pl,
                              `${k}.${k5}.130`,
                              (it(x5, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x5, pl, `${k}.${k5}.132`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(
                              x5,
                              pl,
                              `${k}.${k5}.133`,
                              (it(x5, "node") as unknown as Dyn)?.text,
                            );
                          });
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x5, pl, `${k}.${k5}.135`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x5,
                            pl,
                            `${k}.${k5}.137`,
                            x5.c.getImageText?.((it(x5, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x5, pl, `${k}.${k5}.139`, { m: ["img", "image"] }, (node: Element) => {
                            w(x5, node, x5.c.getImageProps?.(it(x5, "node")), [], {
                              a: { alt: (it(x5, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x5, [["img", "image"]]);
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x5, pl, `${k}.${k5}.142`, x5.c.getCitationText?.(it(x5, "node")));
                        } else {
                        }
                        if (((it(x5, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x5,
                            pl,
                            `${k}.${k5}.144`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x5, node, x5.c.getLinkProps?.(it(x5, "node")), []);
                            },
                            (pl: Place) => {
                              each5(
                                x5,
                                pl,
                                `${k}.${k5}.145`,
                                (it(x5, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x5, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x5,
                                  pl,
                                  `${k}.${k5}.147`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x5, node, x5.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x5,
                                      pl,
                                      `${k}.${k5}.148`,
                                      concat(" ", x5.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x5, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x5, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x5, pl, `${k}.${k5}.150`, " ");
                            el(
                              x5,
                              pl,
                              `${k}.${k5}.151`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x5, node, x5.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x5,
                                  pl,
                                  `${k}.${k5}.152`,
                                  concat("(", (it(x5, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x5, [["span", "host"]]);
                          }
                        } else {
                          hide(x5, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each5(x1, pl, `${k}.${k1}.119`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.154`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h3", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 4
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.156`,
                  {
                    m: ["h4", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each6 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x6 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k6 = JSON.stringify((it(x6, "node") as unknown as Dyn)?.key);
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x6, pl, `${k}.${k6}.159`, (it(x6, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(
                            x6,
                            pl,
                            `${k}.${k6}.161`,
                            { m: ["strong"] },
                            undefined,
                            (pl: Place) => {
                              each6(
                                x6,
                                pl,
                                `${k}.${k6}.162`,
                                (it(x6, "node") as unknown as Dyn)?.children,
                              );
                            },
                          );
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x6, pl, `${k}.${k6}.164`, { m: ["em"] }, undefined, (pl: Place) => {
                            each6(
                              x6,
                              pl,
                              `${k}.${k6}.165`,
                              (it(x6, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x6, pl, `${k}.${k6}.167`, { m: ["s"] }, undefined, (pl: Place) => {
                            each6(
                              x6,
                              pl,
                              `${k}.${k6}.168`,
                              (it(x6, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x6, pl, `${k}.${k6}.170`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(
                              x6,
                              pl,
                              `${k}.${k6}.171`,
                              (it(x6, "node") as unknown as Dyn)?.text,
                            );
                          });
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x6, pl, `${k}.${k6}.173`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x6,
                            pl,
                            `${k}.${k6}.175`,
                            x6.c.getImageText?.((it(x6, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x6, pl, `${k}.${k6}.177`, { m: ["img", "image"] }, (node: Element) => {
                            w(x6, node, x6.c.getImageProps?.(it(x6, "node")), [], {
                              a: { alt: (it(x6, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x6, [["img", "image"]]);
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x6, pl, `${k}.${k6}.180`, x6.c.getCitationText?.(it(x6, "node")));
                        } else {
                        }
                        if (((it(x6, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x6,
                            pl,
                            `${k}.${k6}.182`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x6, node, x6.c.getLinkProps?.(it(x6, "node")), []);
                            },
                            (pl: Place) => {
                              each6(
                                x6,
                                pl,
                                `${k}.${k6}.183`,
                                (it(x6, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x6, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x6,
                                  pl,
                                  `${k}.${k6}.185`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x6, node, x6.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x6,
                                      pl,
                                      `${k}.${k6}.186`,
                                      concat(" ", x6.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x6, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x6, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x6, pl, `${k}.${k6}.188`, " ");
                            el(
                              x6,
                              pl,
                              `${k}.${k6}.189`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x6, node, x6.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x6,
                                  pl,
                                  `${k}.${k6}.190`,
                                  concat("(", (it(x6, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x6, [["span", "host"]]);
                          }
                        } else {
                          hide(x6, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each6(x1, pl, `${k}.${k1}.157`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.192`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h4", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 5
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.194`,
                  {
                    m: ["h5", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each7 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x7 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k7 = JSON.stringify((it(x7, "node") as unknown as Dyn)?.key);
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x7, pl, `${k}.${k7}.197`, (it(x7, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(
                            x7,
                            pl,
                            `${k}.${k7}.199`,
                            { m: ["strong"] },
                            undefined,
                            (pl: Place) => {
                              each7(
                                x7,
                                pl,
                                `${k}.${k7}.200`,
                                (it(x7, "node") as unknown as Dyn)?.children,
                              );
                            },
                          );
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x7, pl, `${k}.${k7}.202`, { m: ["em"] }, undefined, (pl: Place) => {
                            each7(
                              x7,
                              pl,
                              `${k}.${k7}.203`,
                              (it(x7, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x7, pl, `${k}.${k7}.205`, { m: ["s"] }, undefined, (pl: Place) => {
                            each7(
                              x7,
                              pl,
                              `${k}.${k7}.206`,
                              (it(x7, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x7, pl, `${k}.${k7}.208`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(
                              x7,
                              pl,
                              `${k}.${k7}.209`,
                              (it(x7, "node") as unknown as Dyn)?.text,
                            );
                          });
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x7, pl, `${k}.${k7}.211`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x7,
                            pl,
                            `${k}.${k7}.213`,
                            x7.c.getImageText?.((it(x7, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x7, pl, `${k}.${k7}.215`, { m: ["img", "image"] }, (node: Element) => {
                            w(x7, node, x7.c.getImageProps?.(it(x7, "node")), [], {
                              a: { alt: (it(x7, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x7, [["img", "image"]]);
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x7, pl, `${k}.${k7}.218`, x7.c.getCitationText?.(it(x7, "node")));
                        } else {
                        }
                        if (((it(x7, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x7,
                            pl,
                            `${k}.${k7}.220`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x7, node, x7.c.getLinkProps?.(it(x7, "node")), []);
                            },
                            (pl: Place) => {
                              each7(
                                x7,
                                pl,
                                `${k}.${k7}.221`,
                                (it(x7, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x7, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x7,
                                  pl,
                                  `${k}.${k7}.223`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x7, node, x7.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x7,
                                      pl,
                                      `${k}.${k7}.224`,
                                      concat(" ", x7.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x7, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x7, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x7, pl, `${k}.${k7}.226`, " ");
                            el(
                              x7,
                              pl,
                              `${k}.${k7}.227`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x7, node, x7.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x7,
                                  pl,
                                  `${k}.${k7}.228`,
                                  concat("(", (it(x7, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x7, [["span", "host"]]);
                          }
                        } else {
                          hide(x7, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each7(x1, pl, `${k}.${k1}.195`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.230`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h5", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (
                ((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "heading" &&
                ((it(x1, "block") as unknown as Dyn)?.level as unknown) === 6
              ) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.232`,
                  {
                    m: ["h6", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["span", "caret"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    const each8 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x8 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
                        const k8 = JSON.stringify((it(x8, "node") as unknown as Dyn)?.key);
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "text") {
                          text(x8, pl, `${k}.${k8}.235`, (it(x8, "node") as unknown as Dyn)?.text);
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "strong") {
                          el(
                            x8,
                            pl,
                            `${k}.${k8}.237`,
                            { m: ["strong"] },
                            undefined,
                            (pl: Place) => {
                              each8(
                                x8,
                                pl,
                                `${k}.${k8}.238`,
                                (it(x8, "node") as unknown as Dyn)?.children,
                              );
                            },
                          );
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "emphasis") {
                          el(x8, pl, `${k}.${k8}.240`, { m: ["em"] }, undefined, (pl: Place) => {
                            each8(
                              x8,
                              pl,
                              `${k}.${k8}.241`,
                              (it(x8, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "strike") {
                          el(x8, pl, `${k}.${k8}.243`, { m: ["s"] }, undefined, (pl: Place) => {
                            each8(
                              x8,
                              pl,
                              `${k}.${k8}.244`,
                              (it(x8, "node") as unknown as Dyn)?.children,
                            );
                          });
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "code") {
                          el(x8, pl, `${k}.${k8}.246`, { m: ["code"] }, undefined, (pl: Place) => {
                            text(
                              x8,
                              pl,
                              `${k}.${k8}.247`,
                              (it(x8, "node") as unknown as Dyn)?.text,
                            );
                          });
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "break") {
                          el(x8, pl, `${k}.${k8}.249`, { m: ["br"] });
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "imageText") {
                          text(
                            x8,
                            pl,
                            `${k}.${k8}.251`,
                            x8.c.getImageText?.((it(x8, "node") as unknown as Dyn)?.alt),
                          );
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "image") {
                          el(x8, pl, `${k}.${k8}.253`, { m: ["img", "image"] }, (node: Element) => {
                            w(x8, node, x8.c.getImageProps?.(it(x8, "node")), [], {
                              a: { alt: (it(x8, "node") as unknown as Dyn)?.alt },
                            });
                          });
                        } else {
                          hide(x8, [["img", "image"]]);
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "citation") {
                          text(x8, pl, `${k}.${k8}.256`, x8.c.getCitationText?.(it(x8, "node")));
                        } else {
                        }
                        if (((it(x8, "node") as unknown as Dyn)?.type as unknown) === "link") {
                          el(
                            x8,
                            pl,
                            `${k}.${k8}.258`,
                            { m: ["a", "link"], q: [["span", "newTab"]] },
                            (node: Element) => {
                              w(x8, node, x8.c.getLinkProps?.(it(x8, "node")), []);
                            },
                            (pl: Place) => {
                              each8(
                                x8,
                                pl,
                                `${k}.${k8}.259`,
                                (it(x8, "node") as unknown as Dyn)?.children,
                              );
                              if ((it(x8, "node") as unknown as Dyn)?.newTab) {
                                el(
                                  x8,
                                  pl,
                                  `${k}.${k8}.261`,
                                  { m: ["span", "newTab"] },
                                  (node: Element) => {
                                    w(x8, node, x8.c.getNewTabProps?.(), []);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x8,
                                      pl,
                                      `${k}.${k8}.262`,
                                      concat(" ", x8.c.getNewTabText?.()),
                                    );
                                  },
                                );
                              } else {
                                hide(x8, [["span", "newTab"]]);
                              }
                            },
                          );
                          if (!(((it(x8, "node") as unknown as Dyn)?.host as unknown) === null)) {
                            lit(x8, pl, `${k}.${k8}.264`, " ");
                            el(
                              x8,
                              pl,
                              `${k}.${k8}.265`,
                              { m: ["span", "host"] },
                              (node: Element) => {
                                w(x8, node, x8.c.getHostProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x8,
                                  pl,
                                  `${k}.${k8}.266`,
                                  concat("(", (it(x8, "node") as unknown as Dyn)?.host, ")"),
                                );
                              },
                            );
                          } else {
                            hide(x8, [["span", "host"]]);
                          }
                        } else {
                          hide(x8, [
                            ["a", "link"],
                            ["span", "newTab"],
                            ["span", "host"],
                          ]);
                        }
                      }
                    };
                    each8(x1, pl, `${k}.${k1}.233`, (it(x1, "block") as unknown as Dyn)?.inlines);
                    if ((it(x1, "block") as unknown) === x1.c.getCaretBlock?.()) {
                      el(x1, pl, `${k}.${k1}.268`, { m: ["span", "caret"] }, (node: Element) => {
                        w(x1, node, x1.c.getCaretProps?.(), []);
                      });
                    } else {
                      hide(x1, [["span", "caret"]]);
                    }
                  },
                );
              } else {
                hide(x1, [
                  ["h6", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["span", "caret"],
                ]);
              }
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "code") {
                nest(x1, pl, `${k}.${k1}.271`, "wui-code-block", {
                  code: fenceCode(it(x1, "block") as never),
                  language: (it(x1, "block") as unknown as Dyn)?.language,
                  streaming: !(it(x1, "block") as unknown as Dyn)?.closed,
                });
              } else {
              }
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "blockquote") {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.273`,
                  { m: ["blockquote", "block"] },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    each1(x1, pl, `${k}.${k1}.274`, (it(x1, "block") as unknown as Dyn)?.blocks);
                  },
                );
              } else {
                hide(x1, [["blockquote", "block"]]);
              }
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "list") {
                if ((it(x1, "block") as unknown as Dyn)?.ordered) {
                  el(
                    x1,
                    pl,
                    `${k}.${k1}.277`,
                    {
                      m: ["ol", "block"],
                      q: [
                        ["img", "image"],
                        ["a", "link"],
                        ["span", "newTab"],
                        ["span", "host"],
                      ],
                      sl: ["citation"],
                    },
                    (node: Element) => {
                      w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                    },
                    (pl: Place) => {
                      const each9 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x9 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                          const k9 = JSON.stringify((it(x9, "entry") as unknown as Dyn)?.key);
                          el(
                            x9,
                            pl,
                            `${k}.${k9}.279`,
                            {
                              m: ["li"],
                              q: [
                                ["img", "image"],
                                ["a", "link"],
                                ["span", "newTab"],
                                ["span", "host"],
                              ],
                              sl: ["citation"],
                            },
                            undefined,
                            (pl: Place) => {
                              if (
                                tightItemInlines(
                                  it(x9, "block") as never,
                                  it(x9, "entry") as never,
                                ) !== undefined
                              ) {
                                const each10 = (x: X, pl: Place, k: string, of: unknown): void => {
                                  for (const v of list(of)) {
                                    const x10 = x.at(
                                      new Map<string, unknown>([...(x.i ?? []), ["node", v]]),
                                    );
                                    const k10 = JSON.stringify(
                                      (it(x10, "node") as unknown as Dyn)?.key,
                                    );
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "text"
                                    ) {
                                      text(
                                        x10,
                                        pl,
                                        `${k}.${k10}.283`,
                                        (it(x10, "node") as unknown as Dyn)?.text,
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "strong"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.285`,
                                        { m: ["strong"] },
                                        undefined,
                                        (pl: Place) => {
                                          each10(
                                            x10,
                                            pl,
                                            `${k}.${k10}.286`,
                                            (it(x10, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "emphasis"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.288`,
                                        { m: ["em"] },
                                        undefined,
                                        (pl: Place) => {
                                          each10(
                                            x10,
                                            pl,
                                            `${k}.${k10}.289`,
                                            (it(x10, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "strike"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.291`,
                                        { m: ["s"] },
                                        undefined,
                                        (pl: Place) => {
                                          each10(
                                            x10,
                                            pl,
                                            `${k}.${k10}.292`,
                                            (it(x10, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "code"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.294`,
                                        { m: ["code"] },
                                        undefined,
                                        (pl: Place) => {
                                          text(
                                            x10,
                                            pl,
                                            `${k}.${k10}.295`,
                                            (it(x10, "node") as unknown as Dyn)?.text,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "break"
                                    ) {
                                      el(x10, pl, `${k}.${k10}.297`, { m: ["br"] });
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "imageText"
                                    ) {
                                      text(
                                        x10,
                                        pl,
                                        `${k}.${k10}.299`,
                                        x10.c.getImageText?.(
                                          (it(x10, "node") as unknown as Dyn)?.alt,
                                        ),
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "image"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.301`,
                                        { m: ["img", "image"] },
                                        (node: Element) => {
                                          w(x10, node, x10.c.getImageProps?.(it(x10, "node")), [], {
                                            a: { alt: (it(x10, "node") as unknown as Dyn)?.alt },
                                          });
                                        },
                                      );
                                    } else {
                                      hide(x10, [["img", "image"]]);
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "citation"
                                    ) {
                                      text(
                                        x10,
                                        pl,
                                        `${k}.${k10}.304`,
                                        x10.c.getCitationText?.(it(x10, "node")),
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x10, "node") as unknown as Dyn)?.type as unknown) ===
                                      "link"
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.306`,
                                        { m: ["a", "link"], q: [["span", "newTab"]] },
                                        (node: Element) => {
                                          w(x10, node, x10.c.getLinkProps?.(it(x10, "node")), []);
                                        },
                                        (pl: Place) => {
                                          each10(
                                            x10,
                                            pl,
                                            `${k}.${k10}.307`,
                                            (it(x10, "node") as unknown as Dyn)?.children,
                                          );
                                          if ((it(x10, "node") as unknown as Dyn)?.newTab) {
                                            el(
                                              x10,
                                              pl,
                                              `${k}.${k10}.309`,
                                              { m: ["span", "newTab"] },
                                              (node: Element) => {
                                                w(x10, node, x10.c.getNewTabProps?.(), []);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x10,
                                                  pl,
                                                  `${k}.${k10}.310`,
                                                  concat(" ", x10.c.getNewTabText?.()),
                                                );
                                              },
                                            );
                                          } else {
                                            hide(x10, [["span", "newTab"]]);
                                          }
                                        },
                                      );
                                      if (
                                        !(
                                          ((it(x10, "node") as unknown as Dyn)?.host as unknown) ===
                                          null
                                        )
                                      ) {
                                        lit(x10, pl, `${k}.${k10}.312`, " ");
                                        el(
                                          x10,
                                          pl,
                                          `${k}.${k10}.313`,
                                          { m: ["span", "host"] },
                                          (node: Element) => {
                                            w(x10, node, x10.c.getHostProps?.(), []);
                                          },
                                          (pl: Place) => {
                                            text(
                                              x10,
                                              pl,
                                              `${k}.${k10}.314`,
                                              concat(
                                                "(",
                                                (it(x10, "node") as unknown as Dyn)?.host,
                                                ")",
                                              ),
                                            );
                                          },
                                        );
                                      } else {
                                        hide(x10, [["span", "host"]]);
                                      }
                                    } else {
                                      hide(x10, [
                                        ["a", "link"],
                                        ["span", "newTab"],
                                        ["span", "host"],
                                      ]);
                                    }
                                  }
                                };
                                each10(
                                  x9,
                                  pl,
                                  `${k}.${k9}.281`,
                                  tightItemInlines(
                                    it(x9, "block") as never,
                                    it(x9, "entry") as never,
                                  ) ?? [],
                                );
                              } else {
                                each1(
                                  x9,
                                  pl,
                                  `${k}.${k9}.315`,
                                  (it(x9, "entry") as unknown as Dyn)?.blocks,
                                );
                                hide(x9, [
                                  ["img", "image"],
                                  ["a", "link"],
                                  ["span", "newTab"],
                                  ["span", "host"],
                                ]);
                              }
                            },
                          );
                        }
                      };
                      each9(x1, pl, `${k}.${k1}.278`, (it(x1, "block") as unknown as Dyn)?.items);
                    },
                  );
                  hide(x1, [
                    ["ul", "block"],
                    ["img", "image"],
                    ["a", "link"],
                    ["span", "newTab"],
                    ["span", "host"],
                  ]);
                } else {
                  el(
                    x1,
                    pl,
                    `${k}.${k1}.316`,
                    {
                      m: ["ul", "block"],
                      q: [
                        ["img", "image"],
                        ["a", "link"],
                        ["span", "newTab"],
                        ["span", "host"],
                      ],
                      sl: ["citation"],
                    },
                    (node: Element) => {
                      w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                    },
                    (pl: Place) => {
                      const each11 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x11 = x.at(
                            new Map<string, unknown>([...(x.i ?? []), ["entry", v]]),
                          );
                          const k11 = JSON.stringify((it(x11, "entry") as unknown as Dyn)?.key);
                          el(
                            x11,
                            pl,
                            `${k}.${k11}.318`,
                            {
                              m: ["li"],
                              q: [
                                ["img", "image"],
                                ["a", "link"],
                                ["span", "newTab"],
                                ["span", "host"],
                              ],
                              sl: ["citation"],
                            },
                            undefined,
                            (pl: Place) => {
                              if (
                                tightItemInlines(
                                  it(x11, "block") as never,
                                  it(x11, "entry") as never,
                                ) !== undefined
                              ) {
                                const each12 = (x: X, pl: Place, k: string, of: unknown): void => {
                                  for (const v of list(of)) {
                                    const x12 = x.at(
                                      new Map<string, unknown>([...(x.i ?? []), ["node", v]]),
                                    );
                                    const k12 = JSON.stringify(
                                      (it(x12, "node") as unknown as Dyn)?.key,
                                    );
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "text"
                                    ) {
                                      text(
                                        x12,
                                        pl,
                                        `${k}.${k12}.322`,
                                        (it(x12, "node") as unknown as Dyn)?.text,
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "strong"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.324`,
                                        { m: ["strong"] },
                                        undefined,
                                        (pl: Place) => {
                                          each12(
                                            x12,
                                            pl,
                                            `${k}.${k12}.325`,
                                            (it(x12, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "emphasis"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.327`,
                                        { m: ["em"] },
                                        undefined,
                                        (pl: Place) => {
                                          each12(
                                            x12,
                                            pl,
                                            `${k}.${k12}.328`,
                                            (it(x12, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "strike"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.330`,
                                        { m: ["s"] },
                                        undefined,
                                        (pl: Place) => {
                                          each12(
                                            x12,
                                            pl,
                                            `${k}.${k12}.331`,
                                            (it(x12, "node") as unknown as Dyn)?.children,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "code"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.333`,
                                        { m: ["code"] },
                                        undefined,
                                        (pl: Place) => {
                                          text(
                                            x12,
                                            pl,
                                            `${k}.${k12}.334`,
                                            (it(x12, "node") as unknown as Dyn)?.text,
                                          );
                                        },
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "break"
                                    ) {
                                      el(x12, pl, `${k}.${k12}.336`, { m: ["br"] });
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "imageText"
                                    ) {
                                      text(
                                        x12,
                                        pl,
                                        `${k}.${k12}.338`,
                                        x12.c.getImageText?.(
                                          (it(x12, "node") as unknown as Dyn)?.alt,
                                        ),
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "image"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.340`,
                                        { m: ["img", "image"] },
                                        (node: Element) => {
                                          w(x12, node, x12.c.getImageProps?.(it(x12, "node")), [], {
                                            a: { alt: (it(x12, "node") as unknown as Dyn)?.alt },
                                          });
                                        },
                                      );
                                    } else {
                                      hide(x12, [["img", "image"]]);
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "citation"
                                    ) {
                                      text(
                                        x12,
                                        pl,
                                        `${k}.${k12}.343`,
                                        x12.c.getCitationText?.(it(x12, "node")),
                                      );
                                    } else {
                                    }
                                    if (
                                      ((it(x12, "node") as unknown as Dyn)?.type as unknown) ===
                                      "link"
                                    ) {
                                      el(
                                        x12,
                                        pl,
                                        `${k}.${k12}.345`,
                                        { m: ["a", "link"], q: [["span", "newTab"]] },
                                        (node: Element) => {
                                          w(x12, node, x12.c.getLinkProps?.(it(x12, "node")), []);
                                        },
                                        (pl: Place) => {
                                          each12(
                                            x12,
                                            pl,
                                            `${k}.${k12}.346`,
                                            (it(x12, "node") as unknown as Dyn)?.children,
                                          );
                                          if ((it(x12, "node") as unknown as Dyn)?.newTab) {
                                            el(
                                              x12,
                                              pl,
                                              `${k}.${k12}.348`,
                                              { m: ["span", "newTab"] },
                                              (node: Element) => {
                                                w(x12, node, x12.c.getNewTabProps?.(), []);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x12,
                                                  pl,
                                                  `${k}.${k12}.349`,
                                                  concat(" ", x12.c.getNewTabText?.()),
                                                );
                                              },
                                            );
                                          } else {
                                            hide(x12, [["span", "newTab"]]);
                                          }
                                        },
                                      );
                                      if (
                                        !(
                                          ((it(x12, "node") as unknown as Dyn)?.host as unknown) ===
                                          null
                                        )
                                      ) {
                                        lit(x12, pl, `${k}.${k12}.351`, " ");
                                        el(
                                          x12,
                                          pl,
                                          `${k}.${k12}.352`,
                                          { m: ["span", "host"] },
                                          (node: Element) => {
                                            w(x12, node, x12.c.getHostProps?.(), []);
                                          },
                                          (pl: Place) => {
                                            text(
                                              x12,
                                              pl,
                                              `${k}.${k12}.353`,
                                              concat(
                                                "(",
                                                (it(x12, "node") as unknown as Dyn)?.host,
                                                ")",
                                              ),
                                            );
                                          },
                                        );
                                      } else {
                                        hide(x12, [["span", "host"]]);
                                      }
                                    } else {
                                      hide(x12, [
                                        ["a", "link"],
                                        ["span", "newTab"],
                                        ["span", "host"],
                                      ]);
                                    }
                                  }
                                };
                                each12(
                                  x11,
                                  pl,
                                  `${k}.${k11}.320`,
                                  tightItemInlines(
                                    it(x11, "block") as never,
                                    it(x11, "entry") as never,
                                  ) ?? [],
                                );
                              } else {
                                each1(
                                  x11,
                                  pl,
                                  `${k}.${k11}.354`,
                                  (it(x11, "entry") as unknown as Dyn)?.blocks,
                                );
                                hide(x11, [
                                  ["img", "image"],
                                  ["a", "link"],
                                  ["span", "newTab"],
                                  ["span", "host"],
                                ]);
                              }
                            },
                          );
                        }
                      };
                      each11(x1, pl, `${k}.${k1}.317`, (it(x1, "block") as unknown as Dyn)?.items);
                    },
                  );
                  hide(x1, [
                    ["ol", "block"],
                    ["img", "image"],
                    ["a", "link"],
                    ["span", "newTab"],
                    ["span", "host"],
                  ]);
                }
              } else {
                hide(x1, [
                  ["ol", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["ul", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                ]);
              }
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "table") {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.356`,
                  {
                    m: ["table", "block"],
                    q: [
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                      ["img", "image"],
                      ["a", "link"],
                      ["span", "newTab"],
                      ["span", "host"],
                    ],
                    sl: ["citation"],
                  },
                  (node: Element) => {
                    w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                  },
                  (pl: Place) => {
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.357`,
                      {
                        m: ["thead"],
                        q: [
                          ["img", "image"],
                          ["a", "link"],
                          ["span", "newTab"],
                          ["span", "host"],
                        ],
                        sl: ["citation"],
                      },
                      undefined,
                      (pl: Place) => {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.358`,
                          {
                            m: ["tr"],
                            q: [
                              ["img", "image"],
                              ["a", "link"],
                              ["span", "newTab"],
                              ["span", "host"],
                            ],
                            sl: ["citation"],
                          },
                          undefined,
                          (pl: Place) => {
                            const each13 = (x: X, pl: Place, k: string, of: unknown): void => {
                              for (const [i13, v] of list(of).entries()) {
                                const x13 = x.at(
                                  new Map<string, unknown>([
                                    ...(x.i ?? []),
                                    ["cell", v],
                                    ["column", i13],
                                  ]),
                                );
                                const k13 = JSON.stringify(
                                  (it(x13, "cell") as unknown as Dyn)?.key,
                                );
                                el(
                                  x13,
                                  pl,
                                  `${k}.${k13}.360`,
                                  {
                                    m: ["th"],
                                    q: [
                                      ["img", "image"],
                                      ["a", "link"],
                                      ["span", "newTab"],
                                      ["span", "host"],
                                    ],
                                    sl: ["citation"],
                                  },
                                  (node: Element) => {
                                    w(x13, node, undefined, [], {
                                      a: { scope: "col" },
                                      s: {
                                        "text-align": tableCellAlign(
                                          it(x13, "block") as never,
                                          it(x13, "column") as never,
                                        ),
                                      },
                                    });
                                  },
                                  (pl: Place) => {
                                    const each14 = (
                                      x: X,
                                      pl: Place,
                                      k: string,
                                      of: unknown,
                                    ): void => {
                                      for (const v of list(of)) {
                                        const x14 = x.at(
                                          new Map<string, unknown>([...(x.i ?? []), ["node", v]]),
                                        );
                                        const k14 = JSON.stringify(
                                          (it(x14, "node") as unknown as Dyn)?.key,
                                        );
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "text"
                                        ) {
                                          text(
                                            x14,
                                            pl,
                                            `${k}.${k14}.363`,
                                            (it(x14, "node") as unknown as Dyn)?.text,
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "strong"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.365`,
                                            { m: ["strong"] },
                                            undefined,
                                            (pl: Place) => {
                                              each14(
                                                x14,
                                                pl,
                                                `${k}.${k14}.366`,
                                                (it(x14, "node") as unknown as Dyn)?.children,
                                              );
                                            },
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "emphasis"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.368`,
                                            { m: ["em"] },
                                            undefined,
                                            (pl: Place) => {
                                              each14(
                                                x14,
                                                pl,
                                                `${k}.${k14}.369`,
                                                (it(x14, "node") as unknown as Dyn)?.children,
                                              );
                                            },
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "strike"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.371`,
                                            { m: ["s"] },
                                            undefined,
                                            (pl: Place) => {
                                              each14(
                                                x14,
                                                pl,
                                                `${k}.${k14}.372`,
                                                (it(x14, "node") as unknown as Dyn)?.children,
                                              );
                                            },
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "code"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.374`,
                                            { m: ["code"] },
                                            undefined,
                                            (pl: Place) => {
                                              text(
                                                x14,
                                                pl,
                                                `${k}.${k14}.375`,
                                                (it(x14, "node") as unknown as Dyn)?.text,
                                              );
                                            },
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "break"
                                        ) {
                                          el(x14, pl, `${k}.${k14}.377`, { m: ["br"] });
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "imageText"
                                        ) {
                                          text(
                                            x14,
                                            pl,
                                            `${k}.${k14}.379`,
                                            x14.c.getImageText?.(
                                              (it(x14, "node") as unknown as Dyn)?.alt,
                                            ),
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "image"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.381`,
                                            { m: ["img", "image"] },
                                            (node: Element) => {
                                              w(
                                                x14,
                                                node,
                                                x14.c.getImageProps?.(it(x14, "node")),
                                                [],
                                                {
                                                  a: {
                                                    alt: (it(x14, "node") as unknown as Dyn)?.alt,
                                                  },
                                                },
                                              );
                                            },
                                          );
                                        } else {
                                          hide(x14, [["img", "image"]]);
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "citation"
                                        ) {
                                          text(
                                            x14,
                                            pl,
                                            `${k}.${k14}.384`,
                                            x14.c.getCitationText?.(it(x14, "node")),
                                          );
                                        } else {
                                        }
                                        if (
                                          ((it(x14, "node") as unknown as Dyn)?.type as unknown) ===
                                          "link"
                                        ) {
                                          el(
                                            x14,
                                            pl,
                                            `${k}.${k14}.386`,
                                            { m: ["a", "link"], q: [["span", "newTab"]] },
                                            (node: Element) => {
                                              w(
                                                x14,
                                                node,
                                                x14.c.getLinkProps?.(it(x14, "node")),
                                                [],
                                              );
                                            },
                                            (pl: Place) => {
                                              each14(
                                                x14,
                                                pl,
                                                `${k}.${k14}.387`,
                                                (it(x14, "node") as unknown as Dyn)?.children,
                                              );
                                              if ((it(x14, "node") as unknown as Dyn)?.newTab) {
                                                el(
                                                  x14,
                                                  pl,
                                                  `${k}.${k14}.389`,
                                                  { m: ["span", "newTab"] },
                                                  (node: Element) => {
                                                    w(x14, node, x14.c.getNewTabProps?.(), []);
                                                  },
                                                  (pl: Place) => {
                                                    text(
                                                      x14,
                                                      pl,
                                                      `${k}.${k14}.390`,
                                                      concat(" ", x14.c.getNewTabText?.()),
                                                    );
                                                  },
                                                );
                                              } else {
                                                hide(x14, [["span", "newTab"]]);
                                              }
                                            },
                                          );
                                          if (
                                            !(
                                              ((it(x14, "node") as unknown as Dyn)
                                                ?.host as unknown) === null
                                            )
                                          ) {
                                            lit(x14, pl, `${k}.${k14}.392`, " ");
                                            el(
                                              x14,
                                              pl,
                                              `${k}.${k14}.393`,
                                              { m: ["span", "host"] },
                                              (node: Element) => {
                                                w(x14, node, x14.c.getHostProps?.(), []);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x14,
                                                  pl,
                                                  `${k}.${k14}.394`,
                                                  concat(
                                                    "(",
                                                    (it(x14, "node") as unknown as Dyn)?.host,
                                                    ")",
                                                  ),
                                                );
                                              },
                                            );
                                          } else {
                                            hide(x14, [["span", "host"]]);
                                          }
                                        } else {
                                          hide(x14, [
                                            ["a", "link"],
                                            ["span", "newTab"],
                                            ["span", "host"],
                                          ]);
                                        }
                                      }
                                    };
                                    each14(
                                      x13,
                                      pl,
                                      `${k}.${k13}.361`,
                                      (it(x13, "cell") as unknown as Dyn)?.inlines,
                                    );
                                  },
                                );
                              }
                            };
                            each13(
                              x1,
                              pl,
                              `${k}.${k1}.359`,
                              (it(x1, "block") as unknown as Dyn)?.head,
                            );
                          },
                        );
                      },
                    );
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.395`,
                      {
                        m: ["tbody"],
                        q: [
                          ["img", "image"],
                          ["a", "link"],
                          ["span", "newTab"],
                          ["span", "host"],
                        ],
                        sl: ["citation"],
                      },
                      undefined,
                      (pl: Place) => {
                        const each15 = (x: X, pl: Place, k: string, of: unknown): void => {
                          for (const v of list(of)) {
                            const x15 = x.at(
                              new Map<string, unknown>([...(x.i ?? []), ["row", v]]),
                            );
                            const k15 = JSON.stringify((it(x15, "row") as unknown as Dyn)?.key);
                            el(
                              x15,
                              pl,
                              `${k}.${k15}.397`,
                              {
                                m: ["tr"],
                                q: [
                                  ["img", "image"],
                                  ["a", "link"],
                                  ["span", "newTab"],
                                  ["span", "host"],
                                ],
                                sl: ["citation"],
                              },
                              undefined,
                              (pl: Place) => {
                                const each16 = (x: X, pl: Place, k: string, of: unknown): void => {
                                  for (const [i16, v] of list(of).entries()) {
                                    const x16 = x.at(
                                      new Map<string, unknown>([
                                        ...(x.i ?? []),
                                        ["cell", v],
                                        ["column", i16],
                                      ]),
                                    );
                                    const k16 = JSON.stringify(
                                      (it(x16, "cell") as unknown as Dyn)?.key,
                                    );
                                    el(
                                      x16,
                                      pl,
                                      `${k}.${k16}.399`,
                                      {
                                        m: ["td"],
                                        q: [
                                          ["img", "image"],
                                          ["a", "link"],
                                          ["span", "newTab"],
                                          ["span", "host"],
                                        ],
                                        sl: ["citation"],
                                      },
                                      (node: Element) => {
                                        w(x16, node, undefined, [], {
                                          s: {
                                            "text-align": tableCellAlign(
                                              it(x16, "block") as never,
                                              it(x16, "column") as never,
                                            ),
                                          },
                                        });
                                      },
                                      (pl: Place) => {
                                        const each17 = (
                                          x: X,
                                          pl: Place,
                                          k: string,
                                          of: unknown,
                                        ): void => {
                                          for (const v of list(of)) {
                                            const x17 = x.at(
                                              new Map<string, unknown>([
                                                ...(x.i ?? []),
                                                ["node", v],
                                              ]),
                                            );
                                            const k17 = JSON.stringify(
                                              (it(x17, "node") as unknown as Dyn)?.key,
                                            );
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "text"
                                            ) {
                                              text(
                                                x17,
                                                pl,
                                                `${k}.${k17}.402`,
                                                (it(x17, "node") as unknown as Dyn)?.text,
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "strong"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.404`,
                                                { m: ["strong"] },
                                                undefined,
                                                (pl: Place) => {
                                                  each17(
                                                    x17,
                                                    pl,
                                                    `${k}.${k17}.405`,
                                                    (it(x17, "node") as unknown as Dyn)?.children,
                                                  );
                                                },
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "emphasis"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.407`,
                                                { m: ["em"] },
                                                undefined,
                                                (pl: Place) => {
                                                  each17(
                                                    x17,
                                                    pl,
                                                    `${k}.${k17}.408`,
                                                    (it(x17, "node") as unknown as Dyn)?.children,
                                                  );
                                                },
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "strike"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.410`,
                                                { m: ["s"] },
                                                undefined,
                                                (pl: Place) => {
                                                  each17(
                                                    x17,
                                                    pl,
                                                    `${k}.${k17}.411`,
                                                    (it(x17, "node") as unknown as Dyn)?.children,
                                                  );
                                                },
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "code"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.413`,
                                                { m: ["code"] },
                                                undefined,
                                                (pl: Place) => {
                                                  text(
                                                    x17,
                                                    pl,
                                                    `${k}.${k17}.414`,
                                                    (it(x17, "node") as unknown as Dyn)?.text,
                                                  );
                                                },
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "break"
                                            ) {
                                              el(x17, pl, `${k}.${k17}.416`, { m: ["br"] });
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "imageText"
                                            ) {
                                              text(
                                                x17,
                                                pl,
                                                `${k}.${k17}.418`,
                                                x17.c.getImageText?.(
                                                  (it(x17, "node") as unknown as Dyn)?.alt,
                                                ),
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "image"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.420`,
                                                { m: ["img", "image"] },
                                                (node: Element) => {
                                                  w(
                                                    x17,
                                                    node,
                                                    x17.c.getImageProps?.(it(x17, "node")),
                                                    [],
                                                    {
                                                      a: {
                                                        alt: (it(x17, "node") as unknown as Dyn)
                                                          ?.alt,
                                                      },
                                                    },
                                                  );
                                                },
                                              );
                                            } else {
                                              hide(x17, [["img", "image"]]);
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "citation"
                                            ) {
                                              text(
                                                x17,
                                                pl,
                                                `${k}.${k17}.423`,
                                                x17.c.getCitationText?.(it(x17, "node")),
                                              );
                                            } else {
                                            }
                                            if (
                                              ((it(x17, "node") as unknown as Dyn)
                                                ?.type as unknown) === "link"
                                            ) {
                                              el(
                                                x17,
                                                pl,
                                                `${k}.${k17}.425`,
                                                { m: ["a", "link"], q: [["span", "newTab"]] },
                                                (node: Element) => {
                                                  w(
                                                    x17,
                                                    node,
                                                    x17.c.getLinkProps?.(it(x17, "node")),
                                                    [],
                                                  );
                                                },
                                                (pl: Place) => {
                                                  each17(
                                                    x17,
                                                    pl,
                                                    `${k}.${k17}.426`,
                                                    (it(x17, "node") as unknown as Dyn)?.children,
                                                  );
                                                  if ((it(x17, "node") as unknown as Dyn)?.newTab) {
                                                    el(
                                                      x17,
                                                      pl,
                                                      `${k}.${k17}.428`,
                                                      { m: ["span", "newTab"] },
                                                      (node: Element) => {
                                                        w(x17, node, x17.c.getNewTabProps?.(), []);
                                                      },
                                                      (pl: Place) => {
                                                        text(
                                                          x17,
                                                          pl,
                                                          `${k}.${k17}.429`,
                                                          concat(" ", x17.c.getNewTabText?.()),
                                                        );
                                                      },
                                                    );
                                                  } else {
                                                    hide(x17, [["span", "newTab"]]);
                                                  }
                                                },
                                              );
                                              if (
                                                !(
                                                  ((it(x17, "node") as unknown as Dyn)
                                                    ?.host as unknown) === null
                                                )
                                              ) {
                                                lit(x17, pl, `${k}.${k17}.431`, " ");
                                                el(
                                                  x17,
                                                  pl,
                                                  `${k}.${k17}.432`,
                                                  { m: ["span", "host"] },
                                                  (node: Element) => {
                                                    w(x17, node, x17.c.getHostProps?.(), []);
                                                  },
                                                  (pl: Place) => {
                                                    text(
                                                      x17,
                                                      pl,
                                                      `${k}.${k17}.433`,
                                                      concat(
                                                        "(",
                                                        (it(x17, "node") as unknown as Dyn)?.host,
                                                        ")",
                                                      ),
                                                    );
                                                  },
                                                );
                                              } else {
                                                hide(x17, [["span", "host"]]);
                                              }
                                            } else {
                                              hide(x17, [
                                                ["a", "link"],
                                                ["span", "newTab"],
                                                ["span", "host"],
                                              ]);
                                            }
                                          }
                                        };
                                        each17(
                                          x16,
                                          pl,
                                          `${k}.${k16}.400`,
                                          (it(x16, "cell") as unknown as Dyn)?.inlines,
                                        );
                                      },
                                    );
                                  }
                                };
                                each16(
                                  x15,
                                  pl,
                                  `${k}.${k15}.398`,
                                  (it(x15, "row") as unknown as Dyn)?.cells,
                                );
                              },
                            );
                          }
                        };
                        each15(x1, pl, `${k}.${k1}.396`, (it(x1, "block") as unknown as Dyn)?.rows);
                      },
                    );
                  },
                );
              } else {
                hide(x1, [
                  ["table", "block"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                  ["img", "image"],
                  ["a", "link"],
                  ["span", "newTab"],
                  ["span", "host"],
                ]);
              }
              if (((it(x1, "block") as unknown as Dyn)?.kind as unknown) === "thematicBreak") {
                el(x1, pl, `${k}.${k1}.435`, { m: ["hr", "block"] }, (node: Element) => {
                  w(x1, node, x1.c.getBlockProps?.(it(x1, "block")), []);
                });
              } else {
                hide(x1, [["hr", "block"]]);
              }
            }
          };
          each1(x, pl, "2", x.c.getBlocks?.());
          if (x.c.getState?.().streaming && !(x.c.getCaretBlock?.() !== undefined)) {
            el(x, pl, "437", { m: ["span", "caret"] }, (node: Element) => {
              w(x, node, x.c.getCaretProps?.(), []);
            });
          } else {
            hide(x, [["span", "caret"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      streaming: [1, false],
      markdown: [1, true],
      citations: [24],
      sourceNumbers: [16],
      headingOffset: [4, 2],
      linkTarget: [2, "_blank"],
      allowedProtocols: [8],
      linkHost: [2, "mismatch"],
      allowImage: [16],
      announceInterval: [4, 1500],
      announcePause: [4, 1000],
      text: [2],
      announce: [2],
    },
    b: [
      [
        syncs,
        [
          ["setText", (x: X) => x.p("text") ?? ""],
          ["syncStreaming", (x: X) => x.p("streaming") ?? false],
        ],
      ],
      [dispose, "dispose"],
      [
        effects,
        [
          {
            w: (x: X) => ctx(x, "wui-message") !== undefined,
            run: (x: X) =>
              method(ctx(x, "wui-message"), "whenArrived", (...a: unknown[]) =>
                x.c.arrived?.(...a),
              ),
          },
        ],
      ],
      [checks, { c: { image: "StreamingText" } }],
    ],
    sl: {
      citation: [
        ["p", "block"],
        ["div", "root", 1],
      ],
      code: [["div", "root", 1]],
    },
    pe: [
      ["p", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h1", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h2", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h3", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h4", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h5", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["h6", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["span", "caret"],
      ["blockquote", "block"],
      ["ol", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["ul", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["table", "block"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["img", "image"],
      ["a", "link"],
      ["span", "newTab"],
      ["span", "host"],
      ["hr", "block"],
      ["span", "caret"],
    ],
  },
  k: ["block", "caret", "host", "image", "link", "newTab", "root"],
  ctl: (x: X) =>
    createStreamingTextController({
      id: x.s.id(),
      initialText: x.p("text") ?? "",
      streaming: () => x.p("streaming"),
      markdown: () => x.p("markdown"),
      citations: () => x.p("citations"),
      sourceNumbers: () => x.p("sourceNumbers"),
      headingOffset: x.p("headingOffset"),
      linkTarget: x.p("linkTarget"),
      allowedProtocols: x.p("allowedProtocols"),
      linkHost: x.p("linkHost"),
      get allowImage() {
        return x.p("allowImage");
      },
      announce: () => x.p("announce") ?? announce(x),
      announceInterval: x.p("announceInterval"),
      announcePause: x.p("announcePause"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  cb: binding,
};

/**
 * `<wui-streaming-text>`: StreamingText, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiStreamingTextElement extends WuiElement<WuiStreamingTextEventMap> {
  static override readonly family: Family = family;

  /** Whether more text is coming. */
  declare streaming: boolean;

  /** `false` renders literal text in paragraphs (a user's message). */
  declare markdown: boolean;

  /** Where the text cites its sources (`TextPart.citations`). */
  declare citations: readonly CitationRef[] | undefined;

  /**
   * The number of each source (`numberSources(message)`). Without it, sources are numbered in the
   * order this text first cites them.
   */
  declare sourceNumbers: ReadonlyMap<string, number> | undefined;

  /** Added to a Markdown heading's level: `#` renders `h3`, capped at `h6`. */
  declare headingOffset: number;

  declare linkTarget: "_blank" | "_self";

  /** Protocols a link may use. */
  declare allowedProtocols: readonly string[] | undefined;

  /** When a link's host is shown after it. */
  declare linkHost: "mismatch" | "always" | "never";

  /** Which image URLs render as images; every other image is text. */
  declare allowImage: ((url: URL) => boolean) | undefined;

  /** The least time between two batches of sentences, in milliseconds. */
  declare announceInterval: number;

  /** A pause in the stream this long flushes the complete sentences, in milliseconds. */
  declare announcePause: number;

  /**
   * The text so far: a text that extends the last one is appended (only the open end is parsed
   * again); any other starts over.
   */
  declare text: string | undefined;

  /** How the text is spoken; the provider's when absent. `"off"`: never. */
  declare announce: "status" | "sentences" | "complete" | "off" | undefined;
}

/** Registers `<wui-streaming-text>`; safe to call more than once. */
export function defineStreamingText(): void {
  define("wui-streaming-text", WuiStreamingTextElement);
  defineCodeBlock();
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-streaming-text": WuiStreamingTextElement;
  }
}
