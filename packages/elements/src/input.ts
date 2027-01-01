// Generated from packages/core/src/blueprint/components/input.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated efb3a9d96dd9fcab
import { type InputPurpose, inputStrings } from "@weiui/core";
import { createInputController } from "@weiui/core/controllers";
import { clearInput } from "./runtime/actions.js";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { closeIcon, eyeIcon, eyeOffIcon } from "./runtime/glyphs.js";
import { dom, formReset } from "./runtime/hooks.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, make, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-input>` and its parts dispatch. */
export interface WuiInputEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /**
   * Input's `enter`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  enter: CustomEvent<unknown>;
  /**
   * Input's `escape`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  escape: CustomEvent<unknown>;
}

/** Input's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "input",
  root: {
    n: "Input",
    r: (x: X, pl: Place) => {
      if (
        x.p("clearable") ||
        x.p("showCount") ||
        x.c.hasRevealToggle?.() ||
        slotted(x, "startAddon") ||
        slotted(x, "prefix") ||
        slotted(x, "suffix") ||
        slotted(x, "endAddon")
      ) {
        el(
          x,
          pl,
          "2",
          { m: ["div", "group", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getGroupProps?.(),
              [
                "wui-input-group",
                ({ sm: "wui-input--sm", lg: "wui-input--lg" } as Record<string, string>)[
                  String(x.p("size"))
                ],
                ({ bare: "wui-input--bare" } as Record<string, string>)[String(x.p("variant"))],
              ],
              { hn: 1 },
            );
          },
          (pl: Place) => {
            if (slotted(x, "startAddon")) {
              el(
                x,
                pl,
                "4",
                { m: ["span"], sl: ["startAddon"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-input-group__addon"]);
                },
                (pl: Place) => {
                  slot(x, pl, "startAddon");
                },
              );
            } else {
            }
            if (slotted(x, "prefix")) {
              el(
                x,
                pl,
                "7",
                { m: ["span"], sl: ["prefix"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-input-group__prefix"]);
                },
                (pl: Place) => {
                  slot(x, pl, "prefix");
                },
              );
            } else {
            }
            el(x, pl, "9", { m: ["input", "input"], r: "input" }, (node: Element) => {
              w(
                x,
                node,
                x.c.getInputProps?.(),
                [
                  "wui-input",
                  x.c.isDisabled?.() ? "wui-input--disabled" : undefined,
                  x.p("clearable") ||
                  x.p("showCount") ||
                  x.c.hasRevealToggle?.() ||
                  slotted(x, "startAddon") ||
                  slotted(x, "prefix") ||
                  slotted(x, "suffix") ||
                  slotted(x, "endAddon")
                    ? "wui-input--with-addons"
                    : undefined,
                  ({ sm: "wui-input--sm", lg: "wui-input--lg" } as Record<string, string>)[
                    String(x.p("size"))
                  ],
                  ({ bare: "wui-input--bare" } as Record<string, string>)[String(x.p("variant"))],
                ],
                {
                  a: {
                    value: x.c.getValue?.(),
                    maxlength: x.p("maxLength"),
                    readonly: x.p("readOnly"),
                  },
                  on: {
                    input: (v: Event) =>
                      ch(
                        x.s,
                        x.n,
                        "value",
                        (v?.target as HTMLInputElement | null | undefined)?.value,
                      ),
                  },
                  pc: 1,
                  fa: 1,
                },
              );
              dom(node, { defaultValue: x.p("defaultValue") ?? "" });
              formReset(x, node, "9", () => x.c.setValue?.(x.p("defaultValue") ?? ""));
            });
            if (x.p("showCount")) {
              el(
                x,
                pl,
                "11",
                { m: ["span", "count"] },
                (node: Element) => {
                  w(x, node, x.c.getCountProps?.(), ["wui-input-group__count"]);
                },
                (pl: Place) => {
                  text(x, pl, "12", x.c.getCountText?.());
                },
              );
            } else {
              hide(x, [["span", "count"]]);
            }
            if (x.c.hasClearButton?.()) {
              el(
                x,
                pl,
                "14",
                { m: ["button", "clear"] },
                (node: Element) => {
                  w(x, node, x.c.getClearProps?.(), ["wui-input-group__clear"]);
                },
                (pl: Place) => {
                  advance(
                    pl,
                    make(x, pl, "15", () => closeIcon(x.s.h.ownerDocument)),
                  );
                },
              );
            } else {
              hide(x, [["button", "clear"]]);
            }
            if (x.c.hasRevealToggle?.()) {
              el(
                x,
                pl,
                "17",
                { m: ["button", "reveal"] },
                (node: Element) => {
                  w(x, node, x.c.getRevealProps?.(), ["wui-input-group__reveal"]);
                },
                (pl: Place) => {
                  if (x.c.isRevealed?.()) {
                    advance(
                      pl,
                      make(x, pl, "19", () => eyeOffIcon(x.s.h.ownerDocument)),
                    );
                  } else {
                    advance(
                      pl,
                      make(x, pl, "20", () => eyeIcon(x.s.h.ownerDocument)),
                    );
                  }
                },
              );
            } else {
              hide(x, [["button", "reveal"]]);
            }
            if (slotted(x, "suffix")) {
              el(
                x,
                pl,
                "22",
                { m: ["span"], sl: ["suffix"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-input-group__suffix"]);
                },
                (pl: Place) => {
                  slot(x, pl, "suffix");
                },
              );
            } else {
            }
            if (slotted(x, "endAddon")) {
              el(
                x,
                pl,
                "25",
                { m: ["span"], sl: ["endAddon"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-input-group__addon"]);
                },
                (pl: Place) => {
                  slot(x, pl, "endAddon");
                },
              );
            } else {
            }
          },
        );
      } else {
        el(x, pl, "27", { m: ["input", "input", 1] }, (node: Element) => {
          w(
            x,
            node,
            x.c.getInputProps?.(),
            [
              "wui-input",
              x.c.isDisabled?.() ? "wui-input--disabled" : undefined,
              x.p("clearable") ||
              x.p("showCount") ||
              x.c.hasRevealToggle?.() ||
              slotted(x, "startAddon") ||
              slotted(x, "prefix") ||
              slotted(x, "suffix") ||
              slotted(x, "endAddon")
                ? "wui-input--with-addons"
                : undefined,
              ({ sm: "wui-input--sm", lg: "wui-input--lg" } as Record<string, string>)[
                String(x.p("size"))
              ],
              ({ bare: "wui-input--bare" } as Record<string, string>)[String(x.p("variant"))],
            ],
            {
              a: {
                value: x.c.getValue?.(),
                maxlength: x.p("maxLength"),
                readonly: x.p("readOnly"),
              },
              on: {
                input: (v: Event) =>
                  ch(x.s, x.n, "value", (v?.target as HTMLInputElement | null | undefined)?.value),
              },
              pc: 1,
              fa: 1,
            },
          );
          dom(node, { defaultValue: x.p("defaultValue") ?? "" });
          formReset(x, node, "27", () => x.c.setValue?.(x.p("defaultValue") ?? ""));
        });
        hide(x, [
          ["input", "input"],
          ["span", "count"],
          ["button", "clear"],
          ["button", "reveal"],
        ]);
      }
    },
    p: {
      type: [2],
      purpose: [2],
      defaultValue: [2, undefined, undefined, "value"],
      maxLength: [4],
      clearable: [1, false],
      showCount: [1, false],
      revealable: [1, false],
      id: [2],
      invalid: [1],
      disabled: [1],
      readOnly: [1, false],
      size: [2, "md"],
      variant: [2, "field"],
    },
    o: ["input", "input", 1],
    fw: ["input", "input"],
    rf: [
      ["input", ["input", "input"]],
      ["input", 0],
    ],
    b: [[checks, { c: { label: "Input", visible: "Input" }, f: 1 }]],
    sl: {
      startAddon: [["div", "group", 1]],
      prefix: [["div", "group", 1]],
      suffix: [["div", "group", 1]],
      endAddon: [["div", "group", 1]],
    },
    pe: [
      ["input", "input"],
      ["span", "count"],
      ["button", "clear"],
      ["button", "reveal"],
    ],
  },
  k: ["clear", "count", "group", "input", "reveal"],
  models: { value: [2, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createInputController({
      type: () => x.p("type"),
      purpose: () => x.p("purpose"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      maxLength: () => x.p("maxLength"),
      clearable: () => x.p("clearable"),
      showCount: () => x.p("showCount"),
      revealable: () => x.p("revealable"),
      id: () => x.p("id"),
      describedBy: () => attr(x, "aria-describedby"),
      invalid: () => x.p("invalid"),
      disabled: () => x.p("disabled"),
      readOnly: () => x.p("readOnly"),
      field: () => ctx(x, "wui-field"),
      onClear: () => clearInput(x.ref("input")),
      get onEnter() {
        return ls(x, "enter") ? (d?: unknown) => x.emit("enter", d) : undefined;
      },
      get onEscape() {
        return ls(x, "escape") ? (d?: unknown) => x.emit("escape", d) : undefined;
      },
      locale: () => locale(x.s.h),
      strings: () => inputStrings,
    } as never),
  cb: binding,
  h: hear,
  names: ["aria-describedby"],
};

/**
 * `<wui-input>`: Input, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiInputElement extends WuiElement<WuiInputEventMap> {
  static override readonly family: Family = family;

  /** The input's type. */
  declare type: string | undefined;

  /**
   * What the input is for, which sets its keyboard, Enter key and autofill defaults
   * (`INPUT_PURPOSES`): `"new-password"` for a password being chosen, `"one-time-code"`,
   * `"numeric"`…
   */
  declare purpose: InputPurpose | undefined;

  declare maxLength: number | undefined;

  /** Shows a clear button while the input has content. */
  declare clearable: boolean;

  /** Shows a character count. */
  declare showCount: boolean;

  /** A password input may show its text. */
  declare revealable: boolean;

  /** The owner's verdict on whether the input is invalid; without one, the field's. */
  declare invalid: boolean | undefined;

  /** The owner's say on whether the input is disabled; without one, the field's. */
  declare disabled: boolean | undefined;

  declare readOnly: boolean;

  /** @remarks Height, padding and typography scale of the input. */
  declare size: "sm" | "md" | "lg";

  /**
   * @remarks `bare` has no frame and no ground: the one field of a panel that is all about it. It
   * has no focus ring either: the panel around it is what shows that one is in it, as a dialog
   * that opens with it does.
   */
  declare variant: "field" | "bare";

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-input>`; safe to call more than once. */
export function defineInput(): void {
  define("wui-input", WuiInputElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-input": WuiInputElement;
  }
}
