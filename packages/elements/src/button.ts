// Generated from packages/core/src/blueprint/components/button.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c81a0ebd95efb595
import {
  announceOnPage,
  atSize,
  atSizes,
  type ButtonAt,
  preparePageAnnouncer,
  semanticPart,
  spinnerStrings,
} from "@weiui/core";
import { cctx } from "./runtime/cctx.js";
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
import { refuse } from "./runtime/hooks.js";
import { el, slot, slotted, text, unslot, use } from "./runtime/render.js";

/** The events `<wui-button>` and its parts dispatch. */
export interface WuiButtonEventMap extends HTMLElementEventMap {}

/** Button's plan, compiled: its parts, its models and its controller. */
const spinnerPart: Part = {
  n: "Spinner",
  r: (x: X, pl: Place) => {
    el(
      x,
      pl,
      "5",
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
          "6",
          { m: ["span"] },
          (node: Element) => {
            w(x, node, undefined, ["wui-sr-only"]);
          },
          (pl: Place) => {
            text(x, pl, "7", x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label);
          },
        );
      },
    );
  },
  p: { size: [2, "md"], label: [2], color: [2, "default"] },
};
const family: Family = {
  t: "button",
  root: {
    n: "Button",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["button", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            {
              attributes: semanticPart("button", "root", {
                variant: x.p("variant"),
                size:
                  x.p("size") ??
                  (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                  "md",
                disabled: x.p("disabled") || x.p("loading"),
              } as never),
            },
            [
              "wui-button",
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "xs"
                ? "wui-button--xs"
                : undefined,
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "sm"
                ? "wui-button--sm"
                : undefined,
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "lg"
                ? "wui-button--lg"
                : undefined,
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "xl"
                ? "wui-button--xl"
                : undefined,
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "2xl"
                ? "wui-button--2xl"
                : undefined,
              ((x.p("size") ??
                (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                "md") as unknown) === "icon"
                ? "wui-button--icon"
                : undefined,
              x.p("iconOnly") ? "wui-button--icon-only" : undefined,
              x.p("dot") ? "wui-button--dotted" : undefined,
              x.p("lines") !== undefined ? "wui-truncate" : undefined,
              (
                {
                  solid: "wui-button--solid",
                  outline: "wui-button--outline",
                  ghost: "wui-button--ghost",
                  soft: "wui-button--soft",
                  link: "wui-button--link",
                  overlay: "wui-button--overlay",
                } as Record<string, string>
              )[String(x.p("variant") ?? "solid")],
              (
                {
                  neutral: "wui-button--neutral",
                  destructive: "wui-button--destructive",
                  success: "wui-button--success",
                  warning: "wui-button--warning",
                } as Record<string, string>
              )[String(x.p("color") ?? "primary")],
              ({ round: "wui-button--round" } as Record<string, string>)[
                String(x.p("shape") ?? "box")
              ],
              ({ true: "wui-button--full-width" } as Record<string, string>)[
                String(x.p("fullWidth") ?? "false")
              ],
            ],
            {
              d: { type: "button" },
              a: {
                "data-at": atSizes(x.p("at") as never),
                disabled: x.p("disabled"),
                "aria-busy": x.p("loading") ? "true" : undefined,
                "aria-disabled":
                  x.p("disabled") || x.p("loading") || x.p("dim") ? "true" : undefined,
                "data-dim": x.p("dim") ? "" : undefined,
                "data-loading": x.p("loading") ? "" : undefined,
              },
              s: {
                "--wui-button-at-block": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-block" as never,
                ),
                "--wui-button-at-inline": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-inline" as never,
                ),
                "--wui-button-at-edge": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-edge" as never,
                ),
                "--wui-button-at-font": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-font" as never,
                ),
                "--wui-button-at-corner": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-corner" as never,
                ),
                "--wui-button-at-square": atSize(
                  x.p("at") as never,
                  (x.p("size") ??
                    (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                    "md") as never,
                  "--wui-button-square" as never,
                ),
              },
              fa: 1,
            },
          );
          refuse(x, node, "1", "click", () => x.p("loading"));
        },
        (pl: Place) => {
          if (x.p("loading")) {
            el(
              x,
              pl,
              "3",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-button-icon"], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                use(x, pl, spinnerPart, {
                  size:
                    ((x.p("size") ??
                      (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                      "md") as unknown) === "lg" ||
                    ((x.p("size") ??
                      (cctx(x, "wui-button-group", ["size"]) as unknown as Dyn)?.size ??
                      "md") as unknown) === "2xl"
                      ? "md"
                      : "sm",
                  label: "",
                });
              },
            );
          } else {
          }
          if (!x.p("loading") && slotted(x, "startIcon")) {
            el(
              x,
              pl,
              "9",
              { m: ["span"], sl: ["startIcon"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-button-icon"], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                slot(x, pl, "startIcon");
              },
            );
          } else {
            unslot(x, ["startIcon"]);
          }
          el(
            x,
            pl,
            "11",
            { m: ["span"], sl: ["default"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-button-label"]);
            },
            (pl: Place) => {
              slot(x, pl, "default");
            },
          );
          if (slotted(x, "endIcon")) {
            el(
              x,
              pl,
              "14",
              { m: ["span"], sl: ["endIcon"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-button-icon"], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                slot(x, pl, "endIcon");
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      lines: [4],
      size: [2],
      at: [16],
      disabled: [1, false],
      dim: [1, false],
      loading: [1],
      iconOnly: [1, false],
      dot: [1, false],
      variant: [2, "solid"],
      color: [2, "primary"],
      shape: [2, "box"],
      fullWidth: [1, false],
    },
    o: ["button", undefined, 1],
    b: [
      [
        effects,
        [
          {
            w: (x: X) => x.p("loading") !== undefined,
            run: (x: X) => preparePageAnnouncer(x.s.h.ownerDocument as never),
          },
          {
            r: (x: X) => x.p("loading"),
            run: (x: X) =>
              announceOnPage(
                x.s.h.ownerDocument as never,
                (spinnerStrings as unknown as Dyn)?.label as never,
              ),
          },
        ],
      ],
      [checks, { c: { name: "Button", visible: "Button" } }],
    ],
    sl: {
      startIcon: [["button", undefined, 1]],
      default: [["button", undefined, 1]],
      endIcon: [["button", undefined, 1]],
    },
  },
  k: [],
};

/**
 * `<wui-button>`: Button, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiButtonElement extends WuiElement<WuiButtonEventMap> {
  static override readonly family: Family = family;

  /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
  declare lines: 1 | undefined;

  /**
   * Its size. Default: its ButtonGroup's, else `md`. `xs` is drawn 32 pixels tall and takes a
   * press over the full target.
   */
  declare size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon" | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `size`.
   */
  declare at: ButtonAt | undefined;

  /** Out of reach: no press, and not in the tab order. */
  declare disabled: boolean;

  /**
   * Not possible for now, yet pressed and focused as ever: it is drawn faintly and says
   * `aria-disabled`, and its press can tell why.
   */
  declare dim: boolean;

  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab
   * order, takes no press, and says through the page's live region that it is loading.
   */
  declare loading: boolean | undefined;

  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  declare iconOnly: boolean;

  /** Whether its icon has a dot: something is new. Say so in its `aria-label` as well. */
  declare dot: boolean;

  /**
   * @remarks Visual treatment of the button: solid, outline, ghost, soft or link, or `overlay`
   * (white on a dark ground, for a button over a picture, whatever its color).
   */
  declare variant: "solid" | "outline" | "ghost" | "soft" | "link" | "overlay";

  /**
   * @remarks Semantic color of the button, such as primary or destructive. `neutral` is the
   * text's own.
   */
  declare color: "primary" | "neutral" | "destructive" | "success" | "warning";

  /**
   * @remarks `box` has the theme's corners. `round` is a pill, or a circle with `iconOnly`: 44,
   * 64 and 68 pixels as `lg`, `xl` and `2xl`.
   */
  declare shape: "box" | "round";

  /** @remarks Expands the button to the width of its container. */
  declare fullWidth: boolean;
}

/** Registers `<wui-button>`; safe to call more than once. */
export function defineButton(): void {
  define("wui-button", WuiButtonElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-button": WuiButtonElement;
  }
}
