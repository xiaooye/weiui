// Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 89d706c53313745b
import { createReasoningController, type ReasoningController } from "@weiui/core/ai";
import { defineComponent, h, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { whileActive } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ReasoningContext =
  /* @__PURE__ */ createContext<BindingOf<ReasoningController>>("Reasoning");

export const Reasoning = /* @__PURE__ */ defineComponent({
  name: "WuiReasoning",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** Whether the model is still thinking. */
    streaming: { type: Boolean, default: false },
    /** When it started, in epoch milliseconds: the elapsed count starts there. */
    startedAt: Number,
    /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
    duration: Number,
    /** Whether the provider withheld some of it. */
    redacted: { type: Boolean, default: false },
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: { type: Boolean, default: false },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("Reasoning", props, ["open"]);
    const binding = bindController(() =>
      createReasoningController({
        id: props.id ?? generatedId,
        streaming: () => props.streaming,
        startedAt: () => props.startedAt,
        duration: () => props.duration,
        redacted: () => props.redacted,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    ReasoningContext.provide(binding);
    whileActive(
      () => props.streaming,
      () => {
        binding.controller.start();
        return () => binding.controller.stop();
      },
    );
    return () => {
      const controller = binding.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getRootProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for
 * the eye.
 */
export const ReasoningTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiReasoningTrigger",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = ReasoningContext.use("ReasoningTrigger");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getTriggerProps(), attrs),
          ...diagnosed({ name: "ReasoningTrigger", visible: "ReasoningTrigger" }),
          class: [attrs.class],
        },
        [
          controller.getLabel(),
          !(controller.getElapsedText() === "")
            ? [
                " ",
                h(
                  "span",
                  { ...partProps(controller.getElapsedProps()) },
                  controller.getElapsedText(),
                ),
              ]
            : null,
        ],
      );
    };
  },
});

/** The reasoning, rendered only while open; busy while it streams. */
export const ReasoningContent = /* @__PURE__ */ defineComponent({
  name: "WuiReasoningContent",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ReasoningContext.use("ReasoningContent");
    return () => {
      const controller = root.read();
      if (!controller.isOpen()) return null;
      return h("div", { ...partProps(controller.getContentProps(), attrs), class: [attrs.class] }, [
        slots.default?.(),
        !controller.getRedactedProps()?.attributes?.hidden
          ? h("p", { ...partProps(controller.getRedactedProps()) }, controller.getRedactedText())
          : null,
      ]);
    };
  },
});
