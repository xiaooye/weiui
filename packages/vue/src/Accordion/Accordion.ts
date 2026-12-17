import { type AccordionController, createAccordionController } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

const AccordionContext = createContext<CoreBinding<AccordionController>>("Accordion");
const ItemContext = createContext<{ readonly value: string; readonly disabled: boolean }>(
  "AccordionItem",
);

export const Accordion = defineComponent({
  name: "WuiAccordion",
  inheritAttrs: false,
  props: {
    /** One item open at a time, or many. */
    type: { type: String as PropType<"single" | "multiple">, default: "single" },
    /** The open items (`v-model`), when the owner holds them. */
    modelValue: { type: Array as PropType<string[]>, default: undefined },
    /** The items open at first, when the accordion holds its own state. */
    defaultValue: { type: Array as PropType<string[]>, default: () => [] },
    /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: { "update:modelValue": (_value: string[]) => true },
  slots: Object as SlotsType<{ default?: (state: { value: string[] }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createAccordionController({
        id: props.id ?? generatedId,
        type: () => props.type,
        defaultValue: props.defaultValue,
        value: () => props.modelValue,
        onValueChange: (value) => emit("update:modelValue", [...value]),
        // Closed panels stay rendered and inert: the stylesheet collapses them, animated.
        closedContent: "inert",
      }),
    );
    AccordionContext.provide(binding);
    return () => {
      const controller = binding.read();
      const value = props.modelValue ?? [...binding.state.value.expanded];
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-accordion", attrs.class] },
        slots.default?.({ value }),
      );
    };
  },
});

export const AccordionItem = defineComponent({
  name: "WuiAccordionItem",
  inheritAttrs: false,
  props: {
    /** The item's value, unique in its accordion. */
    value: { type: String, required: true },
    /** Out of reach: its header is disabled, and the arrow keys pass over it. */
    disabled: Boolean,
  },
  slots: Object as SlotsType<{ default?: (state: { open: boolean }) => VNode[] }>,
  setup(props, { attrs, slots }) {
    const { read } = AccordionContext.use("AccordionItem");
    ItemContext.provide(props);
    return () => {
      const controller = read();
      return h(
        "div",
        {
          ...partProps(controller.getItemProps(props.value, props.disabled), attrs),
          class: ["wui-accordion__item", attrs.class],
        },
        slots.default?.({ open: controller.isExpanded(props.value) }),
      );
    };
  },
});

export const AccordionTrigger = defineComponent({
  name: "WuiAccordionTrigger",
  inheritAttrs: false,
  props: {
    /** Overrides the item's own `disabled`. */
    disabled: { type: Boolean, default: undefined },
    /** The level of the heading around the header's button. */
    headingLevel: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  setup(props, { attrs, slots }) {
    const { read } = AccordionContext.use("AccordionTrigger");
    const item = ItemContext.use("AccordionTrigger");
    return () => {
      const dom = read().getTriggerProps(item.value, props.disabled ?? item.disabled);
      return h(`h${props.headingLevel}`, null, [
        h("button", { ...partProps(dom, attrs), class: ["wui-accordion__trigger", attrs.class] }, [
          slots.default?.(),
          h("span", { class: "wui-accordion__icon", "aria-hidden": "true" }, "▾"),
        ]),
      ]);
    };
  },
});

export const AccordionContent = defineComponent({
  name: "WuiAccordionContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = AccordionContext.use("AccordionContent");
    const item = ItemContext.use("AccordionContent");
    return () =>
      h(
        "div",
        {
          ...partProps(read().getContentProps(item.value), attrs),
          class: ["wui-accordion__content", attrs.class],
        },
        h("div", { class: "wui-accordion__content-inner" }, slots.default?.()),
      );
  },
});
