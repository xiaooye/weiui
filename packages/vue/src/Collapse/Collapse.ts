// Generated from packages/core/src/blueprint/components/collapse.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 5e17bf62be317107
import { semanticPart, settleCollapse } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, type VNode } from "vue";
import { useSync } from "../binding/page";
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
    /**
     * The tallest content it moves for, in pixels: taller, it opens and closes at once, since
     * more of the page would move than an eye can follow.
     */
    maxAnimated: { type: Number, default: 240 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const element = ref<HTMLElement | null>(null);
    const localOpened = ref(props.open);
    useSync(
      () => props.open,
      () => settleCollapse(element.value, props.maxAnimated),
    );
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
          ref: element,
          class: ["wui-collapse", attrs.class],
        },
        h("div", { class: "wui-collapse__content" }, [
          props.open || localOpened.value ? slots.default?.() : null,
        ]),
      );
    };
  },
});
