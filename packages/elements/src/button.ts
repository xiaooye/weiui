// Generated from packages/core/src/blueprint/components/button.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 7fc65acb61000276
import { announceOnPage, preparePageAnnouncer, semanticPart, spinnerStrings } from "@weiui/core";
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
                "md") as unknown) === "icon"
                ? "wui-button--icon"
                : undefined,
              x.p("iconOnly") ? "wui-button--icon-only" : undefined,
              (
                {
                  solid: "wui-button--solid",
                  outline: "wui-button--outline",
                  ghost: "wui-button--ghost",
                  soft: "wui-button--soft",
                  link: "wui-button--link",
                } as Record<string, string>
              )[String(x.p("variant") ?? "solid")],
              (
                {
                  destructive: "wui-button--destructive",
                  success: "wui-button--success",
                  warning: "wui-button--warning",
                } as Record<string, string>
              )[String(x.p("color") ?? "primary")],
              ({ true: "wui-button--full-width" } as Record<string, string>)[
                String(x.p("fullWidth") ?? "false")
              ],
            ],
            {
              d: { type: "button" },
              a: {
                disabled: x.p("disabled"),
                "aria-busy": x.p("loading") ? "true" : undefined,
                "aria-disabled": x.p("disabled") || x.p("loading") ? "true" : undefined,
                "data-loading": x.p("loading") ? "" : undefined,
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
                      "md") as unknown) === "lg"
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
      size: [2],
      disabled: [1, false],
      loading: [1],
      iconOnly: [1, false],
      variant: [2, "solid"],
      color: [2, "primary"],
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

  /** Its size. Default: its ButtonGroup's, else `md`. */
  declare size: "sm" | "md" | "lg" | "xl" | "icon" | undefined;

  /** Out of reach: no press, and not in the tab order. */
  declare disabled: boolean;

  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab
   * order, takes no press, and says through the page's live region that it is loading.
   */
  declare loading: boolean | undefined;

  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  declare iconOnly: boolean;

  /** @remarks Visual treatment of the button: solid, outline, ghost, soft or link. */
  declare variant: "solid" | "outline" | "ghost" | "soft" | "link";

  /** @remarks Semantic color of the button, such as primary or destructive. */
  declare color: "primary" | "destructive" | "success" | "warning";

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
