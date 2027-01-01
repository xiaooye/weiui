// Generated from packages/core/src/blueprint/components/checkbox.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4cad5d5762263ada
import { flagOf, messageOf, resetChoiceInput } from "@weiui/core";
import { createChoiceController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { dom, formReset } from "./runtime/hooks.js";
import { binding, ch, ov } from "./runtime/models.js";
import { el, hide, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-checkbox>` and its parts dispatch. */
export interface WuiCheckboxEventMap extends HTMLElementEventMap {
  /** The checked a user asked for. Cancelable: preventing it keeps the checked as it was. */
  "checked-change": CustomEvent<boolean>;
}

/** Checkbox's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "checkbox",
  root: {
    n: "Checkbox",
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
              "wui-checkbox",
              ({ sm: "wui-checkbox--sm", lg: "wui-checkbox--lg" } as Record<string, string>)[
                String(x.p("size") ?? "md")
              ],
              (
                {
                  success: "wui-checkbox--color-success",
                  warning: "wui-checkbox--color-warning",
                  destructive: "wui-checkbox--color-destructive",
                } as Record<string, string>
              )[String(x.p("color") ?? "primary")],
            ],
            { hn: 1 },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div"],
              q: [
                ["input", "control"],
                ["label", "label"],
              ],
              sl: ["default"],
              w: 1,
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-checkbox__row"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["input", "control"], r: "input" }, (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getInputProps?.({
                    description: slotted(x, "description") || x.p("description") !== undefined,
                    error: messageOf(x.p("error") as never) !== undefined,
                    describedBy: { before: attr(x, "aria-describedby") },
                  }),
                  ["wui-checkbox__input"],
                  { pc: 1, fa: 1 },
                );
                dom(node, {
                  checked: x.c.isChecked?.(),
                  indeterminate: x.c.isIndeterminate?.(),
                  defaultChecked: x.p("defaultChecked"),
                });
                formReset(x, node, "3", () =>
                  resetChoiceInput(
                    ((...a: unknown[]) => x.c.reset?.(...a)) as never,
                    ((...a: unknown[]) => x.c.isChecked?.(...a)) as never,
                    ((...a: unknown[]) => x.c.isIndeterminate?.(...a)) as never,
                    x.ref("input") as never,
                  ),
                );
              });
              if (slotted(x, "default") || x.p("label") !== undefined) {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["label", "label"], sl: ["default"] },
                  (node: Element) => {
                    w(x, node, x.c.getLabelProps?.(), [
                      "wui-checkbox__label",
                      (x.p("wrap") as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
                      (x.p("wrap") as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
                    ]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "default", (pl: Place) => {
                      text(x, pl, "7", x.p("label"));
                    });
                  },
                );
              } else {
                hide(x, [["label", "label"]]);
              }
            },
          );
          if (slotted(x, "description") || x.p("description") !== undefined) {
            el(
              x,
              pl,
              "9",
              { m: ["p", "description"], sl: ["description"] },
              (node: Element) => {
                w(x, node, x.c.getDescriptionProps?.(), ["wui-checkbox__description"]);
              },
              (pl: Place) => {
                slot(x, pl, "description", (pl: Place) => {
                  text(x, pl, "11", x.p("description"));
                });
              },
            );
          } else {
            hide(x, [["p", "description"]]);
          }
          if (messageOf(x.p("error") as never) !== undefined) {
            el(
              x,
              pl,
              "13",
              { m: ["p", "error"] },
              (node: Element) => {
                w(x, node, x.c.getErrorProps?.(), ["wui-checkbox__error"]);
              },
              (pl: Place) => {
                text(x, pl, "14", messageOf(x.p("error") as never));
              },
            );
          } else {
            hide(x, [["p", "error"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      defaultChecked: [1, false, undefined, "checked"],
      defaultIndeterminate: [1, false],
      indeterminate: [1],
      disabled: [1],
      label: [2, undefined, ["label", "label"]],
      wrap: [2],
      invalid: [1],
      description: [2, undefined, ["p", "description"]],
      error: [3, false],
      size: [2, "md"],
      color: [2, "primary"],
    },
    fw: ["input", "control"],
    rf: [["input", ["input", "control"]]],
    b: [[checks, { c: { label: "Checkbox", visible: "Checkbox" }, f: 1 }]],
    sl: {
      default: [
        ["label", "label"],
        ["div", "root", 1],
      ],
      description: [
        ["p", "description"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["input", "control"],
      ["label", "label"],
      ["p", "description"],
      ["p", "error"],
    ],
  },
  k: ["control", "description", "error", "label", "root"],
  models: { checked: [1, "checked-change", (x: X) => x.c.isChecked?.(), "defaultChecked"] },
  ctl: (x: X) =>
    createChoiceController({
      id: () => x.s.id(),
      component: "checkbox",
      control: "input",
      checked: () => ov(x.s, "checked"),
      defaultChecked: x.p("defaultChecked"),
      onCheckedChange: (v: unknown) => ch(x.s, undefined, "checked", v),
      defaultIndeterminate: x.p("defaultIndeterminate"),
      indeterminate: () => x.p("indeterminate"),
      disabled: () => x.p("disabled"),
      invalid: () =>
        x.p("invalid") ??
        (ctx(x, "wui-field") !== undefined ? undefined : flagOf(x.p("error") as never)),
      field: () => ctx(x, "wui-field"),
    } as never),
  cb: binding,
  names: ["aria-describedby"],
};

/**
 * `<wui-checkbox>`: Checkbox, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiCheckboxElement extends WuiElement<WuiCheckboxEventMap> {
  static override readonly family: Family = family;

  /**
   * The owner's mixed state, for an owner that holds it. A toggle leaves the mixed state for
   * "checked", and reports that through `onCheckedChange`: clearing it is then the owner's to do.
   * A switch has no mixed state, and ignores this.
   */
  declare indeterminate: boolean | undefined;

  /** Without a say, its field's. */
  declare disabled: boolean | undefined;

  /** The visible label; the default slot can stand in for it. */
  declare label: string | undefined;

  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  declare wrap: "anywhere" | "pre-wrap" | undefined;

  /** Marks the checkbox invalid. Without it, its Field's error state, else its own `error`. */
  declare invalid: boolean | undefined;

  /**
   * Text under the label that describes the checkbox; the `description` slot can stand in for it.
   */
  declare description: string | undefined;

  /** Marks the checkbox invalid; a message is shown under the label and describes the checkbox. */
  declare error: boolean | string | undefined;

  /** @remarks Size of the checkbox indicator. */
  declare size: "sm" | "md" | "lg";

  /** @remarks Semantic color of the checked indicator. */
  declare color: "primary" | "success" | "warning" | "destructive";

  /**
   * The checked now: setting it changes it without an event. Its attribute `checked` is where it
   * starts (the checked at first, while it holds its own state).
   */
  declare checked: boolean;
}

/** Registers `<wui-checkbox>`; safe to call more than once. */
export function defineCheckbox(): void {
  define("wui-checkbox", WuiCheckboxElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-checkbox": WuiCheckboxElement;
  }
}
