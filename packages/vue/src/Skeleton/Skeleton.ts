// Generated from packages/core/src/blueprint/components/skeleton.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated a6a115416aa2b9cd
import { cssLength, semanticPart } from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, type SlotsType, type VNode } from "vue";
import { addStyle } from "../binding/part-props";

/**
 * Where content is still loading: one block, or `count` of them; its content once `visible` is
 * off.
 */
export const Skeleton = /* @__PURE__ */ defineComponent({
  name: "WuiSkeleton",
  inheritAttrs: false,
  props: {
    /** Its shape. */
    variant: { type: String as PropType<"text" | "circle" | "rect">, default: "rect" },
    /** Shown while on; the content stands in its place once it is off. */
    visible: { type: Boolean, default: true },
    /** Its inline size: any CSS length, or a number of pixels. */
    width: { type: [Number, String] as PropType<string | number> },
    /** Its block size: any CSS length, or a number of pixels. */
    height: { type: [Number, String] as PropType<string | number> },
    /** How many blocks, one above another. */
    count: { type: Number, default: 1 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return !props.visible
        ? slots.default?.()
        : Array.from({ length: props.count }, (_, at) => at + 1).map((line) =>
            h(Fragment, { key: line }, [
              h(
                "div",
                addStyle(
                  {
                    ...semanticPart("skeleton", "root"),
                    ...attrs,
                    "aria-hidden": "true",
                    class: [
                      "wui-skeleton",
                      props.variant === "text" && "wui-skeleton--text",
                      props.variant === "circle" && "wui-skeleton--circle",
                      attrs.class,
                    ],
                  },
                  { "inline-size": cssLength(props.width), "block-size": cssLength(props.height) },
                ),
              ),
            ]),
          );
    };
  },
});
