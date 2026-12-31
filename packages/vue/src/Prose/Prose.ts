// Generated from packages/core/src/blueprint/components/prose.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9ea575d0622a2f6c
import {
  createProseController,
  cssLength,
  type ProseController,
  type ProsePhrase,
  type ProseSize,
  proseFontSize,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { addStyle, partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const ProseContext = /* @__PURE__ */ createContext<BindingOf<ProseController>>("Prose");

export const Prose = /* @__PURE__ */ defineComponent({
  name: "WuiProse",
  inheritAttrs: false,
  props: {
    /**
     * The words to mark, as the sentence being read aloud: `from` one character up to another,
     * counted through the article's text, where a paragraph follows another with nothing between.
     */
    mark: { type: Object as PropType<ProsePhrase> },
    /**
     * Its phrases, counted as `mark` is, for one that comes with them: `onPhrase` then tells the
     * place in this list. Without them, each sentence of a block is one.
     */
    phrases: { type: Array as PropType<readonly ProsePhrase[]> },
    /**
     * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a
     * link or a control in it, nor for one that selects words or lets go of them. The keyboard
     * has no part in it: give those who use one a button that does the same.
     */
    onPhrase: { type: Function as PropType<(index: number, phrase: ProsePhrase) => void> },
    /**
     * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
     * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
     */
    wrap: { type: String as PropType<"anywhere" | "pre-wrap"> },
    /** Font family for the article. Unset: inherit the surrounding typeface. */
    fontFamily: { type: String as PropType<"sans" | "serif" | "mono" | "display"> },
    /** Line height from the type scale. Unset: follow size and indent. */
    leading: { type: String as PropType<"tight" | "snug" | "normal" | "relaxed" | "loose"> },
    /**
     * How big its words are, and what goes with that: `base` for a post, `lg` for an article,
     * `xl` for a book, or a number of pixels its reader picked, which grows with the browser's
     * own text size.
     */
    size: { type: [Number, String] as PropType<ProseSize>, default: "base" },
    /**
     * The widest its lines may be, as a CSS length (`36em` is 36 Chinese characters) or a number
     * of pixels; it then stands in the middle. Unset: as wide as what it is in.
     */
    measure: { type: [Number, String] as PropType<string | number> },
    /**
     * Set as a book: each paragraph begins two characters in and follows the last with no room
     * between, its lines even at both edges.
     */
    indent: Boolean,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
    selection?: (scope: { text: string }) => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(
      () =>
        createProseController({
          mark: () => props.mark,
          phrases: () => props.phrases,
          get onPhrase() {
            return props.onPhrase;
          },
          locale: () => env().locale,
          strings: () => env().strings?.prose,
        }),
      (controller) => controller.clearMark(),
    );
    ProseContext.provide(binding);
    useSync(
      () => binding.read().getMark(),
      () => binding.read().drawMark(element.value),
    );
    whileOn(
      () => slots.selection !== undefined,
      () => binding.read().watchSelection(element.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), attrs),
            ref: element,
            class: [
              "wui-prose",
              props.size === "base" && "wui-prose--base",
              props.size === "xl" && "wui-prose--xl",
              props.indent && "wui-prose--indent",
              props.wrap === "anywhere" && "wui-wrap-anywhere",
              props.wrap === "pre-wrap" && "wui-wrap-pre",
              props.measure !== undefined && "wui-prose--measure",
              props.fontFamily !== undefined &&
                props.fontFamily !== undefined &&
                `wui-prose--font-${props.fontFamily}`,
              props.leading !== undefined &&
                props.leading !== undefined &&
                `wui-prose--leading-${props.leading}`,
              attrs.class,
            ],
          },
          {
            "--wui-prose-size": proseFontSize(props.size),
            "--wui-prose-measure": cssLength(props.measure),
          },
        ),
        [
          slots.default?.(),
          slots.selection !== undefined && controller.isSelectionShown()
            ? h(
                "div",
                { ...partProps(controller.getSelectionProps()), class: "wui-prose__selection" },
                slots.selection?.({ text: controller.getSelectedText() }),
              )
            : null,
        ],
      );
    };
  },
});
