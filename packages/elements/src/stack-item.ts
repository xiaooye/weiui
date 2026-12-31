// Generated from packages/core/src/blueprint/components/stack-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c4ca0b11fee743f5
import {
  atBasis,
  atNumber,
  atSizes,
  atValue,
  type StackItemAt,
  type StackItemBasis,
  semanticPart,
} from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-stack-item>` and its parts dispatch. */
export interface WuiStackItemEventMap extends HTMLElementEventMap {}

/** StackItem's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "stack-item",
  root: {
    n: "StackItem",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("stack-item", "root", {} as never) },
            ["wui-stack__item"],
            {
              a: {
                "data-at": atSizes(x.p("at") as never),
                "data-basis": x.p("basis"),
                "data-align-self": x.p("alignSelf"),
              },
              s: {
                "flex-grow": atNumber(
                  x.p("at") as never,
                  "grow" as never,
                  x.p("grow") as never,
                  "0" as never,
                ),
                "flex-shrink": atNumber(
                  x.p("at") as never,
                  "shrink" as never,
                  x.p("shrink") as never,
                  "1" as never,
                ),
                "flex-basis": atBasis(x.p("at") as never, x.p("basis") as never),
                "align-self": atValue(
                  x.p("at") as never,
                  "alignSelf" as never,
                  x.p("alignSelf") as never,
                  "auto" as never,
                ),
              },
            },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { grow: [4], shrink: [4], basis: [22], alignSelf: [2], at: [16] },
    sl: { default: [["div", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-stack-item>`: StackItem, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiStackItemElement extends WuiElement<WuiStackItemEventMap> {
  static override readonly family: Family = family;

  /**
   * The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items at
   * 0 takes all of it). Unset: 0.
   */
  declare grow: number | undefined;

  /**
   * How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0`
   * keeps its size). Unset: 1.
   */
  declare shrink: number | undefined;

  /**
   * Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own
   * size), `content`, `max-content`, `min-content`, `fit-content`, a step of the spacing scale
   * (`--wui-spacing-<step>`; `0` for none), or any CSS size (`20rem`). Unset: `auto`.
   */
  declare basis: StackItemBasis | undefined;

  /**
   * Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset:
   * `auto` (the stack's).
   */
  declare alignSelf:
    | "auto"
    | "normal"
    | "stretch"
    | "start"
    | "end"
    | "center"
    | "self-start"
    | "self-end"
    | "flex-start"
    | "flex-end"
    | "baseline"
    | "first baseline"
    | "last baseline"
    | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * all of its props.
   */
  declare at: StackItemAt | undefined;
}

/** Registers `<wui-stack-item>`; safe to call more than once. */
export function defineStackItem(): void {
  define("wui-stack-item", WuiStackItemElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-stack-item": WuiStackItemElement;
  }
}
