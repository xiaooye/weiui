// Generated from packages/core/src/blueprint/components/progress-bar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 4cffe5cf05edfdf7
import { progressBarStrings, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { addStyle } from "../binding/part-props";

/** How far along a task is, or that it is under way. */
export const ProgressBar = /* @__PURE__ */ defineComponent({
  name: "WuiProgressBar",
  inheritAttrs: false,
  props: {
    /** How far along it is. */
    value: { type: Number, default: 0 },
    /** The value when it is done. */
    max: { type: Number, default: 100 },
    /** Its height. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** Its colour. */
    color: {
      type: String as PropType<"primary" | "success" | "destructive" | "warning">,
      default: "primary",
    },
    /** Under way, how far unknown. */
    indeterminate: Boolean,
    /** What a reader hears it named. Default: the strings table's. */
    label: String,
    /** Shows the percent ("42%") over the bar. */
    showLabel: Boolean,
  },
  setup(props, { attrs }) {
    const env = useConfig();
    return () => {
      return h(
        "div",
        {
          ...semanticPart("progress-bar", "root"),
          ...{ role: "progressbar", ...attrs },
          "aria-valuenow": props.indeterminate ? undefined : props.value,
          "aria-valuemin": 0,
          "aria-valuemax": props.max,
          "aria-label": props.label ?? stringsOf(env, "progressBar", progressBarStrings)?.label,
          class: [
            "wui-progress",
            !(props.size === "md") && props.size !== undefined && `wui-progress--${props.size}`,
            !(props.color === "primary") &&
              props.color !== undefined &&
              `wui-progress--${props.color}`,
            props.indeterminate && "wui-progress--indeterminate",
            props.showLabel && !props.indeterminate && "wui-progress--with-label",
            attrs.class,
          ],
        },
        [
          h(
            "div",
            addStyle(
              { class: "wui-progress__bar" },
              {
                "inline-size": props.indeterminate
                  ? undefined
                  : Math.min(100, Math.max(0, (props.value / props.max) * 100)) === undefined
                    ? undefined
                    : `${Math.min(100, Math.max(0, (props.value / props.max) * 100))}%`,
              },
            ),
          ),
          props.showLabel && !props.indeterminate
            ? h(
                "span",
                { "aria-hidden": "true", class: "wui-progress__label" },
                Math.round(Math.min(100, Math.max(0, (props.value / props.max) * 100))) ===
                  undefined
                  ? undefined
                  : `${Math.round(Math.min(100, Math.max(0, (props.value / props.max) * 100)))}%`,
              )
            : null,
        ],
      );
    };
  },
});
