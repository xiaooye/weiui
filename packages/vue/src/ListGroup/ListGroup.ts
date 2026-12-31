// Generated from packages/core/src/blueprint/components/list-group.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1799076bd5bcf7ae
import { arriveAt, createListGroupController, type ListGroupController } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const ListGroupContext =
  /* @__PURE__ */ createContext<BindingOf<ListGroupController>>("ListGroup");

/**
 * Items that belong together, under a name, on one raised surface: the settings of one thing,
 * each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an
 * AppShellPane, a surface already, it draws none.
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
    /**
     * The reader came for this group, from a link or a list of them: it is scrolled to the top of
     * the view and its label marked for a moment, each time this turns true.
     */
    arrived: Boolean,
    /**
     * What is said of them, under the items: what the settings do. The `description` slot can
     * stand in for it.
     */
    description: String,
  },
  slots: Object as SlotsType<{
    label?: () => VNode[];
    default?: () => VNode[];
    description?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const generatedId = useId();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createListGroupController({
        described: () => slots.description !== undefined || props.description !== undefined,
        id: props.id ?? generatedId,
        labelled: () => slots.label !== undefined || props.label !== undefined,
      }),
    );
    ListGroupContext.provide(binding);
    whileOn(
      () => props.arrived,
      () => arriveAt(element.value, "start"),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-list-group", attrs.class],
        },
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
          slots.description !== undefined || props.description !== undefined
            ? h(
                "div",
                {
                  ...partProps(controller.getDescriptionProps()),
                  class: "wui-list-group__description",
                },
                slots.description?.() ?? props.description,
              )
            : null,
        ],
      );
    };
  },
});
