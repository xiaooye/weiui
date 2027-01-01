// Generated from packages/core/src/blueprint/components/radio-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8937d84bba6f7028
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type RadioGroupOrientation,
  readDirection,
} from "@weiui/core";
import { createRadioGroupController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { dom, formReset } from "./runtime/hooks.js";
import { binding, ch, mv, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, hide, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-radio-group>` and its parts dispatch. */
export interface WuiRadioGroupEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
}

/** RadioGroup's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "radio-group",
  root: {
    n: "RadioGroup",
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
            [
              "wui-radio-group",
              (x.p("orientation") as unknown) === "vertical"
                ? "wui-radio-group--vertical"
                : undefined,
              ({ sm: "wui-radio-group--sm", lg: "wui-radio-group--lg" } as Record<string, string>)[
                String(x.p("size") ?? "md")
              ],
            ],
          );
          formReset(x, node, "1", () => x.c.syncValue?.(x.p("defaultValue") ?? ""));
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          el(x, pl, "3", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [], {
              a: {
                "data-wui-component": "radio-group",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getRootProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                type: "hidden",
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                disabled: x.p("disabled"),
                value: mv(x.s, "value") ?? "",
              },
            });
          });
        },
      );
    },
    p: {
      id: [2],
      name: [2],
      defaultValue: [2, undefined, undefined, "value"],
      orientation: [2, "horizontal"],
      disabled: [1, false],
      required: [1, false],
      invalid: [1, false],
      size: [2, "md"],
    },
    rf: [
      ["element", 0],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => mv(x.s, "value") ?? "",
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
    sl: { default: [["div", "root", 1]] },
    pe: [["input", "hiddenInput"]],
  },
  parts: {
    item: {
      n: "RadioGroupItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "4",
          { m: ["div", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-radio"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "5",
              {
                m: ["div"],
                q: [
                  ["input", "item"],
                  ["label", "label"],
                ],
                sl: ["default"],
                w: 1,
              },
              (node: Element) => {
                w(x, node, undefined, ["wui-radio__row"]);
              },
              (pl: Place) => {
                el(x, pl, "6", { m: ["input", "item"], r: "radio" }, (node: Element) => {
                  w(
                    x,
                    node,
                    x.c.getItemProps?.(x.p("value"), {
                      id: attr(x, "id"),
                      disabled: x.p("disabled"),
                      description: slotted(x, "description") || x.p("description") !== undefined,
                      describedBy: attr(x, "aria-describedby"),
                    }),
                    ["wui-radio__input"],
                    { pc: 1 },
                  );
                  dom(node, {
                    defaultChecked: (x.s.p(x.s.r, "defaultValue") as unknown) === x.p("value"),
                  });
                });
                if (slotted(x, "default") || x.p("label") !== undefined) {
                  el(
                    x,
                    pl,
                    "8",
                    { m: ["label", "label"], sl: ["default"] },
                    (node: Element) => {
                      w(
                        x,
                        node,
                        x.c.getLabelProps?.(x.p("value"), {
                          id: attr(x, "id"),
                          disabled: x.p("disabled"),
                          description:
                            slotted(x, "description") || x.p("description") !== undefined,
                          describedBy: attr(x, "aria-describedby"),
                        }),
                        [
                          "wui-radio__label",
                          (x.p("wrap") as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
                          (x.p("wrap") as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
                        ],
                      );
                    },
                    (pl: Place) => {
                      slot(x, pl, "default", (pl: Place) => {
                        text(x, pl, "10", x.p("label"));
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
                "12",
                { m: ["p", "description"], sl: ["description"] },
                (node: Element) => {
                  w(
                    x,
                    node,
                    x.c.getDescriptionProps?.(x.p("value"), {
                      id: attr(x, "id"),
                      disabled: x.p("disabled"),
                      description: slotted(x, "description") || x.p("description") !== undefined,
                      describedBy: attr(x, "aria-describedby"),
                    }),
                    ["wui-radio__description"],
                  );
                },
                (pl: Place) => {
                  slot(x, pl, "description", (pl: Place) => {
                    text(x, pl, "14", x.p("description"));
                  });
                },
              );
            } else {
              hide(x, [["p", "description"]]);
            }
          },
        );
      },
      p: {
        value: [2],
        label: [2, undefined, ["label", "label"]],
        wrap: [2],
        description: [2, undefined, ["p", "description"]],
        disabled: [1],
      },
      fw: ["input", "item"],
      rf: [["radio", ["input", "item"]]],
      b: [
        [checks, { c: { label: "RadioGroupItem", visible: "RadioGroupItem" }, f: 1 }],
        [unique, ["RadioGroup", "RadioGroupItem"]],
      ],
      sl: {
        default: [
          ["label", "label"],
          ["div", undefined, 1],
        ],
        description: [
          ["p", "description"],
          ["div", undefined, 1],
        ],
      },
      pe: [
        ["input", "item"],
        ["label", "label"],
        ["p", "description"],
      ],
    },
  },
  k: ["description", "hiddenInput", "item", "label", "root"],
  models: { value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"] },
  ctl: (x: X) =>
    createRadioGroupController({
      id: () => x.s.id(),
      name: () => x.p("name"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      orientation: () => x.p("orientation"),
      disabled: () => x.p("disabled"),
      required: () => x.p("required"),
      invalid: () => x.p("invalid"),
      direction: readDirection,
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-radio-group>`: RadioGroup, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiRadioGroupElement extends WuiElement<WuiRadioGroupEventMap> {
  static override readonly family: Family = family;

  /** The `name` every radio shares, for forms. The group's ID when absent. */
  declare name: string | undefined;

  /** How the items are laid out. */
  declare orientation: RadioGroupOrientation;

  /** Disables every item that does not set its own `disabled`. */
  declare disabled: boolean;

  /** Marks the group required (`aria-required` on the radiogroup). */
  declare required: boolean;

  /** Marks the group invalid (`aria-invalid` on the radiogroup, `data-invalid` on the items). */
  declare invalid: boolean;

  /** @remarks Size of the radio indicators in the group. */
  declare size: "sm" | "md" | "lg";

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-radio-group>`; safe to call more than once. */
export function defineRadioGroup(): void {
  define("wui-radio-group", WuiRadioGroupElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-radio-group": WuiRadioGroupElement;
  }
}
