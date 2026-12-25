// Generated from packages/core/src/blueprint/components/list-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e1f470208dbd8d83
import { createListGroupController, type ListGroupController } from "@weiui/core";
import { defineComponent, h, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ListGroupContext =
  /* @__PURE__ */ createContext<BindingOf<ListGroupController>>("ListGroup");

/**
 * Items that belong together, under a name, on one raised surface. In an AppShellPane, a surface
 * already, it draws none.
 */
export const ListGroup = /* @__PURE__ */ defineComponent({
  name: "WuiListGroup",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The name over the items, theirs for a screen reader too; the `label` slot can stand in for
     * it (a Heading).
     */
    label: String,
  },
  slots: Object as SlotsType<{ label?: () => VNode[]; default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const generatedId = useId();
    const binding = bindController(() =>
      createListGroupController({
        id: props.id ?? generatedId,
        labelled: () => slots.label !== undefined || props.label !== undefined,
      }),
    );
    ListGroupContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-list-group", attrs.class] },
        [
          slots.label !== undefined || props.label !== undefined
            ? h(
                "div",
                { ...partProps(controller.getLabelProps()), class: "wui-list-group__label" },
                slots.label?.() ?? props.label,
              )
            : null,
          h(
            "div",
            { ...partProps(controller.getItemsProps()), class: "wui-list-group__items" },
            slots.default?.(),
          ),
        ],
      );
    };
  },
});
