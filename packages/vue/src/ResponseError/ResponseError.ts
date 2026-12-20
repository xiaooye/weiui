// Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated d30b7a7c4ff86d6c
import { focusClosestOnRemoval } from "@weiui/core";
import { createResponseErrorController, type ResponseErrorController } from "@weiui/core/ai";
import {
  defineComponent,
  h,
  onMounted,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useSync } from "../binding/page";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const ResponseErrorContext =
  /* @__PURE__ */ createContext<BindingOf<ResponseErrorController>>("ResponseError");

export const ResponseError = /* @__PURE__ */ defineComponent({
  name: "WuiResponseError",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    title: String,
    message: String,
    /** Technical details, shown as text behind a disclosure. */
    details: String,
    /** Whether Retry is offered. */
    retryable: { type: Boolean, default: true },
    /** Whether a retry is under way (the owner's). */
    retrying: { type: Boolean, default: false },
    /**
     * Whether it announces itself, assertively, when it appears. Off by default: the message's
     * error status has already been announced.
     */
    announce: { type: Boolean, default: false },
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: { type: Boolean, default: false },
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  emits: { "update:open": (_value: boolean) => true, retry: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("ResponseError", props, ["open"]);
    const binding = bindController(() =>
      createResponseErrorController({
        id: props.id ?? generatedId,
        title: () => props.title,
        message: () => props.message,
        details: () => props.details,
        retryable: () => props.retryable,
        retrying: () => props.retrying,
        onRetry: listens("retry") ? () => emit("retry") : undefined,
        announce: () => props.announce,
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
    ResponseErrorContext.provide(binding);
    useSync(
      () => props.retrying,
      (value) => binding.controller.syncRetrying(value),
    );
    onMounted(() => {
      binding.read().appear();
    });
    return () => {
      const controller = binding.read();
      return h("div", { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] }, [
        h(
          `h${props.headingLevel}`,
          { ...partProps(controller.getTitleProps()) },
          controller.getTitle(),
        ),
        props.message !== undefined
          ? h("p", { ...partProps(controller.getMessageProps()) }, props.message)
          : null,
        slots.default?.() ?? [
          props.details !== undefined ? h(ResponseErrorDetails, null, () => props.details) : null,
          h(ResponseErrorRetry, null),
        ],
      ]);
    };
  },
});

/**
 * Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry
 * worked), focus moves to the closest message `article`.
 */
export const ResponseErrorRetry = /* @__PURE__ */ defineComponent({
  name: "WuiResponseErrorRetry",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = ResponseErrorContext.use("ResponseErrorRetry");
    const retry = ref<HTMLElement | null>(null);
    whileOn(
      () => root.read().canRetry(),
      () => focusClosestOnRemoval(retry.value, "article"),
    );
    return () => {
      const controller = root.read();
      if (!controller.canRetry()) return null;
      return h(
        "button",
        {
          ...partProps(controller.getRetryProps(), attrs),
          ref: retry,
          ...diagnosed({ name: "ResponseErrorRetry", visible: "ResponseErrorRetry" }),
          class: [attrs.class],
        },
        controller.getRetryLabel(),
      );
    };
  },
});

/** A "Details" disclosure over the technical details (its content), shown as text. */
export const ResponseErrorDetails = /* @__PURE__ */ defineComponent({
  name: "WuiResponseErrorDetails",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ResponseErrorContext.use("ResponseErrorDetails");
    const details = ref<HTMLElement | null>(null);
    return () => {
      const controller = root.read();
      return [
        h(
          "button",
          {
            ...partProps(controller.getDetailsTriggerProps(), { style: attrs.style }),
            class: [attrs.class],
          },
          controller.getDetailsLabel(),
        ),
        controller.isOpen()
          ? h(
              "pre",
              {
                ...partProps(controller.getDetailsProps(), attrs),
                ref: details,
                class: [attrs.class],
              },
              slots.default?.(),
            )
          : null,
      ];
    };
  },
});
