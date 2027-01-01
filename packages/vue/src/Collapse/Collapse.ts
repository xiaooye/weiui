// Generated from packages/core/src/blueprint/components/collapse.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated bc8609ffcd20494e
import { afterExit, semanticPart, settleCollapse } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, type VNode } from "vue";
import { useSync } from "../binding/page";
import { onRise, whileOn } from "../binding/when";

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
     * Takes it off the page once it has closed, itself and what it holds: a Stack keeps no gap
     * for it then. Default: it stays, with its state.
     */
    discard: Boolean,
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
    const localDrawn = ref(false);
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
    whileOn(
      () => true,
      () => (localDrawn.value = true),
    );
    whileOn(
      () => props.discard && localOpened.value && !props.open,
      () =>
        afterExit(element.value, () => {
          localOpened.value = false;
        }),
    );
    return () => {
      if (!(!props.discard || props.open || localOpened.value)) return null;
      return h(
        "div",
        {
          ...semanticPart("collapse", "root", { state: props.open ? "open" : "closed" }),
          ...attrs,
          inert: props.open ? undefined : true,
          "data-drawn": localDrawn.value ? "" : undefined,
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
