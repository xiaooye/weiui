// Generated from packages/core/src/blueprint/components/accordion.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9d212b962e8f9690
import {
  type AccordionController,
  type AccordionType,
  createAccordionController,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const AccordionContext =
  /* @__PURE__ */ createContext<BindingOf<AccordionController>>("Accordion");

const AccordionItemContext = /* @__PURE__ */ createContext<{
  readonly value: string;
  readonly disabled: boolean;
}>("AccordionItem");

export const Accordion = /* @__PURE__ */ defineComponent({
  name: "WuiAccordion",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** How many items may be open at once. */
    type: { type: String as PropType<AccordionType>, default: "single" },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: Array as PropType<readonly string[]> },
    /** The value at first, while it holds its own state. */
    defaultValue: { type: Array as PropType<readonly string[]> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:modelValue": (_value: readonly string[]) => true },
  slots: Object as SlotsType<{ default?: (scope: { value: readonly string[] }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    ownerHeld("Accordion", props, ["modelValue"]);
    const binding = bindController(() =>
      createAccordionController({
        id: props.id ?? generatedId,
        type: () => props.type,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", [...value]),
        closedContent: "inert",
      }),
    );
    AccordionContext.provide(binding);
    return () => {
      const controller = binding.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(
              slots.default?.({ value: props.modelValue ?? [...binding.state.value.expanded] }),
              ownProps,
            )
          : h(
              "div",
              ownProps,
              slots.default?.({ value: props.modelValue ?? [...binding.state.value.expanded] }),
            ))({
        ...partProps(controller.getRootProps(), attrs),
        class: ["wui-accordion", attrs.class],
      });
    };
  },
});

export const AccordionItem = /* @__PURE__ */ defineComponent({
  name: "WuiAccordionItem",
  inheritAttrs: false,
  props: {
    /** The item's value, unique in its accordion. */
    value: { type: String, required: true },
    /** Out of reach: its header is disabled, and the arrow keys pass over it. */
    disabled: Boolean,
    /**
     * Opens or closes the item as it is given or changes, as a press on its header would: the
     * accordion's value follows, and its owner hears of it.
     */
    open: { type: Boolean, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: (scope: { open: boolean }) => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = AccordionContext.use("AccordionItem");
    uniqueValue(root, "Accordion", "AccordionItem", () => props.value);
    AccordionItemContext.provide(props);
    useSync(
      () => [props.value, props.open] as const,
      (value) => root.controller.setItemOpen(...value),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.({ open: controller.isExpanded(props.value) }), ownProps)
          : h("div", ownProps, slots.default?.({ open: controller.isExpanded(props.value) })))({
        ...partProps(controller.getItemProps(props.value, props.disabled), attrs),
        class: ["wui-accordion__item", attrs.class],
      });
    };
  },
});

export const AccordionTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiAccordionTrigger",
  inheritAttrs: false,
  props: {
    /** Overrides the item's own `disabled`. */
    disabled: { type: Boolean, default: undefined },
    /** The level of the heading around the header's button. */
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = AccordionContext.use("AccordionTrigger");
    const accordionItem = AccordionItemContext.use("AccordionTrigger");
    return () => {
      const controller = root.read();
      return h(
        `h${props.headingLevel}`,
        null,
        h(
          "button",
          {
            ...partProps(
              controller.getTriggerProps(
                accordionItem.value,
                props.disabled ?? accordionItem.disabled,
              ),
              attrs,
            ),
            ...diagnosed({ name: "AccordionTrigger", visible: "AccordionTrigger" }),
            class: ["wui-accordion__trigger", attrs.class],
          },
          [
            slots.default?.(),
            h(
              "span",
              { "aria-hidden": "true", class: "wui-accordion__icon" },
              glyph("chevron-down"),
            ),
          ],
        ),
      );
    };
  },
});

export const AccordionContent = /* @__PURE__ */ defineComponent({
  name: "WuiAccordionContent",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = AccordionContext.use("AccordionContent");
    const accordionItem = AccordionItemContext.use("AccordionContent");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getContentProps(accordionItem.value), attrs),
          class: ["wui-accordion__content", attrs.class],
        },
        h("div", { class: "wui-accordion__content-inner" }, slots.default?.()),
      );
    };
  },
});
