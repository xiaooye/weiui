// Generated from packages/core/src/blueprint/components/stack-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 3fca8385ec91c340
import type { StackItemAt } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** One item of a stack, with its own flex properties. */
export interface StackItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "grow" | "shrink" | "basis" | "alignSelf" | "at" | "child"
  > {
  /**
   * The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items at
   * 0 takes all of it). Unset: 0.
   */
  grow?: number;
  /**
   * How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0`
   * keeps its size). Unset: 1.
   */
  shrink?: number;
  /**
   * Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own
   * size), `content`, `max-content`, `min-content`, `fit-content`, or a step of the spacing scale
   * (`--wui-spacing-<step>`; `0` for none). Unset: `auto`.
   */
  basis?:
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
    | 24;
  /**
   * Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset:
   * `auto` (the stack's).
   */
  alignSelf?:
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
    | "last baseline";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * all of its props, and `basis` to any CSS size (`"20rem"`).
   */
  at?: StackItemAt;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
