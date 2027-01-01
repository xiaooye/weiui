// Generated from packages/core/src/blueprint/components/multi-select.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4746b33088705b21
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type MultiSelectOption,
  multiSelectStrings,
  sayInRegion,
  semanticPart,
  spinnerStrings,
} from "@weiui/core";
import { createMultiSelectController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  attr,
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
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { part } from "./runtime/nest.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text, use } from "./runtime/render.js";

/** The events `<wui-multi-select>` and its parts dispatch. */
export interface WuiMultiSelectEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<readonly string[]>;
  /**
   * MultiSelect asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** MultiSelect's plan, compiled: its parts, its models and its controller. */
const spinnerPart: Part = {
  n: "Spinner",
  r: (x: X, pl: Place) => {
    el(
      x,
      pl,
      "24",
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
          "25",
          { m: ["span"] },
          (node: Element) => {
            w(x, node, undefined, ["wui-sr-only"]);
          },
          (pl: Place) => {
            text(x, pl, "26", x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label);
          },
        );
      },
    );
  },
  p: { size: [2, "md"], label: [2], color: [2, "default"] },
};
const family: Family = {
  t: "multi-select",
  root: {
    n: "MultiSelect",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-multi-select"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div"],
              q: [
                ["div", "trigger"],
                ["span", "value"],
                ["button", "valueRemove"],
              ],
              r: "container",
            },
            undefined,
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                {
                  m: ["div", "trigger"],
                  q: [
                    ["span", "value"],
                    ["button", "valueRemove"],
                  ],
                  r: "trigger",
                },
                (node: Element) => {
                  w(
                    x,
                    node,
                    fieldValidityProps(
                      (x.c.getTriggerProps?.() ?? {}) as never,
                      ctx(x, "wui-field") as never,
                      formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
                      {
                        "aria-label": x.p("label") ?? attr(x, "aria-label"),
                        "aria-labelledby": attr(x, "aria-labelledby"),
                        "aria-describedby": attr(x, "aria-describedby"),
                      } as never,
                    ),
                    ["wui-multi-select__trigger"],
                  );
                },
                (pl: Place) => {
                  if (!empty(x.c.getValue?.())) {
                    const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["chosen", v]]));
                        const k1 = JSON.stringify(it(x1, "chosen"));
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.6`,
                          { m: ["span", "value"], q: [["button", "valueRemove"]] },
                          (node: Element) => {
                            w(x1, node, x1.c.getValueProps?.(it(x1, "chosen")), [
                              "wui-multi-select__tag",
                            ]);
                          },
                          (pl: Place) => {
                            text(x1, pl, `${k}.${k1}.7`, x1.c.labelOf?.(it(x1, "chosen")));
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.8`,
                              { m: ["button", "valueRemove"] },
                              (node: Element) => {
                                w(x1, node, x1.c.getValueRemoveProps?.(it(x1, "chosen")), [
                                  "wui-multi-select__tag-remove",
                                ]);
                              },
                              (pl: Place) => {
                                lit(x1, pl, `${k}.${k1}.9`, "×");
                              },
                            );
                          },
                        );
                      }
                    };
                    each1(x, pl, "5", x.c.getValue?.());
                  } else {
                    el(
                      x,
                      pl,
                      "10",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-multi-select__placeholder"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "11", x.p("placeholder") ?? multiSelectStrings.placeholder);
                      },
                    );
                    hide(x, [
                      ["span", "value"],
                      ["button", "valueRemove"],
                    ]);
                  }
                },
              );
              if (x.c.isOpen?.()) {
                part(x, pl, "13", "div", "list", {});
              } else {
              }
            },
          );
          if (x.p("name") !== undefined) {
            const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const v of list(of)) {
                const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                const k2 = JSON.stringify(it(x2, "entry"));
                el(x2, pl, `${k}.${k2}.16`, { m: ["input", "hiddenInput"] }, (node: Element) => {
                  w(x2, node, undefined, [], {
                    a: {
                      "data-wui-component": "multi-select",
                      "data-part": "hiddenInput",
                      type: "hidden",
                      name: x2.p("name"),
                      form: x2.p("form"),
                      value: it(x2, "entry"),
                      disabled: x2.p("disabled"),
                      "data-required": x2.p("required") ? "" : undefined,
                      "aria-hidden": "true",
                    },
                  });
                });
              }
            };
            each2(x, pl, "15", x.c.getValue?.());
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "17", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "multi-select",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getTriggerProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: x.c.getValue?.(),
              },
            });
            formReset(x, node, "17", () => x.c.syncValue?.(x.p("defaultValue") ?? []));
          });
        },
      );
    },
    p: {
      id: [2],
      label: [2],
      defaultValue: [8, undefined, undefined, "value"],
      max: [4],
      creatable: [1, false],
      onCreate: [16],
      disabled: [1, false],
      loading: [1, false],
      loop: [1, false],
      grouped: [1, false],
      options: [88],
      name: [2],
      form: [2],
      required: [1, false],
      placeholder: [2],
      selectAll: [1, false],
    },
    rf: [
      ["container", ["div"]],
      ["trigger", ["div", "trigger"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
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
      [checks, { c: { name: "MultiSelect", label: "MultiSelect", visible: "MultiSelect" } }],
    ],
  },
  parts: {
    list: {
      n: "MultiSelectList",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
          { m: ["div", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-multi-select__dropdown"]);
          },
          (pl: Place) => {
            el(x, pl, "19", { m: ["input", "input"] }, (node: Element) => {
              w(x, node, x.c.getInputProps?.(), ["wui-multi-select__search"], {
                a: { placeholder: multiSelectStrings.searchPlaceholder },
                on: {
                  input: (v: Event) =>
                    x.c.setInputValue?.((v?.target as HTMLInputElement | null | undefined)?.value),
                },
              });
            });
            if (x.s.p(x.s.r, "loading")) {
              el(
                x,
                pl,
                "21",
                { m: ["div"], q: [["span", "loading"]] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-multi-select__loading"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "22",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                    },
                    (pl: Place) => {
                      use(x, pl, spinnerPart, { size: "sm", label: "" });
                      text(x, pl, "27", multiSelectStrings.loading);
                    },
                  );
                  el(x, pl, "28", { m: ["span", "loading"], r: "status" }, (node: Element) => {
                    w(x, node, x.c.getLoadingProps?.(), ["wui-sr-only"]);
                  });
                },
              );
            } else {
              hide(x, [["span", "loading"]]);
            }
            el(
              x,
              pl,
              "29",
              {
                m: ["div", "content"],
                q: [
                  ["div", "selectAll"],
                  ["div", "groupLabel"],
                  ["div", "item"],
                  ["div", "create"],
                ],
              },
              (node: Element) => {
                w(x, node, x.c.getContentProps?.(), [], {
                  a: { "aria-label": x.s.p(x.s.r, "label") },
                  on: { mousedown: (v: Event) => v?.preventDefault() },
                });
              },
              (pl: Place) => {
                if (!x.s.p(x.s.r, "loading")) {
                  if (x.s.p(x.s.r, "selectAll")) {
                    el(
                      x,
                      pl,
                      "32",
                      { m: ["div", "selectAll"] },
                      (node: Element) => {
                        w(x, node, x.c.getSelectAllProps?.(), [
                          "wui-multi-select__option",
                          "wui-multi-select__option--all",
                        ]);
                      },
                      (pl: Place) => {
                        text(x, pl, "33", x.c.getSelectAllText?.());
                      },
                    );
                  } else {
                    hide(x, [["div", "selectAll"]]);
                  }
                  const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x3 = x.at(new Map<string, unknown>([...(x.i ?? []), ["group", v]]));
                      const k3 = JSON.stringify(
                        (it(x3, "group") as unknown as Dyn)?.label ?? "__ungrouped",
                      );
                      if ((it(x3, "group") as unknown as Dyn)?.label) {
                        el(
                          x3,
                          pl,
                          `${k}.${k3}.36`,
                          { m: ["div", "groupLabel"] },
                          (node: Element) => {
                            w(x3, node, x3.c.getGroupLabelProps?.(), ["wui-multi-select__group"]);
                          },
                          (pl: Place) => {
                            text(
                              x3,
                              pl,
                              `${k}.${k3}.37`,
                              (it(x3, "group") as unknown as Dyn)?.label,
                            );
                          },
                        );
                      } else {
                        hide(x3, [["div", "groupLabel"]]);
                      }
                      const each4 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x4 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                          const k4 = JSON.stringify(
                            ((it(x4, "entry") as unknown as Dyn)?.item as unknown as Dyn)?.value,
                          );
                          el(
                            x4,
                            pl,
                            `${k}.${k4}.39`,
                            { m: ["div", "item"] },
                            (node: Element) => {
                              w(
                                x4,
                                node,
                                x4.c.getItemProps?.((it(x4, "entry") as unknown as Dyn)?.index),
                                ["wui-multi-select__option"],
                              );
                            },
                            (pl: Place) => {
                              text(
                                x4,
                                pl,
                                `${k}.${k4}.40`,
                                ((it(x4, "entry") as unknown as Dyn)?.item as unknown as Dyn)
                                  ?.label,
                              );
                            },
                          );
                        }
                      };
                      each4(x3, pl, `${k}.${k3}.38`, (it(x3, "group") as unknown as Dyn)?.items);
                    }
                  };
                  each3(x, pl, "34", x.c.getGroups?.());
                  if (x.c.canCreate?.()) {
                    el(
                      x,
                      pl,
                      "42",
                      { m: ["div", "create"] },
                      (node: Element) => {
                        w(x, node, x.c.getCreateProps?.(), [
                          "wui-multi-select__option",
                          "wui-multi-select__option--create",
                        ]);
                      },
                      (pl: Place) => {
                        text(x, pl, "43", x.c.getCreateText?.());
                      },
                    );
                  } else {
                    hide(x, [["div", "create"]]);
                  }
                } else {
                  hide(x, [
                    ["div", "selectAll"],
                    ["div", "groupLabel"],
                    ["div", "item"],
                    ["div", "create"],
                  ]);
                }
              },
            );
          },
        );
      },
      rf: [
        ["dropdown", 0],
        ["status", ["span", "loading"]],
      ],
      b: [
        [
          layer,
          {
            an: (x: X) => x.ref("trigger"),
            of: 4,
            mw: 1,
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [outsidePress, { i: (x: X) => [x.ref("container")], k: "interact-outside", r: true }],
        [
          effects,
          [
            {
              w: (x: X) => x.s.p(x.s.r, "loading"),
              run: (x: X) =>
                sayInRegion(x.ref("status") as never, multiSelectStrings.loading as never),
            },
          ],
        ],
        [checks, { c: { overlay: ["MultiSelect"] } }],
      ],
    },
  },
  k: [
    "content",
    "create",
    "groupLabel",
    "hiddenInput",
    "input",
    "item",
    "list",
    "loading",
    "root",
    "selectAll",
    "trigger",
    "value",
    "valueRemove",
  ],
  models: { value: [8, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"] },
  ctl: (x: X) =>
    createMultiSelectController({
      id: x.s.id(),
      label: () => x.p("label"),
      items: () => x.p("options"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      max: () => x.p("max"),
      creatable: () => x.p("creatable"),
      get onCreate() {
        return x.p("onCreate");
      },
      disabled: () => x.p("disabled"),
      loading: () => x.p("loading"),
      loop: () => x.p("loop"),
      grouped: () => x.p("grouped"),
      closedContent: "unmounted",
      locale: () => locale(x.s.h),
      strings: () => multiSelectStrings,
    } as never),
  pd: discover,
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-multi-select>`: MultiSelect, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiMultiSelectElement extends WuiElement<WuiMultiSelectEventMap> {
  static override readonly family: Family = family;

  /** The control's label: the search field is named by it ("Search Frameworks"). */
  declare label: string | undefined;

  /** How many values may be chosen at most. */
  declare max: number | undefined;

  /** Search text that matches no item can be offered for creating, through `onCreate`. */
  declare creatable: boolean;

  /** Called with the trimmed search text to create. */
  declare onCreate: ((value: string) => void) | undefined;

  /** Disables the whole control: the trigger, the chosen values' remove buttons, every key. */
  declare disabled: boolean;

  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  declare loading: boolean;

  /** Whether the arrow keys wrap from the last item to the first and back. */
  declare loop: boolean;

  /**
   * Lists the items group by group (each item's `group`, see `MultiSelectOption`), the groups in
   * the order they first appear, each under its heading (`getGroups`); the keys walk them in that
   * order.
   */
  declare grouped: boolean;

  /** The options to choose from; with `grouped`, each listed under its `group`'s heading. */
  declare options: readonly MultiSelectOption[];

  /** The name each value is submitted under with a form: a hidden input carries each. */
  declare name: string | undefined;

  /** The ID of the form the values are submitted with, when not the one it is in. */
  declare form: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** What the combobox reads while nothing is chosen. Default: the strings table's. */
  declare placeholder: string | undefined;

  /** Offers a first option that chooses every enabled option, or none once all are chosen. */
  declare selectAll: boolean;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: readonly string[];
}

/** Registers `<wui-multi-select>`; safe to call more than once. */
export function defineMultiSelect(): void {
  define("wui-multi-select", WuiMultiSelectElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-multi-select": WuiMultiSelectElement;
  }
}
