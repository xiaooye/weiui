// Generated from packages/core/src/blueprint/components/divider.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 248300575923e740
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType } from "vue";

/** A rule between two pieces of content. */
export const Divider = /* @__PURE__ */ defineComponent({
  name: "WuiDivider",
  inheritAttrs: false,
  props: {
    /** The axis it is drawn along. */
    orientation: { type: String as PropType<"horizontal" | "vertical">, default: "horizontal" },
  },
  setup(props, { attrs }) {
    return () => {
      return h("hr", {
        ...semanticPart("divider", "root"),
        ...attrs,
        "aria-orientation": props.orientation,
        class: [
          "wui-divider",
          props.orientation === "vertical" && "wui-divider--vertical",
          attrs.class,
        ],
      });
    };
  },
});
