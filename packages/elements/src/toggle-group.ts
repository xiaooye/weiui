// Generated from packages/core/src/blueprint/components/toggle-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated bccf750ac26ce28d
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  readDirection,
  type ToggleGroupOrientation,
  type ToggleGroupType,
  type ToggleGroupValue,
} from "@weiui/core";
import { createToggleGroupController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { collect } from "./runtime/collect.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  type State,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, hide, list, slot } from "./runtime/render.js";

/** The events `<wui-toggle-group>` and its parts dispatch. */
export interface WuiToggleGroupEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<ToggleGroupValue>;
}

/** ToggleGroup's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "toggle-group",
  root: {
    n: "ToggleGroup",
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
              "wui-toggle-group",
              (x.p("orientation") as unknown) === "vertical"
                ? "wui-toggle-group--vertical"
                : undefined,
              ({ plain: "wui-toggle-group--plain" } as Record<string, string>)[
                String(x.p("variant") ?? "segmented")
              ],
              (
                { sm: "wui-toggle-group--sm", lg: "wui-toggle-group--lg" } as Record<string, string>
              )[String(x.p("size") ?? "md")],
              ({ true: "wui-toggle-group--full-width" } as Record<string, string>)[
                String(x.p("fullWidth") ?? "false")
              ],
            ],
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (x.p("name") !== undefined) {
            const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const v of list(of)) {
                const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                const k1 = JSON.stringify(it(x1, "entry"));
                el(x1, pl, `${k}.${k1}.5`, { m: ["input", "hiddenInput"] }, (node: Element) => {
                  w(x1, node, undefined, [], {
                    a: {
                      "data-wui-component": "toggle-group",
                      "data-part": "hiddenInput",
                      type: "hidden",
                      name: x1.p("name"),
                      form: x1.p("form"),
                      value: it(x1, "entry"),
                      disabled: x1.p("disabled"),
                      "data-required": x1.p("required") ? "" : undefined,
                      "aria-hidden": "true",
                    },
                  });
                });
              }
            };
            each1(x, pl, "4", x.c.getPressed?.());
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "6", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "toggle-group",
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
                value: x.c.getPressed?.(),
              },
            });
            formReset(x, node, "6", () => x.c.syncValue?.(x.p("defaultValue") ?? []));
          });
        },
      );
    },
    p: {
      id: [2],
      type: [2, "single"],
      defaultValue: [10, undefined, undefined, "value"],
      deselectable: [1, true],
      disabled: [1, false],
      orientation: [2, "horizontal"],
      label: [2],
      name: [2],
      form: [2],
      required: [1, false],
      variant: [2, "segmented"],
      size: [2, "md"],
      fullWidth: [1, false],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => x.c.getPressed?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
    sl: { default: [["div", "root", 1]] },
    pe: [
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  parts: {
    item: {
      n: "ToggleGroupItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "7",
          { m: ["button", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.p("value"), x.p("disabled")), [
              "wui-toggle-group__item",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2], disabled: [1, false] },
      b: [
        [checks, { c: { name: "ToggleGroupItem", visible: "ToggleGroupItem" } }],
        [unique, ["ToggleGroup", "ToggleGroupItem"]],
      ],
      sl: { default: [["button", "item", 1]] },
    },
  },
  k: ["hiddenInput", "item", "root"],
  models: { value: [10, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createToggleGroupController({
      id: x.s.id(),
      type: () => x.p("type"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      deselectable: () => x.p("deselectable"),
      disabled: () => x.p("disabled"),
      orientation: () => x.p("orientation"),
      label: () => x.p("label"),
      firstItem: () =>
        ((x.s.k.get("collected:ToggleGroupItem") as unknown as Dyn)?.["0"] as unknown as Dyn)
          ?.value,
      direction: readDirection,
    } as never),
  pre: (s: State) => {
    collect(s, "ToggleGroup", { p: ["ToggleGroupItem"], i: "firstItem", b: "props", f: ["value"] });
  },
  pd: discover,
  cb: binding,
};

/**
 * `<wui-toggle-group>`: ToggleGroup, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiToggleGroupElement extends WuiElement<WuiToggleGroupEventMap> {
  static override readonly family: Family = family;

  /** How many items may be pressed at once. */
  declare type: ToggleGroupType;

  /**
   * Whether the last pressed item can be let go of. When not, one stays pressed once one is:
   * pressing it again changes nothing. (`required` is another matter: its form's check.)
   */
  declare deselectable: boolean;

  /** Disables every item, and every toggle. */
  declare disabled: boolean;

  /** Which arrow keys walk the items. */
  declare orientation: ToggleGroupOrientation;

  /** The group's accessible name. */
  declare label: string | undefined;

  /** The name each value is submitted under with a form: a hidden input carries each. */
  declare name: string | undefined;

  /** The ID of the form the values are submitted with, when not the one it is in. */
  declare form: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /**
   * @remarks `segmented`: buttons in a tray, a pressed one raised. `plain`: buttons on their own,
   * a pressed one lightly tinted.
   */
  declare variant: "segmented" | "plain";

  /** @remarks Size of the toggle buttons in the group. */
  declare size: "sm" | "md" | "lg";

  /** @remarks All of the width it is given, which the buttons share. */
  declare fullWidth: boolean;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first: one value or a list, either mode).
   */
  declare value: ToggleGroupValue;
}

/** Registers `<wui-toggle-group>`; safe to call more than once. */
export function defineToggleGroup(): void {
  define("wui-toggle-group", WuiToggleGroupElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-toggle-group": WuiToggleGroupElement;
  }
}
