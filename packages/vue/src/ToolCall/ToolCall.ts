// Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9f044bca9caaf2b1
import {
  type ToolCallStatus as CoreToolCallStatus,
  createToolCallController,
  type ToolCallController,
} from "@weiui/core/ai";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ToolCallContext =
  /* @__PURE__ */ createContext<BindingOf<ToolCallController>>("ToolCall");

export const ToolCall = /* @__PURE__ */ defineComponent({
  name: "WuiToolCall",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The tool's machine name. */
    name: { type: String, required: true },
    /** Its human name, shown instead of `name`. */
    title: String,
    status: { type: String as PropType<CoreToolCallStatus>, required: true },
    /** The arguments: untrusted, shown as text. */
    input: { type: null as unknown as PropType<unknown> },
    /** A one-line summary of `input`; derived from it when absent. */
    inputSummary: String,
    /** The result: untrusted, shown as text. */
    output: { type: null as unknown as PropType<unknown> },
    /** What went wrong, for a failed call. */
    error: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: { type: Boolean, default: false },
    /** Characters of input or output shown before "Show all". */
    maxChars: { type: Number, default: 20000 },
    /** How a value becomes text. */
    formatValue: { type: Function as PropType<(value: unknown) => string> },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ default?: () => VNode[]; approval?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("ToolCall", props, ["open"]);
    const binding = bindController(() =>
      createToolCallController({
        id: props.id ?? generatedId,
        name: () => props.name,
        title: () => props.title,
        status: () => props.status,
        input: () => props.input,
        inputSummary: () => props.inputSummary,
        output: () => props.output,
        error: () => props.error,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        maxChars: () => props.maxChars,
        get formatValue() {
          return props.formatValue;
        },
        closedContent: "unmounted",
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    ToolCallContext.provide(binding);
    useSync(
      () => props.status,
      (value) => binding.controller.syncStatus(value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? [
          h(ToolCallTrigger, null),
          h(ToolCallContent, null),
          slots.approval !== undefined ? h(ToolCallApproval, null, () => slots.approval?.()) : null,
        ],
      );
    };
  },
});

/**
 * The disclosure button: its name says the tool, its summary and its status. Its content replaces
 * them.
 */
export const ToolCallTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallTrigger",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ToolCallContext.use("ToolCallTrigger");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getTriggerProps(), attrs),
          ...diagnosed({ name: "ToolCallTrigger", visible: "ToolCallTrigger" }),
          class: [attrs.class],
        },
        slots.default?.() ?? [
          h("span", { ...partProps(controller.getNameProps()) }, controller.getName()),
          !(controller.getSummary() === "")
            ? [
                " ",
                h("span", { ...partProps(controller.getSummaryProps()) }, controller.getSummary()),
              ]
            : null,
          " ",
          h(ToolCallStatus, null),
        ],
      );
    };
  },
});

/** The status in words, with an icon for the eye only. */
export const ToolCallStatus = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallStatus",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = ToolCallContext.use("ToolCallStatus");
    return () => {
      const controller = root.read();
      return h("span", { ...partProps(controller.getStatusProps(), attrs), class: [attrs.class] }, [
        h("span", { ...partProps(controller.getStatusIconProps()) }),
        controller.getStatusText(),
      ]);
    };
  },
});

/**
 * Input and output (its content replaces them), rendered only while open. After them, when either
 * was shortened, a note and "Show all".
 */
export const ToolCallContent = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallContent",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = ToolCallContext.use("ToolCallContent");
    return () => {
      const controller = root.read();
      if (!controller.isOpen()) return null;
      return h("div", { ...partProps(controller.getContentProps(), attrs), class: [attrs.class] }, [
        slots.default?.() ?? [h(ToolCallInput, null), h(ToolCallOutput, null)],
        !controller.getShowAllProps()?.attributes?.hidden
          ? [
              h(
                "p",
                { ...partProps(controller.getTruncatedProps()) },
                controller.getTruncatedText(),
              ),
              h(
                "button",
                { ...partProps(controller.getShowAllProps()) },
                controller.getShowAllLabel(),
              ),
            ]
          : null,
      ]);
    };
  },
});

/** The arguments, as text: never Markdown, never HTML. Nothing when there are none. */
export const ToolCallInput = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallInput",
  inheritAttrs: false,
  props: {
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 4 },
  },
  setup(props, { attrs }) {
    const root = ToolCallContext.use("ToolCallInput");
    return () => {
      const controller = root.read();
      if (!(controller.getInputText() !== undefined)) return null;
      return h(
        "section",
        { ...partProps(controller.getInputProps(), attrs), class: [attrs.class] },
        [
          h(
            `h${props.headingLevel}`,
            { ...partProps(controller.getInputLabelProps()) },
            controller.getInputLabel(),
          ),
          h(
            "pre",
            { ...partProps(controller.getInputValueProps()) },
            controller.getInputText()?.text,
          ),
        ],
      );
    };
  },
});

/** The result, or the error, as text: never Markdown, never HTML. Nothing when there is none. */
export const ToolCallOutput = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallOutput",
  inheritAttrs: false,
  props: {
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 4 },
  },
  setup(props, { attrs }) {
    const root = ToolCallContext.use("ToolCallOutput");
    return () => {
      const controller = root.read();
      if (!(controller.getOutputText() !== undefined)) return null;
      return h(
        "section",
        { ...partProps(controller.getOutputProps(), attrs), class: [attrs.class] },
        [
          h(
            `h${props.headingLevel}`,
            { ...partProps(controller.getOutputLabelProps()) },
            controller.getOutputLabel(),
          ),
          h(
            "pre",
            { ...partProps(controller.getOutputValueProps()) },
            controller.getOutputText()?.text,
          ),
        ],
      );
    };
  },
});

/**
 * Where the approval (the consumer's Confirmation) goes: outside the content, visible while the
 * call awaits approval only.
 */
export const ToolCallApproval = /* @__PURE__ */ defineComponent({
  name: "WuiToolCallApproval",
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
    const root = ToolCallContext.use("ToolCallApproval");
    return () => {
      const controller = root.read();
      if (!controller.needsApproval()) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getApprovalProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});
