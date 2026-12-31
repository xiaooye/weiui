// Generated from packages/core/src/blueprint/components/collapse.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 7209893a12aeb767
import { semanticPart } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, type VNode } from "vue";
import { onRise } from "../binding/when";

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export const Collapse = /* @__PURE__ */ defineComponent({
  name: "WuiCollapse",
  inheritAttrs: false,
  props: {
    /** Whether what it holds shows. */
    open: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const localOpened = ref(props.open);
    onRise(
      () => props.open,
      () => {
        localOpened.value = true;
      },
    );
    return () => {
      return h(
        "div",
        {
          ...semanticPart("collapse", "root", { state: props.open ? "open" : "closed" }),
          ...attrs,
          inert: !props.open,
          class: ["wui-collapse", attrs.class],
        },
        h("div", { class: "wui-collapse__content" }, [
          props.open || localOpened.value ? slots.default?.() : null,
        ]),
      );
    };
  },
});
