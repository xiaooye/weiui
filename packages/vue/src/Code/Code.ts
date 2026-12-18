// Generated from packages/core/src/blueprint/components/code.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated be92d4e2e7897fc6
import { semanticPart } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, type VNode } from "vue";
import { without } from "../binding/part-props";

/** Code: inline, or as a block of its own. */
export const Code = /* @__PURE__ */ defineComponent({
  name: "WuiCode",
  inheritAttrs: false,
  props: {
    /** Inline in the text; off, a block (`pre`) of its own. */
    inline: { type: Boolean, default: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const code = ref<HTMLElement | null>(null);
    return () => {
      return props.inline
        ? h(
            "code",
            {
              ...semanticPart("code", "root"),
              ...attrs,
              ref: code,
              class: ["wui-code", attrs.class],
            },
            slots.default?.(),
          )
        : h(
            "pre",
            {
              ...semanticPart("code", "root"),
              style: attrs.style,
              class: ["wui-code-block", attrs.class],
            },
            h("code", { ...without(attrs, ["class", "style"]), ref: code }, slots.default?.()),
          );
    };
  },
});
