// Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 3fd86cc12d9f45cd
import {
  AI_STRINGS,
  type CodeBlockController,
  createCodeBlockController,
  type HighlightToken,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useMeasure } from "../binding/page";
import { partProps, useListens, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const CodeBlockContext = /* @__PURE__ */ createContext<
  BindingOf<CodeBlockController> & {
    readonly attrAriaDescribedby: () => string | undefined;
    readonly attrAriaLabel: () => string | undefined;
    readonly attrAriaLabelledby: () => string | undefined;
  }
>("CodeBlock");

/**
 * Without content it renders the whole block: a header with the language, Copy and Wrap, then the
 * code.
 */
export const CodeBlock = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlock",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    code: { type: String, required: true },
    /** Kept only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
    language: String,
    /** Whether more code is coming. */
    streaming: { type: Boolean, default: false },
    /**
     * The owner's wrap, while it holds one: shown as given, and changes are only reported.
     * `v-model:wrap`.
     */
    wrap: { type: Boolean, default: undefined },
    /** The wrap at first, while it holds its own state. */
    defaultWrap: { type: Boolean, default: false },
    /**
     * An outside highlighter: one token array per line. Called once streaming has ended, and
     * again when the code changes after that; synchronous, so the server renders highlighted
     * code.
     */
    highlight: {
      type: Function as PropType<
        (code: string, language: string | undefined) => readonly (readonly HighlightToken[])[]
      >,
    },
    /** Writes the code to the clipboard; one that returns nothing has finished. */
    copyText: { type: [Function, Object] as PropType<(text: string) => Promise<void> | void> },
    /** How long Copy says "Copied", in milliseconds. */
    copiedDuration: { type: Number, default: 2000 },
  },
  emits: { "update:wrap": (_value: boolean) => true, copy: (_text: string) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("CodeBlock", props, ["wrap"]);
    const binding = bindController(
      () =>
        createCodeBlockController({
          id: props.id ?? generatedId,
          code: () => props.code,
          language: () => props.language,
          streaming: () => props.streaming,
          wrap: () => props.wrap,
          defaultWrap: props.defaultWrap,
          onWrapChange: (value) => emit("update:wrap", value),
          get highlight() {
            return props.highlight;
          },
          get copyText() {
            return props.copyText;
          },
          copiedDuration: props.copiedDuration,
          onCopy: listens("copy") ? (text: string) => emit("copy", text) : undefined,
          strings: () => env().strings?.ai,
          locale: () => env().locale,
          announcer: env().announcer,
          reducedMotion: () => readReducedMotion(),
        }),
      (controller) => controller.dispose(),
    );
    CodeBlockContext.provide({
      ...binding,
      attrAriaDescribedby: () => attrs["aria-describedby"] as string | undefined,
      attrAriaLabel: () => attrs["aria-label"] as string | undefined,
      attrAriaLabelledby: () => attrs["aria-labelledby"] as string | undefined,
    });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          class: [attrs.class],
        },
        slots.default?.() ?? [
          h(CodeBlockHeader, null, () => [
            h(CodeBlockLanguage, null),
            h(CodeBlockCopy, null),
            h(CodeBlockWrap, null),
          ]),
          h(CodeBlockCode, null),
        ],
      );
    };
  },
});

export const CodeBlockHeader = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlockHeader",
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
    const root = CodeBlockContext.use("CodeBlockHeader");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getHeaderProps(), attrs),
        class: [attrs.class],
      });
    };
  },
});

/** The language's name; nothing when the block has none. */
export const CodeBlockLanguage = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlockLanguage",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = CodeBlockContext.use("CodeBlockLanguage");
    return () => {
      const controller = root.read();
      if (!(slots.default !== undefined || controller.getLanguage() !== undefined)) return null;
      return h(
        "span",
        { ...partProps(controller.getLanguageProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getLanguage(),
      );
    };
  },
});

/** Named by what it shows: "Copy code", and "Copied" for a moment after copying. */
export const CodeBlockCopy = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlockCopy",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = CodeBlockContext.use("CodeBlockCopy");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getCopyProps(), attrs),
          ...diagnosed({ name: "CodeBlockCopy", visible: "CodeBlockCopy" }),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getCopyLabel(),
      );
    };
  },
});

/** A toggle button: wrap long lines, or scroll them. */
export const CodeBlockWrap = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlockWrap",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const env = useConfig();
    const root = CodeBlockContext.use("CodeBlockWrap");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getWrapProps(), attrs),
          ...diagnosed({ name: "CodeBlockWrap", visible: "CodeBlockWrap" }),
          class: [attrs.class],
        },
        slots.default?.() ?? stringsOf(env, "ai", AI_STRINGS)?.["codeBlock.wrap"],
      );
    };
  },
});

/** The code, one line per `span`; a focusable, named region while it overflows without wrapping. */
export const CodeBlockCode = /* @__PURE__ */ defineComponent({
  name: "WuiCodeBlockCode",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = CodeBlockContext.use("CodeBlockCode");
    const code = ref<HTMLElement | null>(null);
    useMeasure(() => code.value, "overflow", {
      into: (reading) => root.controller.measured(reading),
      resize: true,
    });
    return () => {
      const controller = root.read();
      return h(
        "pre",
        {
          ...partProps(
            controller.getCodeProps(
              ((attrs["aria-label"] as string | undefined) ?? root.attrAriaLabel()) !== undefined ||
                ((attrs["aria-labelledby"] as string | undefined) ??
                  ((attrs["aria-label"] as string | undefined) !== undefined
                    ? undefined
                    : root.attrAriaLabelledby())) !== undefined,
            ),
            {
              "aria-label": (attrs["aria-label"] as string | undefined) ?? root.attrAriaLabel(),
              "aria-labelledby":
                (attrs["aria-labelledby"] as string | undefined) ??
                ((attrs["aria-label"] as string | undefined) !== undefined
                  ? undefined
                  : root.attrAriaLabelledby()),
              "aria-describedby":
                (attrs["aria-describedby"] as string | undefined) ?? root.attrAriaDescribedby(),
              ...without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
            },
          ),
          ref: code,
          class: [attrs.class],
        },
        h(
          "code",
          null,
          controller
            .getLines()
            .map((line, at) =>
              h(Fragment, { key: line?.key }, [
                h("span", { ...partProps(controller.getLineProps(at)) }, [
                  line?.tokens !== undefined
                    ? (line?.tokens ?? []).map((token) =>
                        h(Fragment, { key: token?.key }, [
                          h("span", { ...partProps(controller.getTokenProps(token)) }, token?.text),
                        ]),
                      )
                    : line?.text,
                ]),
                at < controller.getLines()?.length - 1 ? "\n" : null,
              ]),
            ),
        ),
      );
    };
  },
});
