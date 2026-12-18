// Generated from packages/core/src/blueprint/components/spinner.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1f7d61e4e82c3f3f
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType } from "vue";
import { addStyle } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";

/** Says that something is in progress, and how it is named to a reader. */
export const Spinner = defineComponent({
  name: "WuiSpinner",
  inheritAttrs: false,
  props: {
    /** Its size. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** What a reader hears. Default: the strings table's `spinner.label`. */
    label: String,
    /** Its colour; `default` is the text's. */
    color: {
      type: String as PropType<"default" | "primary" | "success" | "warning" | "destructive">,
      default: "default",
    },
  },
  setup(props, { attrs }) {
    const env = useWeiUI();
    return () => {
      return h(
        "div",
        addStyle(
          {
            ...semanticPart("spinner", "root"),
            ...{ role: "status", ...attrs },
            "aria-label": props.label ?? env.strings("spinner")?.label,
            class: [
              "wui-spinner",
              !(props.color === "default") &&
                props.color !== undefined &&
                `wui-spinner--${props.color}`,
              attrs.class,
            ],
          },
          {
            width: props.size === "sm" ? "16px" : props.size === "lg" ? "32px" : "24px",
            height: props.size === "sm" ? "16px" : props.size === "lg" ? "32px" : "24px",
          },
        ),
        h("span", { class: "wui-sr-only" }, props.label ?? env.strings("spinner")?.label),
      );
    };
  },
});
