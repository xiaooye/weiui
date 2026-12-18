// Generated from packages/core/src/blueprint/components/stepper.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 707e873ccfc90e96
import {
  createStepperController,
  type StepperController,
  type StepperOrientation,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps, useListens } from "../binding/part-props";
import { asChild, createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const StepContext = createContext<BindingOf<StepperController>>("Step");

/** A Step's place among Stepper's Step parts. */
const StepPlaces = createItemIndex("Stepper");

/** A StepSeparator's place among Stepper's StepSeparator parts. */
const StepSeparatorPlaces = createItemIndex("Stepper");

export const Stepper = defineComponent({
  name: "WuiStepper",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's activeStep, while it holds one: shown as given, and changes are only reported.
     * `v-model:activeStep`.
     */
    activeStep: Number,
    /** The activeStep at first, while it holds its own state. */
    defaultActiveStep: { type: Number, default: 0 },
    orientation: { type: String as PropType<StepperOrientation>, default: "horizontal" },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:activeStep": (_value: number) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const generatedId = useId();
    const binding = bindController(() =>
      createStepperController({
        id: props.id ?? generatedId,
        activeStep: () => props.activeStep,
        defaultActiveStep: props.defaultActiveStep,
        onActiveStepChange: (value) => emit("update:activeStep", value),
        orientation: () => props.orientation,
        clickable: () => listens("update:activeStep"),
      }),
    );
    StepContext.provide(binding);
    return () => {
      const controller = binding.read();
      const { nodes: nodes0 } = StepPlaces.number(slots.default?.(), [Step]);
      const { nodes } = StepSeparatorPlaces.number(nodes0, [StepSeparator]);
      return props.asChild
        ? asChild(nodes, {
            ...partProps(controller.getRootProps(), attrs),
            class: [
              "wui-stepper",
              props.orientation === "vertical" && "wui-stepper--vertical",
              attrs.class,
            ],
          })
        : h(
            "div",
            {
              ...partProps(controller.getRootProps(), attrs),
              class: [
                "wui-stepper",
                props.orientation === "vertical" && "wui-stepper--vertical",
                attrs.class,
              ],
            },
            nodes,
          );
    };
  },
});

/** One step: its indicator (its number, a check once completed), its label. */
export const Step = defineComponent({
  name: "WuiStep",
  inheritAttrs: false,
  props: {
    /** Its place (0-based); without one, its place among the stepper's steps. */
    index: Number,
    /** Its label; the `label` slot can stand in for it. */
    label: String,
    /** Secondary text below the label; the `description` slot can stand in for it. */
    description: String,
    /** In error: an error mark instead of its number. */
    error: Boolean,
  },
  slots: Object as SlotsType<{
    errorIcon?: () => VNode[];
    completedIcon?: () => VNode[];
    icon?: () => VNode[];
    label?: () => VNode[];
    description?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = StepContext.use("Step");
    const index = StepPlaces.use("Step");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getStepProps(props.index ?? index(), props.error), attrs),
          class: ["wui-step", attrs.class],
        },
        [
          h("div", { class: "wui-step__indicator" }, [
            props.error
              ? (slots.errorIcon?.() ?? "!")
              : [
                  controller.getStepState(props.index ?? index(), props.error)?.completed
                    ? (slots.completedIcon?.() ?? "✓")
                    : (slots.icon?.() ?? (props.index ?? index()) + 1),
                ],
          ]),
          h("div", null, [
            h("div", { class: "wui-step__label" }, slots.label?.() ?? props.label),
            props.description || slots.description !== undefined
              ? h(
                  "div",
                  { class: "wui-step__description" },
                  slots.description?.() ?? props.description,
                )
              : null,
          ]),
          slots.default?.(),
        ],
      );
    };
  },
});

/** The line from one step to the next: completed once the stepper is past it. */
export const StepSeparator = defineComponent({
  name: "WuiStepSeparator",
  inheritAttrs: false,
  props: {
    /** The step it follows (0-based); without one, its place among the stepper's separators. */
    index: Number,
  },
  setup(props, { attrs }) {
    const root = StepContext.use("StepSeparator");
    const index = StepSeparatorPlaces.use("StepSeparator");
    return () => {
      const controller = root.read();
      return h("div", {
        ...partProps(controller.getSeparatorProps(props.index ?? index()), attrs),
        class: ["wui-step__separator", attrs.class],
      });
    };
  },
});
