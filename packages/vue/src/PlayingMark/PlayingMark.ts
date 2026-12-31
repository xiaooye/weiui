// Generated from packages/core/src/blueprint/components/playing-mark.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 2e53767b6c9aa003
import { semanticPart } from "@weiui/core";
import { defineComponent, h } from "vue";

/**
 * Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it
 * is on says so with its `current`.
 */
export const PlayingMark = /* @__PURE__ */ defineComponent({
  name: "WuiPlayingMark",
  inheritAttrs: false,
  props: {
    /** Whether it stands still. */
    paused: Boolean,
  },
  setup(props, { attrs }) {
    return () => {
      return h(
        "span",
        {
          ...semanticPart("playing-mark", "root"),
          ...attrs,
          "data-paused": props.paused ? "" : undefined,
          "aria-hidden": "true",
          class: ["wui-playing-mark", attrs.class],
        },
        [h("span", null), h("span", null), h("span", null)],
      );
    };
  },
});
