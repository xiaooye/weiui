// Generated from packages/core/src/blueprint/components/button-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f27e02043f3f9558
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { createContext } from "../binding/context";

export const ButtonGroupContext = /* @__PURE__ */ createContext<{
  readonly size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon" | undefined;
}>("ButtonGroup");

/**
 * A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its
 * buttons take its size while they have none of their own.
 */
export const ButtonGroup = /* @__PURE__ */ defineComponent({
  name: "WuiButtonGroup",
  inheritAttrs: false,
  props: {
    /** Whether its buttons sit in a row or a column. */
    orientation: { type: String as PropType<"horizontal" | "vertical">, default: "horizontal" },
    /** `attached` joins the buttons; `spaced` keeps each one's corners, with a gap. */
    variant: { type: String as PropType<"attached" | "spaced">, default: "attached" },
    /** The size of each button that gives none of its own. */
    size: { type: String as PropType<"xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon"> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    ButtonGroupContext.provide(props);
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...semanticPart("button-group", "root"),
        ...{ role: "group", ...attrs },
        "data-orientation": props.orientation,
        "data-variant": props.variant,
        class: [
          "wui-button-group",
          props.orientation === "vertical" && "wui-button-group--vertical",
          props.variant === "spaced" && "wui-button-group--spaced",
          attrs.class,
        ],
      });
    };
  },
});
