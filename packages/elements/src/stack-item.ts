// Generated from packages/core/src/blueprint/components/stack-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 2f4ed1a8591f51f2
import { atNumber, atSizes, atValue, type StackItemAt } from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** StackItem's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "stack-item",
  k: [],
  p: { grow: [4], shrink: [4], basis: [6], alignSelf: [2], at: [16] },
  r: (node: HTMLElement, host: WuiStackItemElement) => {
    put(
      node,
      ["wui-stack__item"],
      {
        "data-wui-component": "stack-item",
        "data-part": "root",
        "data-at": atSizes(host.at),
        "data-basis": host.basis,
        "data-align-self": host.alignSelf,
      },
      {},
      {
        "flex-grow": atNumber(host.at, "grow", host.grow, "0"),
        "flex-shrink": atNumber(host.at, "shrink", host.shrink, "1"),
        "flex-basis": atValue(host.at, "basis", host.basis, "auto"),
        "align-self": atValue(host.at, "alignSelf", host.alignSelf, "auto"),
      },
    );
  },
};

/**
 * `<wui-stack-item>`: StackItem. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiStackItemElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items at
   * 0 takes all of it). Unset: 0. The `grow` attribute.
   */
  declare grow: number | undefined;

  /**
   * How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0`
   * keeps its size). Unset: 1. The `shrink` attribute.
   */
  declare shrink: number | undefined;

  /**
   * Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own
   * size), `content`, `max-content`, `min-content`, `fit-content`, or a step of the spacing scale
   * (`--wui-spacing-<step>`; `0` for none). Unset: `auto`. The `basis` attribute.
   */
  declare basis:
    | "auto"
    | "content"
    | "max-content"
    | "min-content"
    | "fit-content"
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset:
   * `auto` (the stack's). The `align-self` attribute.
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
   * all of its props, and `basis` to any CSS size (`"20rem"`). The `at` attribute, as JSON.
   */
  declare at: StackItemAt | undefined;
}

/** Registers `<wui-stack-item>`; safe to call more than once. */
export function defineStackItem(): void {
  defineVisual("wui-stack-item", WuiStackItemElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-stack-item": WuiStackItemElement;
  }
}
