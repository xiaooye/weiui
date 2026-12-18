// Generated from packages/core/src/blueprint/components/label.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 3891f31d91744028
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";

/** A control's visible label. */
export const Label = /* @__PURE__ */ defineComponent({
  name: "WuiLabel",
  inheritAttrs: false,
  props: {
    /** Shows a required mark ("*") after the text. */
    required: Boolean,
    /** Its size. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** Dims it, for a disabled control. */
    disabled: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        "label",
        {
          ...semanticPart("label", "root"),
          ...attrs,
          "data-disabled": props.disabled ? "" : undefined,
          class: [
            "wui-label",
            !(props.size === "md") && props.size !== undefined && `wui-label--${props.size}`,
            props.disabled && "wui-label--disabled",
            attrs.class,
          ],
        },
        [
          slots.default?.(),
          props.required
            ? h("span", { "aria-hidden": "true", class: "wui-label__required" }, "*")
            : null,
        ],
      );
    };
  },
});
