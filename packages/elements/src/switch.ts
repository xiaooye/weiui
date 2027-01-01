// Generated from packages/core/src/blueprint/components/switch.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 582c80902025047f
import { resetChoiceInput } from "@weiui/core";
import { createChoiceController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { dom, formReset } from "./runtime/hooks.js";
import { binding, ch, ov } from "./runtime/models.js";
import { el, hide, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-switch>` and its parts dispatch. */
export interface WuiSwitchEventMap extends HTMLElementEventMap {
  /** The checked a user asked for. Cancelable: preventing it keeps the checked as it was. */
  "checked-change": CustomEvent<boolean>;
}

/** Switch's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "checkbox",
  root: {
    n: "Switch",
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
              "wui-switch",
              slotted(x, "onLabel") || slotted(x, "offLabel")
                ? "wui-switch--with-track-labels"
                : undefined,
              ({ sm: "wui-switch--sm", lg: "wui-switch--lg" } as Record<string, string>)[
                String(x.p("size") ?? "md")
              ],
            ],
            { hn: 1 },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["span"], q: [["input", "control"]], sl: ["onLabel", "offLabel"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-switch__control"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["input", "control"], r: "input" }, (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getInputProps?.({ describedBy: { before: attr(x, "aria-describedby") } }),
                  ["wui-switch__input"],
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
              if (slotted(x, "onLabel")) {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["span"], sl: ["onLabel"] },
                  (node: Element) => {
                    w(
                      x,
                      node,
                      undefined,
                      ["wui-switch__track-label", "wui-switch__track-label--on"],
                      { a: { "aria-hidden": "true" } },
                    );
                  },
                  (pl: Place) => {
                    slot(x, pl, "onLabel");
                  },
                );
              } else {
              }
              if (slotted(x, "offLabel")) {
                el(
                  x,
                  pl,
                  "8",
                  { m: ["span"], sl: ["offLabel"] },
                  (node: Element) => {
                    w(
                      x,
                      node,
                      undefined,
                      ["wui-switch__track-label", "wui-switch__track-label--off"],
                      { a: { "aria-hidden": "true" } },
                    );
                  },
                  (pl: Place) => {
                    slot(x, pl, "offLabel");
                  },
                );
              } else {
              }
            },
          );
          if (slotted(x, "default") || x.p("label") !== undefined) {
            el(
              x,
              pl,
              "11",
              { m: ["label", "label"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getLabelProps?.(), [
                  "wui-switch__label",
                  (x.p("wrap") as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
                  (x.p("wrap") as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
                ]);
              },
              (pl: Place) => {
                slot(x, pl, "default", (pl: Place) => {
                  text(x, pl, "13", x.p("label"));
                });
              },
            );
          } else {
            hide(x, [["label", "label"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      defaultChecked: [1, false, undefined, "checked"],
      disabled: [1],
      invalid: [1],
      label: [2, undefined, ["label", "label"]],
      wrap: [2],
      size: [2, "md"],
    },
    fw: ["input", "control"],
    rf: [["input", ["input", "control"]]],
    b: [[checks, { c: { label: "Switch", visible: "Switch" }, f: 1 }]],
    sl: {
      onLabel: [["div", "root", 1]],
      offLabel: [["div", "root", 1]],
      default: [
        ["label", "label"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["input", "control"],
      ["label", "label"],
    ],
  },
  k: ["control", "label", "root"],
  models: { checked: [1, "checked-change", (x: X) => x.c.isChecked?.(), "defaultChecked"] },
  ctl: (x: X) =>
    createChoiceController({
      id: () => x.s.id(),
      component: "switch",
      control: "input",
      checked: () => ov(x.s, "checked"),
      defaultChecked: x.p("defaultChecked"),
      onCheckedChange: (v: unknown) => ch(x.s, undefined, "checked", v),
      disabled: () => x.p("disabled"),
      invalid: () => x.p("invalid"),
      field: () => ctx(x, "wui-field"),
    } as never),
  cb: binding,
  names: ["aria-describedby"],
};

/**
 * `<wui-switch>`: Switch, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSwitchElement extends WuiElement<WuiSwitchEventMap> {
  static override readonly family: Family = family;

  /** Without a say, its field's. */
  declare disabled: boolean | undefined;

  /** Marks the control invalid (`aria-invalid`, `data-invalid`). Without a verdict, its field's. */
  declare invalid: boolean | undefined;

  /** The visible label; the default slot can stand in for it. */
  declare label: string | undefined;

  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  declare wrap: "anywhere" | "pre-wrap" | undefined;

  /** @remarks Size of the switch track and thumb. */
  declare size: "sm" | "md" | "lg";

  /**
   * The checked now: setting it changes it without an event. Its attribute `checked` is where it
   * starts (the checked at first, while it holds its own state).
   */
  declare checked: boolean;
}

/** Registers `<wui-switch>`; safe to call more than once. */
export function defineSwitch(): void {
  define("wui-switch", WuiSwitchElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-switch": WuiSwitchElement;
  }
}
