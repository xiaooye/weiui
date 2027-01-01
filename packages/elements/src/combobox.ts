// Generated from packages/core/src/blueprint/components/combobox.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 56e6eafa277820b8
import {
  comboboxStrings,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
} from "@weiui/core";
import { createComboboxController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { collect } from "./runtime/collect.js";
import { ctx } from "./runtime/context.js";
import { attr, define, type Family, type Place, type State, w, type X } from "./runtime/element.js";
import { empty, math } from "./runtime/expr.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, slot } from "./runtime/render.js";

/** The events `<wui-combobox>` and its parts dispatch. */
export interface WuiComboboxEventMap extends HTMLElementEventMap {
  /** The inputValue a user asked for. Cancelable: preventing it keeps the inputValue as it was. */
  "input-value-change": CustomEvent<string>;
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * ComboboxContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** Combobox's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "combobox",
  root: {
    n: "Combobox",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-combobox"]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (x.p("name") !== undefined) {
            hidden(x, x.c.getHiddenInputProps?.(x.p("name"), x.p("required"), x.p("disabled")));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
        },
      );
    },
    p: {
      defaultInputValue: [2, undefined, undefined, "inputValue"],
      filter: [16],
      openOnFocus: [1, true],
      autoHighlight: [1, false],
      disabled: [1, false],
      id: [2],
      defaultValue: [2, undefined, undefined, "value"],
      loop: [1, true],
      name: [2],
      required: [1, false],
      form: [2],
    },
    sl: { default: [["div", "root", 1]] },
    pe: [["input", "hiddenInput"]],
  },
  parts: {
    input: {
      n: "ComboboxInput",
      r: (x: X, pl: Place) => {
        el(x, pl, "5", { m: ["input", "input", 1] }, (node: Element) => {
          w(
            x,
            node,
            fieldValidityProps(
              (x.c.getInputProps?.() ?? {}) as never,
              ctx(x, "wui-field") as never,
              formFieldInvalid(ctx(x, "wui-form") as never, x.s.p(x.s.r, "name") as never) as never,
              {
                "aria-label": attr(x, "aria-label") ?? attr(x, "aria-label", 1),
                "aria-labelledby":
                  attr(x, "aria-labelledby") ??
                  (attr(x, "aria-label") !== undefined ? undefined : attr(x, "aria-labelledby", 1)),
                "aria-describedby": attr(x, "aria-describedby") ?? attr(x, "aria-describedby", 1),
              } as never,
            ),
            ["wui-combobox__input"],
            {
              d: { type: "text" },
              on: {
                input: (v: Event) =>
                  x.c.setInputValue?.((v?.target as HTMLInputElement | null | undefined)?.value),
              },
            },
          );
        });
      },
      rf: [["input", 0]],
      b: [[checks, { c: { label: "ComboboxInput", visible: "ComboboxInput" } }]],
    },
    content: {
      n: "ComboboxContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getContentProps?.(labelOf(x.ref("input") as never)),
              ["wui-combobox__content"],
              { on: { mousedown: (v: Event) => v?.preventDefault() } },
            );
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["content", 0]],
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
        [outsidePress, { i: (x: X) => [x.ref("input")], k: "interact-outside" }],
        [checks, { c: { overlay: ["Combobox"] } }],
      ],
      when: (x: X) => x.c.isOpen?.(),
      sl: { default: [["div", "content", 1]] },
    },
    item: {
      n: "ComboboxItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "8",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.c.indexOf?.(x.p("value"))), ["wui-combobox__item"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2], disabled: [1, false] },
      b: [
        [checks, { c: { name: "ComboboxItem", visible: "ComboboxItem" } }],
        [unique, ["Combobox", "ComboboxItem"]],
      ],
      when: (x: X) => math(">=", x.c.indexOf?.(x.p("value")), 0),
      sl: { default: [["div", "item", 1]] },
    },
    empty: {
      n: "ComboboxEmpty",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["div", "empty", 1] },
          (node: Element) => {
            w(x, node, x.c.getEmptyProps?.(), ["wui-combobox__empty"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      when: (x: X) => empty(x.c.getItems?.()),
      sl: { default: [["div", "empty", 1]] },
    },
  },
  k: ["content", "empty", "hiddenInput", "input", "item", "root"],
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
    createComboboxController({
      inputValue: () => ov(x.s, "inputValue"),
      defaultInputValue: x.p("defaultInputValue"),
      onInputValueChange: (v: unknown) => ch(x.s, undefined, "inputValue", v),
      filter: () => x.p("filter"),
      openOnFocus: () => x.p("openOnFocus"),
      autoHighlight: () => x.p("autoHighlight"),
      disabled: () => x.p("disabled"),
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      open: () => ov(x.s, "open"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      loop: () => x.p("loop"),
      locale: () => locale(x.s.h),
      strings: () => comboboxStrings,
    } as never),
  pre: (s: State) => {
    collect(s, "Combobox", { p: ["ComboboxItem"], i: "syncItems", b: "declared" });
  },
  pd: discover,
  cb: binding,
  post: sync,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-combobox>`: Combobox, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiComboboxElement extends WuiFormElement<WuiComboboxEventMap> {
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

  /** Disables the whole control: the input, and every key and press. */
  declare disabled: boolean;

  /** Whether the arrow keys wrap from the last item to the first and back. */
  declare loop: boolean;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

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

/** Registers `<wui-combobox>`; safe to call more than once. */
export function defineCombobox(): void {
  define("wui-combobox", WuiComboboxElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-combobox": WuiComboboxElement;
  }
}
