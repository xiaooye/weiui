// Generated from packages/core/src/blueprint/components/select.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 70707e99b1422714
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  labelOf,
  selectStrings,
} from "@weiui/core";
import { createSelectController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { collect } from "./runtime/collect.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  type State,
  w,
  type X,
} from "./runtime/element.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { formReset } from "./runtime/hooks.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, mv, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { el, hide, slot, text } from "./runtime/render.js";

/** The events `<wui-select>` and its parts dispatch. */
export interface WuiSelectEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * SelectContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** Select's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "select",
  root: {
    n: "Select",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-select"]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (x.p("name") !== undefined) {
            hidden(x, x.c.getHiddenInputProps?.(x.p("name"), x.p("required"), x.p("disabled")));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "5", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "select",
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
                value: mv(x.s, "value") ?? "",
              },
            });
            formReset(x, node, "5", () => x.c.syncValue?.(x.p("defaultValue") ?? ""));
          });
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [2, undefined, undefined, "value"],
      loop: [1, true],
      name: [2],
      required: [1, false],
      form: [2],
      disabled: [1, false],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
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
    pe: [
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  parts: {
    trigger: {
      n: "SelectTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(
              x,
              node,
              fieldValidityProps(
                (x.c.getTriggerProps?.() ?? {}) as never,
                ctx(x, "wui-field") as never,
                formFieldInvalid(
                  ctx(x, "wui-form") as never,
                  x.s.p(x.s.r, "name") as never,
                ) as never,
                {
                  "aria-label": attr(x, "aria-label") ?? attr(x, "aria-label", 1),
                  "aria-labelledby":
                    attr(x, "aria-labelledby") ??
                    (attr(x, "aria-label") !== undefined
                      ? undefined
                      : attr(x, "aria-labelledby", 1)),
                  "aria-describedby": attr(x, "aria-describedby") ?? attr(x, "aria-describedby", 1),
                } as never,
              ),
              ["wui-select__trigger"],
              { d: { disabled: x.s.p(x.s.r, "disabled") } },
            );
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["trigger", 0]],
      b: [[checks, { c: { label: "SelectTrigger", visible: "SelectTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    value: {
      n: "SelectValue",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "8",
          { m: ["span", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, [
              "wui-select__value",
              !(x.c.getSelectedItem?.() as unknown as Dyn)?.label
                ? "wui-select__value--placeholder"
                : undefined,
            ]);
          },
          (pl: Place) => {
            text(
              x,
              pl,
              "9",
              (x.c.getSelectedItem?.() as unknown as Dyn)?.label ||
                (x.p("placeholder") ?? (selectStrings as unknown as Dyn)?.placeholder),
            );
          },
        );
      },
      p: { placeholder: [2] },
    },
    content: {
      n: "SelectContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getContentProps?.(labelOf(x.ref("trigger") as never)),
              ["wui-select__content"],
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
            an: (x: X) => x.ref("trigger"),
            of: 4,
            mw: 1,
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [outsidePress, { i: (x: X) => [x.ref("trigger")], k: "interact-outside" }],
        [checks, { c: { overlay: ["Select"] } }],
      ],
      when: (x: X) => x.c.isOpen?.(),
      sl: { default: [["div", "content", 1]] },
    },
    item: {
      n: "SelectItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "12",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.c.indexOf?.(x.p("value"))), ["wui-select__item"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2], disabled: [1, false] },
      b: [
        [checks, { c: { name: "SelectItem", visible: "SelectItem" } }],
        [unique, ["Select", "SelectItem"]],
      ],
      sl: { default: [["div", "item", 1]] },
    },
  },
  k: ["content", "hiddenInput", "item", "root", "trigger", "value"],
  models: {
    value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"],
    open: [1, "open-change", (x: X) => x.c.isOpen?.()],
  },
  ctl: (x: X) =>
    createSelectController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      open: () => ov(x.s, "open"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      loop: () => x.p("loop"),
    } as never),
  pre: (s: State) => {
    collect(s, "Select", { p: ["SelectItem"], i: "syncItems", b: "declared" });
  },
  pd: discover,
  cb: binding,
  post: sync,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-select>`: Select, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSelectElement extends WuiFormElement<WuiSelectEventMap> {
  static override readonly family: Family = family;

  /** Whether the arrow keys wrap from the last item to the first and back. */
  declare loop: boolean;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  declare disabled: boolean;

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

/** Registers `<wui-select>`; safe to call more than once. */
export function defineSelect(): void {
  define("wui-select", WuiSelectElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-select": WuiSelectElement;
  }
}
