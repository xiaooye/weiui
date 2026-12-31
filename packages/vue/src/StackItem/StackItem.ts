// Generated from packages/core/src/blueprint/components/stack-item.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 4d75e5846800585d
import {
  atBasis,
  atNumber,
  atSizes,
  atValue,
  type StackItemAt,
  type StackItemBasis,
  semanticPart,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** One item of a stack, with its own flex properties. */
export const StackItem = /* @__PURE__ */ defineComponent({
  name: "WuiStackItem",
  inheritAttrs: false,
  props: {
    /**
     * The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items
     * at 0 takes all of it). Unset: 0.
     */
    grow: Number,
    /**
     * How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0`
     * keeps its size). Unset: 1.
     */
    shrink: Number,
    /**
     * Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own
     * size), `content`, `max-content`, `min-content`, `fit-content`, a step of the spacing scale
     * (`--wui-spacing-<step>`; `0` for none), or any CSS size (`20rem`). Unset: `auto`.
     */
    basis: { type: [Number, Object, String] as PropType<StackItemBasis> },
    /**
     * Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset:
     * `auto` (the stack's).
     */
    alignSelf: {
      type: String as PropType<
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
      >,
    },
    /**
     * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
     * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
     * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
     * leaves unset comes from the next smaller one, then from the component's own props. It may
     * set all of its props.
     */
    at: { type: Object as PropType<StackItemAt> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))(
        addStyle(
          {
            ...semanticPart("stack-item", "root"),
            ...attrs,
            "data-at": atSizes(props.at),
            "data-basis": props.basis,
            "data-align-self": props.alignSelf,
            class: ["wui-stack__item", attrs.class],
          },
          {
            "flex-grow": atNumber(props.at, "grow", props.grow, "0"),
            "flex-shrink": atNumber(props.at, "shrink", props.shrink, "1"),
            "flex-basis": atBasis(props.at, props.basis),
            "align-self": atValue(props.at, "alignSelf", props.alignSelf, "auto"),
          },
        ),
      );
    };
  },
});
