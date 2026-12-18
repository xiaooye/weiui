// Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 0a59e435234196cb
import type { CollectionItem } from "@weiui/core";
import {
  createMessageFeedbackController,
  type FeedbackValue,
  type MessageFeedbackController,
  type MessageFeedbackSubmission,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const MessageFeedbackContext =
  /* @__PURE__ */ createContext<BindingOf<MessageFeedbackController>>("MessageFeedback");

/**
 * Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots
 * replace their icons, its content the reason form.
 */
export const MessageFeedback = /* @__PURE__ */ defineComponent({
  name: "WuiMessageFeedback",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: String as PropType<FeedbackValue> },
    /** The value at first, while it holds its own state. */
    defaultValue: { type: String as PropType<FeedbackValue> },
    /** Ready-made reasons to choose from. */
    reasons: { type: Array as PropType<readonly CollectionItem[]> },
    /** Which value asks for a reason. */
    askReasonFor: { type: String as PropType<"down" | "both" | "none">, default: "down" },
    /** Whether the form has a comment field. */
    comment: { type: Boolean, default: true },
  },
  emits: {
    "update:modelValue": (_value: FeedbackValue) => true,
    submit: (_submission: MessageFeedbackSubmission) => true,
  },
  slots: Object as SlotsType<{
    upIcon?: () => VNode[];
    downIcon?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("MessageFeedback", props, ["modelValue"]);
    const binding = bindController(() =>
      createMessageFeedbackController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        reasons: () => props.reasons,
        askReasonFor: () => props.askReasonFor,
        comment: () => props.comment,
        onSubmit: (submission: MessageFeedbackSubmission) => emit("submit", submission),
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    MessageFeedbackContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h("div", { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] }, [
        h(
          "button",
          { ...partProps(controller.getUpProps()) },
          h("span", { "aria-hidden": "true" }, slots.upIcon?.() ?? "👍"),
        ),
        h(
          "button",
          { ...partProps(controller.getDownProps()) },
          h("span", { "aria-hidden": "true" }, slots.downIcon?.() ?? "👎"),
        ),
        slots.default?.() ?? h(MessageFeedbackReasons, null),
        !controller.getThanksProps()?.attributes?.hidden
          ? h("p", { ...partProps(controller.getThanksProps()) }, controller.getTexts()?.thanks)
          : null,
      ]);
    };
  },
});

/**
 * The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked
 * for.
 */
export const MessageFeedbackReasons = /* @__PURE__ */ defineComponent({
  name: "WuiMessageFeedbackReasons",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = MessageFeedbackContext.use("MessageFeedbackReasons");
    return () => {
      const controller = root.read();
      if (controller.getFormProps()?.attributes?.hidden) return null;
      return h("div", { ...partProps(controller.getFormProps(), attrs), class: [attrs.class] }, [
        h(
          "p",
          { ...partProps(controller.getReasonLabelProps()) },
          controller.getTexts()?.reasonLabel,
        ),
        controller.getReasons()?.length
          ? h(
              "div",
              { ...partProps(controller.getReasonsProps()) },
              controller
                .getReasons()
                .map((reason) =>
                  h(Fragment, { key: reason?.value }, [
                    h(
                      "button",
                      { ...partProps(controller.getReasonProps(reason?.value)) },
                      reason?.label,
                    ),
                  ]),
                ),
            )
          : null,
        !controller.getCommentProps()?.attributes?.hidden
          ? h("textarea", { ...partProps(controller.getCommentProps()) })
          : null,
        h("button", { ...partProps(controller.getSubmitProps()) }, controller.getTexts()?.submit),
      ]);
    };
  },
});
