// Generated from packages/core/src/blueprint/components/list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 26ac665d1b0615ac
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { createContext } from "../binding/context";

export const ListContext = /* @__PURE__ */ createContext<{
  readonly density: "dense" | "comfortable" | "relaxed";
}>("List");

/** Items one above another, their ends lined up, a thin line between rows. Give it a name. */
export const List = /* @__PURE__ */ defineComponent({
  name: "WuiList",
  inheritAttrs: false,
  props: {
    /**
     * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
     * beside two lines, `relaxed` for longer text beside a picture, level with its top.
     */
    density: {
      type: String as PropType<"dense" | "comfortable" | "relaxed">,
      default: "comfortable",
    },
    /** What the items are, for a screen reader. */
    label: String,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    ListContext.provide(props);
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...semanticPart("list", "root"),
        role: "list",
        "aria-label": props.label,
        ...attrs,
        class: ["wui-list", attrs.class],
      });
    };
  },
});
