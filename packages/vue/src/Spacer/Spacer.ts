// Generated from packages/core/src/blueprint/components/spacer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 8485268c3c0c14d8
import { semanticPart } from "@weiui/core";
import { defineComponent, h } from "vue";

/** Takes up the free space in a row or column. */
export const Spacer = defineComponent({
  name: "WuiSpacer",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    return () => {
      return h("div", {
        ...semanticPart("spacer", "root"),
        ...attrs,
        "aria-hidden": "true",
        class: ["wui-spacer", attrs.class],
      });
    };
  },
});
