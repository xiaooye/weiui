// Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 73ee72828829342b
import {
  createPromptInputController,
  type PromptInputController,
  type PromptSubmitDetails,
  supportsFieldSizing,
} from "@weiui/core/ai";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import { useMeasure } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { PromptAttachmentsContext } from "../PromptAttachments/PromptAttachments";
import { PromptTriggerContext } from "../PromptTrigger/PromptTrigger";

export const PromptInputContext =
  /* @__PURE__ */ createContext<BindingOf<PromptInputController>>("PromptInput");

/**
 * Its `submit` listener (`@submit`) is handed the text and `{ attachments }`; its answer `false`
 * vetoes the send, and a promise that rejects or resolves to `false` gives the text back.
 */
export const PromptInput = /* @__PURE__ */ defineComponent({
  name: "WuiPromptInput",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: { type: String, default: "" },
    /** The textarea's accessible name. */
    label: String,
    /**
     * Sends the text, with the attachments of its `attachments`. It may answer `false` to veto
     * the send: the text stays as it is. A promise is waited on: if it rejects or resolves to
     * `false`, the text comes back into a textarea that is still empty. Anything else is a send,
     * and so is no `onSubmit` at all: a send that is done at once, as a form without a handler
     * is.
     */
    onSubmit: {
      type: Function as PropType<(value: string, details: PromptSubmitDetails) => unknown>,
    },
    /** A response is streaming: the button is Stop, and sending waits. */
    streaming: { type: Boolean, default: false },
    /** Enter sends even while a response streams. */
    submitWhileStreaming: { type: Boolean, default: false },
    submitKey: { type: String as PropType<"enter" | "mod-enter">, default: "enter" },
    /** Files are attached: a prompt with no text may be sent. */
    attached: { type: Boolean, default: undefined },
    /** Attachments are still uploading: sending waits. */
    attachmentsPending: { type: Boolean, default: undefined },
    minRows: { type: Number, default: 1 },
    maxRows: { type: Number, default: 8 },
    maxLength: Number,
    /** Nothing can be typed or sent; the text stays readable and focusable. */
    disabled: { type: Boolean, default: false },
    /** The text is emptied once it is sent. */
    clearOnSubmit: { type: Boolean, default: true },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:modelValue": (_value: string) => true, stop: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const promptAttachments = PromptAttachmentsContext.optional();
    const promptTrigger = PromptTriggerContext.optional();
    ownerHeld("PromptInput", props, ["modelValue"]);
    const binding = bindController(() =>
      createPromptInputController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        label: () => props.label,
        get onSubmit() {
          return props.onSubmit;
        },
        onStop: () => emit("stop"),
        streaming: () => props.streaming,
        submitWhileStreaming: () => props.submitWhileStreaming,
        submitKey: () => props.submitKey,
        attached: () => props.attached,
        attachmentsPending: () => props.attachmentsPending,
        minRows: () => props.minRows,
        maxRows: () => props.maxRows,
        maxLength: () => props.maxLength,
        disabled: () => props.disabled,
        clearOnSubmit: () => props.clearOnSubmit,
        attachments: () => promptAttachments?.read(),
        trigger: () => promptTrigger?.read(),
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    PromptInputContext.provide(binding);
    return () => {
      const controller = binding.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("form", ownProps, slots.default?.()))({
        ...partProps(controller.getRootProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * Named, described by the hint, sending on Enter. It renders the visually hidden hint after
 * itself unless `hint` is false.
 */
export const PromptInputTextarea = /* @__PURE__ */ defineComponent({
  name: "WuiPromptInputTextarea",
  inheritAttrs: false,
  props: {
    /** Render the hint after the textarea. */
    hint: { type: Boolean, default: true },
  },
  setup(props, { attrs }) {
    const root = PromptInputContext.use("PromptInputTextarea");
    const textarea = ref<HTMLElement | null>(null);
    useMeasure(() => textarea.value, "contentHeight", {
      into: (reading) => root.controller.fit(reading),
      while: () => !supportsFieldSizing(),
      style: (measured) => ({
        height: measured.height === undefined ? undefined : `${measured.height}px`,
        "overflow-y": measured.overflowY,
      }),
    });
    return () => {
      const controller = root.read();
      return [
        h("textarea", {
          ...partProps(controller.getTextareaProps(), attrs),
          ref: textarea,
          ...diagnosed({ label: "PromptInputTextarea", visible: "PromptInputTextarea" }),
          class: [attrs.class],
        }),
        props.hint ? h(PromptInputHint, null) : null,
      ];
    };
  },
});

/**
 * How to send, visually hidden: the textarea's description ("Enter to send, Shift+Enter for a new
 * line"). The textarea renders it; render it yourself only with `hint` false on the textarea.
 */
export const PromptInputHint = /* @__PURE__ */ defineComponent({
  name: "WuiPromptInputHint",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptInputContext.use("PromptInputHint");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getHintProps(), attrs), class: ["wui-sr-only", attrs.class] },
        slots.default?.() ?? controller.getHintText(),
      );
    };
  },
});

/** The row under the textarea: attach and voice at its start, Send/Stop at its end. */
export const PromptInputToolbar = /* @__PURE__ */ defineComponent({
  name: "WuiPromptInputToolbar",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PromptInputContext.use("PromptInputToolbar");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getToolbarProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * Send, and Stop while a response streams: named "Send message" or "Stop response" whatever its
 * content (an icon).
 */
export const PromptInputSubmit = /* @__PURE__ */ defineComponent({
  name: "WuiPromptInputSubmit",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptInputContext.use("PromptInputSubmit");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getSubmitProps(), attrs),
          ...diagnosed({ name: "PromptInputSubmit", visible: "PromptInputSubmit" }),
          class: [attrs.class],
        },
        slots.default?.() ?? [
          controller.getSubmitState() === "streaming" ? glyph("stop") : glyph("send"),
        ],
      );
    };
  },
});
