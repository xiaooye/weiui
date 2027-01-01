// Generated from packages/core/src/blueprint/components/autocomplete.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated fdfe7560b8ec4173
import {
  announceFormValue,
  type CollectionItem,
  comboboxStrings,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
  sayInRegion,
} from "@weiui/core";
import { createAutocompleteController } from "@weiui/core/controllers";
import { focusAfterRender } from "./runtime/actions.js";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import { attr, type Dyn, define, type Family, type Place, w, type X } from "./runtime/element.js";
import { empty } from "./runtime/expr.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { closeIcon } from "./runtime/glyphs.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, mv, ov } from "./runtime/models.js";
import { part } from "./runtime/nest.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, list, make, slot, text } from "./runtime/render.js";

/** The events `<wui-auto-complete>` and its parts dispatch. */
export interface WuiAutoCompleteEventMap extends HTMLElementEventMap {
  /** The inputValue a user asked for. Cancelable: preventing it keeps the inputValue as it was. */
  "input-value-change": CustomEvent<string>;
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * AutoComplete asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** AutoComplete's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "autocomplete",
  root: {
    n: "AutoComplete",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-autocomplete"]);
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
                ["button", "clearTrigger"],
                ["div", "content"],
                ["div", "item"],
                ["span", "loading"],
                ["div", "empty"],
              ],
              sl: ["option", "emptyState"],
              r: "wrapper",
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-autocomplete__wrapper"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["input", "input"], r: "input" }, (node: Element) => {
                w(
                  x,
                  node,
                  fieldValidityProps(
                    (x.c.getInputProps?.() ?? {}) as never,
                    ctx(x, "wui-field") as never,
                    formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
                    {
                      "aria-label": x.p("label") ?? attr(x, "aria-label"),
                      "aria-labelledby": attr(x, "aria-labelledby"),
                      "aria-describedby": attr(x, "aria-describedby"),
                    } as never,
                  ),
                  ["wui-autocomplete__input"],
                  {
                    a: { placeholder: x.p("placeholder") },
                    on: {
                      input: (v: Event) =>
                        x.c.setInputValue?.(
                          (v?.target as HTMLInputElement | null | undefined)?.value,
                        ),
                    },
                  },
                );
              });
              if (x.p("clearable") && x.c.canClear?.()) {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["button", "clearTrigger"] },
                  (node: Element) => {
                    w(x, node, x.c.getClearTriggerProps?.(), ["wui-autocomplete__clear"], {
                      on: { click: () => focusAfterRender(x.ref("input")) },
                    });
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "6", () => closeIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
              } else {
                hide(x, [["button", "clearTrigger"]]);
              }
              if (x.c.isOpen?.()) {
                part(x, pl, "8", "div", "list", {}, (pl: Place) => {
                  el(
                    x,
                    pl,
                    "9",
                    { m: ["div", "content"], q: [["div", "item"]], sl: ["option"] },
                    (node: Element) => {
                      w(x, node, x.c.getContentProps?.(labelOf(x.ref("input") as never)), []);
                    },
                    (pl: Place) => {
                      const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x1 = x.at(
                            new Map<string, unknown>([...(x.i ?? []), ["suggestion", v]]),
                          );
                          const k1 = JSON.stringify(
                            (it(x1, "suggestion") as unknown as Dyn)?.value,
                          );
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.11`,
                            { m: ["div", "item"], sl: ["option"] },
                            (node: Element) => {
                              w(
                                x1,
                                node,
                                x1.c.getItemProps?.(
                                  x1.c.indexOf?.((it(x1, "suggestion") as unknown as Dyn)?.value),
                                ),
                                ["wui-autocomplete__item"],
                              );
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.13`,
                                (it(x1, "suggestion") as unknown as Dyn)?.label,
                              );
                            },
                          );
                        }
                      };
                      each1(x, pl, "10", x.c.getItems?.());
                    },
                  );
                  if (x.p("loading")) {
                    el(
                      x,
                      pl,
                      "15",
                      { m: ["div"], q: [["span", "loading"]] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-autocomplete__loading"]);
                      },
                      (pl: Place) => {
                        el(
                          x,
                          pl,
                          "16",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                          },
                          (pl: Place) => {
                            text(x, pl, "17", comboboxStrings.loading);
                          },
                        );
                        el(
                          x,
                          pl,
                          "18",
                          { m: ["span", "loading"], r: "status" },
                          (node: Element) => {
                            w(x, node, x.c.getLoadingProps?.(), ["wui-sr-only"]);
                          },
                        );
                      },
                    );
                  } else {
                    hide(x, [["span", "loading"]]);
                  }
                  if (!x.p("loading") && empty(x.c.getItems?.())) {
                    slot(x, pl, "emptyState", (pl: Place) => {
                      el(
                        x,
                        pl,
                        "21",
                        { m: ["div", "empty"] },
                        (node: Element) => {
                          w(x, node, x.c.getEmptyProps?.(), ["wui-autocomplete__empty"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "22", x.p("emptyText") ?? comboboxStrings.empty);
                        },
                      );
                    });
                  } else {
                    hide(x, [["div", "empty"]]);
                  }
                });
              } else {
                hide(x, [
                  ["div", "content"],
                  ["div", "item"],
                  ["span", "loading"],
                  ["div", "empty"],
                ]);
              }
            },
          );
          if (x.p("name") !== undefined) {
            hidden(x, x.c.getHiddenInputProps?.(x.p("name"), x.p("required"), x.p("disabled")));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "25", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "autocomplete",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getInputProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: mv(x.s, "value"),
              },
            });
            formReset(x, node, "25", () => {
              x.c.syncValue?.(x.p("defaultValue") ?? "");
              return x.c.syncInputValue?.(
                x.p("defaultInputValue") ??
                  (x.c.getSelectedItem?.() as unknown as Dyn)?.label ??
                  "",
              );
            });
          });
        },
      );
    },
    p: {
      defaultInputValue: [2, undefined, undefined, "inputValue"],
      filter: [16],
      openOnFocus: [1, true],
      autoHighlight: [1, true],
      allowCustomValue: [1, false],
      disabled: [1, false],
      loading: [1, false],
      id: [2],
      defaultValue: [2, undefined, undefined, "value"],
      loop: [1, false],
      options: [88],
      emptyText: [2],
      name: [2],
      required: [1, false],
      form: [2],
      label: [2],
      placeholder: [2],
      clearable: [1, false],
    },
    rf: [
      ["wrapper", ["div"]],
      ["input", ["input", "input"]],
      ["status", ["span", "loading"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => mv(x.s, "value"),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
          {
            w: (x: X) => x.c.isOpen?.() && x.p("loading"),
            run: (x: X) => sayInRegion(x.ref("status") as never, comboboxStrings.loading as never),
          },
        ],
      ],
      [checks, { c: { name: "AutoComplete", label: "AutoComplete", visible: "AutoComplete" } }],
    ],
    sl: {
      option: [
        ["div", "item"],
        ["div", "content"],
        ["div", "root", 1],
      ],
      emptyState: [["div", "root", 1]],
    },
    pe: [
      ["input", "input"],
      ["button", "clearTrigger"],
      ["div", "content"],
      ["div", "item"],
      ["span", "loading"],
      ["div", "empty"],
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  parts: {
    list: {
      n: "AutoCompleteList",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "26",
          { m: ["div", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-autocomplete__list"], {
              on: { mousedown: (v: Event) => v?.preventDefault() },
            });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["element", 0]],
      b: [
        [
          layer,
          {
            an: (x: X) => x.ref("input"),
            of: 4,
            mw: 1,
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [outsidePress, { i: (x: X) => [x.ref("wrapper")], k: "interact-outside", r: true }],
        [checks, { c: { overlay: ["AutoComplete"] } }],
      ],
      sl: { default: [["div", undefined, 1]] },
    },
  },
  k: [
    "clearTrigger",
    "content",
    "empty",
    "hiddenInput",
    "input",
    "item",
    "list",
    "loading",
    "root",
  ],
  models: {
    inputValue: [
      2,
      "input-value-change",
      (x: X) => x.c.getState?.().inputValue,
      "defaultInputValue",
    ],
    value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"],
    open: [1, "open-change", (x: X) => x.c.isOpen?.()],
  },
  ctl: (x: X) =>
    createAutocompleteController({
      inputValue: () => ov(x.s, "inputValue"),
      defaultInputValue: x.p("defaultInputValue"),
      onInputValueChange: (v: unknown) => ch(x.s, undefined, "inputValue", v),
      items: () => x.p("options"),
      filter: () => x.p("filter"),
      openOnFocus: () => x.p("openOnFocus"),
      autoHighlight: () => x.p("autoHighlight"),
      allowCustomValue: () => x.p("allowCustomValue"),
      disabled: () => x.p("disabled"),
      loading: () => x.p("loading"),
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      open: () => ov(x.s, "open"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      loop: () => x.p("loop"),
      strings: () => comboboxStrings,
      locale: () => locale(x.s.h),
    } as never),
  pd: discover,
  cb: binding,
  post: sync,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-auto-complete>`: AutoComplete, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiAutoCompleteElement extends WuiFormElement<WuiAutoCompleteEventMap> {
  static override readonly family: Family = family;

  /**
   * The filter that narrows the items to those the text asks for, read each time it is needed
   * (`labelContains` is the usual one). While there is none, every item is shown.
   */
  declare filter: ListboxFilter | undefined;

  /** Open as the input takes focus. */
  declare openOnFocus: boolean;

  /**
   * As the text changes, highlight the first item it leaves, so that Enter takes the best match.
   * While the list is empty, its first place stays highlighted for the items still to come.
   * Without it, typing leaves nothing highlighted.
   */
  declare autoHighlight: boolean;

  /** Enter, with no item highlighted, takes the text itself as the value. */
  declare allowCustomValue: boolean;

  /** Disables the whole control: the input, and every key and press. */
  declare disabled: boolean;

  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  declare loading: boolean;

  /** Whether the arrow keys wrap from the last item to the first and back. */
  declare loop: boolean;

  /** The options the list offers, as far as the text leaves them. */
  declare options: readonly CollectionItem[];

  /** What the list says when the text leaves no option. Default: the strings table's. */
  declare emptyText: string | undefined;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** Names the field (its `aria-label`). */
  declare label: string | undefined;

  /** What the empty field reads. */
  declare placeholder: string | undefined;

  /** Offers a button that empties the field while it holds text. */
  declare clearable: boolean;

  /**
   * The inputValue now: setting it changes it without an event. Its attribute `input-value` is
   * where it starts (the text at first. While absent, the label of the item chosen at first, if
   * any).
   */
  declare inputValue: string;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it
   * starts.
   */
  declare open: boolean;
}

/** Registers `<wui-auto-complete>`; safe to call more than once. */
export function defineAutoComplete(): void {
  define("wui-auto-complete", WuiAutoCompleteElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-auto-complete": WuiAutoCompleteElement;
  }
}
