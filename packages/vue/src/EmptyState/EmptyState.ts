// Generated from packages/core/src/blueprint/components/empty-state.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 86d726cccac4fab5
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";

/**
 * What a view shows while it has nothing in it: a title, a description, and what to do next (the
 * `action` slot); an `icon` and an `illustration` slot above.
 */
export const EmptyState = /* @__PURE__ */ defineComponent({
  name: "WuiEmptyState",
  inheritAttrs: false,
  props: {
    /** Its heading. */
    title: { type: String, required: true },
    /** Text under the title. */
    description: String,
    /** Its scale. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** Whether the pieces stack or sit side by side. */
    orientation: { type: String as PropType<"vertical" | "horizontal">, default: "vertical" },
  },
  slots: Object as SlotsType<{
    illustration?: () => VNode[];
    icon?: () => VNode[];
    action?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        "div",
        {
          ...semanticPart("empty-state", "root"),
          ...attrs,
          class: [
            "wui-empty-state",
            !(props.size === "md") && props.size !== undefined && `wui-empty-state--${props.size}`,
            props.orientation === "horizontal" && "wui-empty-state--horizontal",
            attrs.class,
          ],
        },
        [
          slots.illustration !== undefined
            ? h("div", { class: "wui-empty-state__illustration" }, slots.illustration?.())
            : null,
          slots.icon !== undefined
            ? h("div", { class: "wui-empty-state__icon" }, slots.icon?.())
            : null,
          h("div", { class: "wui-empty-state__body" }, [
            h("h3", { class: "wui-empty-state__title" }, props.title),
            props.description !== undefined
              ? h("p", { class: "wui-empty-state__description" }, props.description)
              : null,
            slots.action !== undefined
              ? h("div", { class: "wui-empty-state__action" }, slots.action?.())
              : null,
          ]),
        ],
      );
    };
  },
});
