// Generated from packages/core/src/blueprint/components/list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1f7ec2b9734313ac
import { holdOrder, lastMove, listStrings, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useListens } from "../binding/part-props";
import { whileOn } from "../binding/when";

export const ListContext = /* @__PURE__ */ createContext<{
  readonly density: "dense" | "comfortable" | "relaxed";
}>("List");

/**
 * Items one above another, their ends lined up, a thin line between rows. Give it a name. With
 * `onReorder` a reader moves an item by its `handle`, with a finger, a mouse or the arrow keys:
 * it is told `from` and `to`, and you put your data in that order.
 */
export const List = /* @__PURE__ */ defineComponent({
  name: "WuiList",
  inheritAttrs: false,
  props: {
    /**
     * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
     * beside two lines, `relaxed` for longer text beside a picture, level with its top.
     */
    density: {
      type: String as PropType<"dense" | "comfortable" | "relaxed">,
      default: "comfortable",
    },
    /** What the items are, for a screen reader. */
    label: String,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { reorder: (_detail: ReturnType<typeof lastMove>) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const element = ref<HTMLElement | null>(null);
    ListContext.provide(props);
    whileOn(
      () => listens("reorder"),
      () =>
        holdOrder(
          element.value,
          () => emit("reorder", lastMove(element.value)),
          stringsOf(env, "list", listStrings).moved,
        ),
    );
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...semanticPart("list", "root"),
        role: "list",
        "aria-label": props.label,
        ...attrs,
        ref: element,
        class: ["wui-list", attrs.class],
      });
    };
  },
});
