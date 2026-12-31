// Generated from packages/core/src/blueprint/components/command-palette.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated e1860f8ce98902ed
import {
  type CommandPaletteFilter,
  type CommandPaletteItem,
  type CommandPaletteRecent,
  commandPaletteStrings,
  focusPart,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings,
  sayInRegion,
  semanticPart,
  spinnerStrings,
} from "@weiui/core";
import { createCommandPaletteController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Part,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { empty } from "./runtime/expr.js";
import { focus } from "./runtime/focus.js";
import { closeIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { documentKeys } from "./runtime/keys.js";
import { unanchoredLayer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { locale, platform } from "./runtime/provided.js";
import { advance, el, hide, list, lit, make, slot, text, unslot, use } from "./runtime/render.js";

/** The events `<wui-command-palette>` and its parts dispatch. */
export interface WuiCommandPaletteEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /** The query a user asked for. Cancelable: preventing it keeps the query as it was. */
  "query-change": CustomEvent<string>;
  /**
   * CommandPalette asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** CommandPalette's plan, compiled: its parts, its models and its controller. */
const spinnerPart: Part = {
  n: "Spinner",
  r: (x: X, pl: Place) => {
    el(
      x,
      pl,
      "42",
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
          "43",
          { m: ["span"] },
          (node: Element) => {
            w(x, node, undefined, ["wui-sr-only"]);
          },
          (pl: Place) => {
            text(x, pl, "44", x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label);
          },
        );
      },
    );
  },
  p: { size: [2, "md"], label: [2], color: [2, "default"] },
};
const family: Family = {
  t: "command-palette",
  root: {
    n: "CommandPalette",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["dialog", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getContentProps?.(), ["wui-command"], { fa: 1 });
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div"],
              q: [
                ["input", "input"],
                ["button", "close"],
              ],
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-command__input-wrapper"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-command__icon"], { a: { "aria-hidden": "true" } });
                },
                (pl: Place) => {
                  lit(x, pl, "4", "⌕");
                },
              );
              el(x, pl, "5", { m: ["input", "input"] }, (node: Element) => {
                w(x, node, x.c.getInputProps?.(), ["wui-command__input"], {
                  a: { placeholder: x.p("placeholder") ?? commandPaletteStrings.placeholder },
                  on: {
                    input: (v: Event) =>
                      x.c.setQuery?.((v?.target as HTMLInputElement | null | undefined)?.value),
                  },
                });
              });
              if (x.p("closable")) {
                el(
                  x,
                  pl,
                  "7",
                  { m: ["button", "close"] },
                  (node: Element) => {
                    w(x, node, x.c.getCloseProps?.(), ["wui-command__close"]);
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "8", () => closeIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
              } else {
                hide(x, [["button", "close"]]);
              }
            },
          );
          el(
            x,
            pl,
            "9",
            {
              m: ["div", "list"],
              q: [
                ["div", "group"],
                ["div", "groupLabel"],
                ["div", "item"],
                ["span", "reason"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getListProps?.(), ["wui-command__list"]);
            },
            (pl: Place) => {
              if (!x.p("loading") && !empty(x.c.getGroups?.())) {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["group", v]]));
                    const k1 = JSON.stringify((it(x1, "group") as unknown as Dyn)?.key);
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.12`,
                      {
                        m: ["div", "group"],
                        q: [
                          ["div", "groupLabel"],
                          ["div", "item"],
                          ["span", "reason"],
                        ],
                      },
                      (node: Element) => {
                        w(x1, node, x1.c.getGroupProps?.(it(x1, "group")), []);
                      },
                      (pl: Place) => {
                        if ((it(x1, "group") as unknown as Dyn)?.label) {
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.14`,
                            { m: ["div", "groupLabel"] },
                            (node: Element) => {
                              w(x1, node, x1.c.getGroupLabelProps?.(it(x1, "group")), [
                                "wui-command__group-label",
                              ]);
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.15`,
                                (it(x1, "group") as unknown as Dyn)?.label,
                              );
                            },
                          );
                        } else {
                          hide(x1, [["div", "groupLabel"]]);
                        }
                        const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                          for (const v of list(of)) {
                            const x2 = x.at(
                              new Map<string, unknown>([...(x.i ?? []), ["entry", v]]),
                            );
                            const k2 = JSON.stringify(
                              ((it(x2, "entry") as unknown as Dyn)?.item as unknown as Dyn)?.id,
                            );
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.17`,
                              { m: ["div", "item"], q: [["span", "reason"]] },
                              (node: Element) => {
                                w(
                                  x2,
                                  node,
                                  x2.c.getItemProps?.((it(x2, "entry") as unknown as Dyn)?.index),
                                  ["wui-command__item"],
                                );
                              },
                              (pl: Place) => {
                                if (
                                  ((it(x2, "entry") as unknown as Dyn)?.item as unknown as Dyn)
                                    ?.icon
                                ) {
                                  el(
                                    x2,
                                    pl,
                                    `${k}.${k2}.19`,
                                    { m: ["span"] },
                                    (node: Element) => {
                                      w(x2, node, undefined, ["wui-command__item-icon"], {
                                        a: { "aria-hidden": "true" },
                                      });
                                    },
                                    (pl: Place) => {
                                      text(
                                        x2,
                                        pl,
                                        `${k}.${k2}.20`,
                                        (
                                          (it(x2, "entry") as unknown as Dyn)
                                            ?.item as unknown as Dyn
                                        )?.icon,
                                      );
                                    },
                                  );
                                } else {
                                }
                                el(
                                  x2,
                                  pl,
                                  `${k}.${k2}.21`,
                                  { m: ["span"] },
                                  (node: Element) => {
                                    w(x2, node, undefined, ["wui-command__item-label"]);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x2,
                                      pl,
                                      `${k}.${k2}.22`,
                                      ((it(x2, "entry") as unknown as Dyn)?.item as unknown as Dyn)
                                        ?.label,
                                    );
                                  },
                                );
                                if (
                                  !(
                                    (x2.c.getDisabledReason?.(
                                      (it(x2, "entry") as unknown as Dyn)?.index,
                                    ) as unknown) === ""
                                  )
                                ) {
                                  el(
                                    x2,
                                    pl,
                                    `${k}.${k2}.24`,
                                    { m: ["span", "reason"] },
                                    (node: Element) => {
                                      w(
                                        x2,
                                        node,
                                        x2.c.getReasonProps?.(
                                          (it(x2, "entry") as unknown as Dyn)?.index,
                                        ),
                                        ["wui-command__item-reason"],
                                      );
                                    },
                                    (pl: Place) => {
                                      text(
                                        x2,
                                        pl,
                                        `${k}.${k2}.25`,
                                        x2.c.getDisabledReason?.(
                                          (it(x2, "entry") as unknown as Dyn)?.index,
                                        ),
                                      );
                                    },
                                  );
                                } else {
                                  hide(x2, [["span", "reason"]]);
                                }
                                if (
                                  !(
                                    (x2.c.getShortcut?.(
                                      (it(x2, "entry") as unknown as Dyn)?.index,
                                    ) as unknown) === ""
                                  )
                                ) {
                                  if (
                                    x2.c.getShortcut?.(
                                      (it(x2, "entry") as unknown as Dyn)?.index,
                                    ) !== undefined
                                  ) {
                                    el(
                                      x2,
                                      pl,
                                      `${k}.${k2}.28`,
                                      { m: ["span"] },
                                      (node: Element) => {
                                        w(x2, node, undefined, ["wui-command__item-shortcut"]);
                                      },
                                      (pl: Place) => {
                                        if (
                                          isShortcutDefinition(
                                            x2.c.getShortcut?.(
                                              (it(x2, "entry") as unknown as Dyn)?.index,
                                            ) as never,
                                          )
                                        ) {
                                          el(
                                            x2,
                                            pl,
                                            `${k}.${k2}.30`,
                                            { m: ["span"] },
                                            (node: Element) => {
                                              w(x2, node, undefined, [], {
                                                a: { "aria-hidden": "true" },
                                              });
                                            },
                                            (pl: Place) => {
                                              text(
                                                x2,
                                                pl,
                                                `${k}.${k2}.31`,
                                                (
                                                  formatShortcut(
                                                    x2.c.getShortcut?.(
                                                      (it(x2, "entry") as unknown as Dyn)?.index,
                                                    ) as never,
                                                    platform() as never,
                                                    kbdStrings as never,
                                                    formatFor(locale(x2.s.h)) as never,
                                                  ) as unknown as Dyn
                                                )?.text,
                                              );
                                            },
                                          );
                                          el(
                                            x2,
                                            pl,
                                            `${k}.${k2}.32`,
                                            { m: ["span"] },
                                            (node: Element) => {
                                              w(x2, node, undefined, ["wui-sr-only"]);
                                            },
                                            (pl: Place) => {
                                              text(
                                                x2,
                                                pl,
                                                `${k}.${k2}.33`,
                                                (
                                                  formatShortcut(
                                                    x2.c.getShortcut?.(
                                                      (it(x2, "entry") as unknown as Dyn)?.index,
                                                    ) as never,
                                                    platform() as never,
                                                    kbdStrings as never,
                                                    formatFor(locale(x2.s.h)) as never,
                                                  ) as unknown as Dyn
                                                )?.label,
                                              );
                                            },
                                          );
                                        } else {
                                          text(
                                            x2,
                                            pl,
                                            `${k}.${k2}.34`,
                                            x2.c.getShortcut?.(
                                              (it(x2, "entry") as unknown as Dyn)?.index,
                                            ),
                                          );
                                        }
                                      },
                                    );
                                  } else {
                                  }
                                } else {
                                }
                              },
                            );
                          }
                        };
                        each2(
                          x1,
                          pl,
                          `${k}.${k1}.16`,
                          (it(x1, "group") as unknown as Dyn)?.entries,
                        );
                      },
                    );
                  }
                };
                each1(x, pl, "11", x.c.getGroups?.());
              } else {
                hide(x, [
                  ["div", "group"],
                  ["div", "groupLabel"],
                  ["div", "item"],
                  ["span", "reason"],
                ]);
              }
            },
          );
          if (x.p("showStatus") && !((x.c.getStatusText?.() as unknown) === "")) {
            el(
              x,
              pl,
              "36",
              { m: ["div", "status"] },
              (node: Element) => {
                w(x, node, x.c.getStatusProps?.(), ["wui-command__status"]);
              },
              (pl: Place) => {
                text(x, pl, "37", x.c.getStatusText?.());
              },
            );
          } else {
            hide(x, [["div", "status"]]);
          }
          if (x.p("loading")) {
            el(
              x,
              pl,
              "39",
              { m: ["div"], q: [["span", "loading"]] },
              (node: Element) => {
                w(x, node, undefined, ["wui-command-palette__loading"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "40",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                  },
                  (pl: Place) => {
                    use(x, pl, spinnerPart, { size: "sm", label: "" });
                  },
                );
                el(
                  x,
                  pl,
                  "45",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-command-palette__loading-label"], {
                      a: { "aria-hidden": "true" },
                    });
                  },
                  (pl: Place) => {
                    text(x, pl, "46", x.p("loadingLabel") ?? commandPaletteStrings.loading);
                  },
                );
                el(x, pl, "47", { m: ["span", "loading"], r: "status" }, (node: Element) => {
                  w(x, node, x.c.getLoadingProps?.(), ["wui-sr-only"]);
                });
              },
            );
          } else {
            hide(x, [["span", "loading"]]);
          }
          if (!x.p("loading") && empty(x.c.getGroups?.())) {
            slot(x, pl, "emptyState", (pl: Place) => {
              el(
                x,
                pl,
                "50",
                { m: ["div", "empty"] },
                (node: Element) => {
                  w(x, node, x.c.getEmptyProps?.(), ["wui-command__empty"]);
                },
                (pl: Place) => {
                  text(x, pl, "51", x.p("emptyText") ?? commandPaletteStrings.empty);
                },
              );
            });
          } else {
            hide(x, [["div", "empty"]]);
            unslot(x, ["emptyState"]);
          }
        },
      );
    },
    p: {
      id: [2],
      items: [88],
      defaultQuery: [2, undefined, undefined, "query"],
      embedded: [1, false],
      hotkey: [2, "mod+k"],
      numbered: [1, false],
      loop: [1, false],
      onSelect: [16],
      filter: [16],
      recent: [16],
      loading: [1, false],
      label: [2],
      modal: [1, true],
      placeholder: [2],
      emptyText: [2],
      autoFocus: [1, false],
      closable: [1, false],
      showStatus: [1, false],
      loadingLabel: [2],
      to: [2, "body"],
      inline: [1, false],
    },
    o: ["dialog", "root", 1],
    rf: [
      ["element", 0],
      ["status", ["span", "loading"]],
    ],
    b: [
      [
        unanchoredLayer,
        {
          o: (x: X) => x.c.isOpen?.() && !x.c.isEmbedded?.(),
          mo: (x: X) => x.c.isModal?.(),
          ls: (x: X) => x.c.isModal?.(),
          di:
            (x: X) =>
            (...a: unknown[]) =>
              x.c.close?.(...a),
          bd: "overlay",
          bp: (x: X) => x.c.getOverlayProps?.(),
          bc: "wui-command-overlay",
          f: {},
        },
      ],
      [focus, { o: (x: X) => x.c.isOpen?.() && !x.c.isEmbedded?.(), t: (x: X) => x.c.isModal?.() }],
      [
        outsidePress,
        { o: (x: X) => x.c.isOpen?.() && !x.c.isEmbedded?.(), i: () => [], k: "interact-outside" },
      ],
      [documentKeys, { w: () => true, c: "shortcutKeydown" }],
      [
        effects,
        [
          { w: (x: X) => x.c.isOpen?.(), run: (x: X) => x.c.opened?.() },
          {
            w: (x: X) => x.p("embedded") && x.p("autoFocus"),
            run: (x: X) => focusPart(x.n.o as never, "command-palette" as never, "input" as never),
          },
          {
            w: (x: X) => x.c.isOpen?.() && x.p("loading"),
            run: (x: X) =>
              sayInRegion(
                x.ref("status") as never,
                (x.p("loadingLabel") ?? commandPaletteStrings.loading) as never,
              ),
          },
        ],
      ],
      [
        checks,
        { c: { overlay: ["CommandPalette"], name: "CommandPalette", visible: "CommandPalette" } },
      ],
    ],
    when: (x: X) => x.c.isOpen?.(),
    sl: { emptyState: [["dialog", "root", 1]] },
    pe: [
      ["input", "input"],
      ["button", "close"],
      ["div", "list"],
      ["div", "group"],
      ["div", "groupLabel"],
      ["div", "item"],
      ["span", "reason"],
      ["div", "status"],
      ["span", "loading"],
      ["div", "empty"],
    ],
  },
  k: [
    "close",
    "empty",
    "group",
    "groupLabel",
    "input",
    "item",
    "list",
    "loading",
    "reason",
    "root",
    "status",
  ],
  models: {
    open: [1, "open-change", (x: X) => x.c.isOpen?.()],
    query: [
      2,
      "query-change",
      (x: X) => x.c.getQuery?.(),
      "defaultQuery",
      (x: X) => x.c.isOpen?.(),
    ],
  },
  ctl: (x: X) =>
    createCommandPaletteController({
      id: x.s.id(),
      items: () => x.p("items"),
      open: () => ov(x.s, "open"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      query: () => ov(x.s, "query"),
      defaultQuery: x.p("defaultQuery"),
      onQueryChange: (v: unknown) => ch(x.s, undefined, "query", v),
      embedded: () => x.p("embedded"),
      hotkey: () => x.p("hotkey"),
      numbered: () => x.p("numbered"),
      loop: () => x.p("loop"),
      get onSelect() {
        return x.p("onSelect");
      },
      filter: () => x.p("filter"),
      recent: () => x.p("recent"),
      loading: () => x.p("loading"),
      label: () => x.p("label"),
      modal: () => x.p("modal"),
      outsideInteraction: "reported",
      platform: () => platform(),
      locale: () => locale(x.s.h),
      strings: () => commandPaletteStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-command-palette>`: CommandPalette, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiCommandPaletteElement extends WuiElement<WuiCommandPaletteEventMap> {
  static override readonly family: Family = family;

  declare items: readonly CommandPaletteItem<string>[];

  declare embedded: boolean;

  /**
   * The key that opens and closes it anywhere on the page, as a command's `shortcut` is written;
   * `"none"` for none.
   */
  declare hotkey: string;

  /** Alt+1 to Alt+9 run the first nine commands as they are listed, and each shows its key. */
  declare numbered: boolean;

  /** The arrow keys go from the last command on to the first, and back. */
  declare loop: boolean;

  /** A command was chosen: by a press, Enter, or its shortcut. */
  declare onSelect: ((item: CommandPaletteItem<string>) => void) | undefined;

  /**
   * The search, read each time it is needed (Core imports no library: a fuzzy ranking comes in
   * here). While there is none, `commandContains` narrows the list without reordering it.
   */
  declare filter: CommandPaletteFilter<CommandPaletteItem<string>> | undefined;

  /** Where recent commands are kept. While there is none, no command is remembered. */
  declare recent: CommandPaletteRecent | undefined;

  /** While true, the list shows its loading status (`getLoadingProps`) and no command. */
  declare loading: boolean;

  /** The dialog's accessible name. */
  declare label: string | undefined;

  /**
   * Whether the palette is modal, as a dialog is: the content says so in `aria-modal`, and the
   * runtime keeps the page behind from scrolling and focus inside. Not modal, the page behind
   * stays usable; Escape and a press outside still close it.
   */
  declare modal: boolean;

  /** What the empty search field reads. Default: the strings table's. */
  declare placeholder: string | undefined;

  /** What the list reads when no command matches. Default: the strings table's. */
  declare emptyText: string | undefined;

  /**
   * Focus goes to the search field as an `embedded` palette appears. One in a dialog of its own
   * always does so.
   */
  declare autoFocus: boolean;

  /** A button beside the search field closes it, for a thumb. */
  declare closable: boolean;

  /** A line under the list says what Enter would run, and the keys. */
  declare showStatus: boolean;

  /** What it says while `loading`. Default: the strings table's. */
  declare loadingLabel: string | undefined;

  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for
   * it. In the top layer it is rendered where it is written.
   */
  declare to: string;

  /** Render the open content where it is written instead of moving it to `to`. */
  declare inline: boolean;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it
   * starts.
   */
  declare open: boolean;

  /**
   * The query now: setting it changes it without an event. Its attribute `query` is where it
   * starts (what is searched for as it opens).
   */
  declare query: string;
}

/** Registers `<wui-command-palette>`; safe to call more than once. */
export function defineCommandPalette(): void {
  define("wui-command-palette", WuiCommandPaletteElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-command-palette": WuiCommandPaletteElement;
  }
}
