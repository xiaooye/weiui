// Generated from packages/core/src/blueprint/components/rating.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3091006efff2318c
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
  ratingStrings,
  readDirection,
} from "@weiui/core";
import { createRatingController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat } from "./runtime/expr.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, text } from "./runtime/render.js";

/** The events `<wui-rating>` and its parts dispatch. */
export interface WuiRatingEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<number>;
}

/** Rating's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "rating",
  root: {
    n: "Rating",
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
            fieldValidityProps(
              (x.c.getRootProps?.() ?? {}) as never,
              ctx(x, "wui-field") as never,
              formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
            ),
            ["wui-rating"],
          );
        },
        (pl: Place) => {
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["star", v]]));
              const k1 = JSON.stringify(it(x1, "star"));
              el(
                x1,
                pl,
                `${k}.${k1}.3`,
                { m: ["button", "item"], sl: ["icon"] },
                (node: Element) => {
                  w(x1, node, x1.c.getItemProps?.(it(x1, "star")), ["wui-rating__star"]);
                },
                (pl: Place) => {
                  text(
                    x1,
                    pl,
                    `${k}.${k1}.5`,
                    (x1.c.getItemState?.(it(x1, "star")) as unknown as Dyn)?.filled ||
                      (x1.c.getItemState?.(it(x1, "star")) as unknown as Dyn)?.half ||
                      (x1.c.getItemState?.(it(x1, "star")) as unknown as Dyn)?.hovered
                      ? "★"
                      : "☆",
                  );
                },
              );
            }
          };
          each1(x, pl, "2", x.c.getItems?.());
          if (x.p("name") !== undefined) {
            el(x, pl, "7", { m: ["input", "hiddenInput"] }, (node: Element) => {
              w(x, node, undefined, [], {
                a: {
                  "data-wui-component": "rating",
                  "data-part": "hiddenInput",
                  type: "hidden",
                  name: x.p("name"),
                  form: x.p("form"),
                  value: concat(x.c.getValue?.()),
                  disabled: x.p("disabled"),
                },
              });
            });
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "8", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "rating",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getRootProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: (x.c.getValue?.() as unknown) === 0 ? "" : concat(x.c.getValue?.()),
              },
            });
            formReset(x, node, "8", () => x.c.syncValue?.(x.p("defaultValue") ?? 0));
          });
        },
      );
    },
    p: {
      id: [2],
      max: [4, 5],
      defaultValue: [4, 0, undefined, "value"],
      disabled: [1, false],
      readOnly: [1, false],
      allowHalf: [1, false],
      allowClear: [1, false],
      label: [2],
      name: [2],
      required: [1, false],
      form: [2],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => x.c.getValue?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
    sl: {
      icon: [
        ["button", "item"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["button", "item"],
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  k: ["hiddenInput", "item", "root"],
  models: { value: [4, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createRatingController({
      id: x.s.id(),
      max: () => x.p("max"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      disabled: () => x.p("disabled"),
      readOnly: () => x.p("readOnly"),
      allowHalf: () => x.p("allowHalf"),
      allowClear: () => x.p("allowClear"),
      label: () => x.p("label"),
      measure: measureElement,
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => ratingStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-rating>`: Rating, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiRatingElement extends WuiElement<WuiRatingEventMap> {
  static override readonly family: Family = family;

  /** How many stars. */
  declare max: number;

  declare disabled: boolean;

  /** Shown, and not to be changed. */
  declare readOnly: boolean;

  /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
  declare allowHalf: boolean;

  /** Picking the current rating again clears it to 0. */
  declare allowClear: boolean;

  declare label: string | undefined;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** The ID of the form the value is submitted with, when not the one it is in. */
  declare form: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the rating at first, when the control holds it itself).
   */
  declare value: number;
}

/** Registers `<wui-rating>`; safe to call more than once. */
export function defineRating(): void {
  define("wui-rating", WuiRatingElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-rating": WuiRatingElement;
  }
}
