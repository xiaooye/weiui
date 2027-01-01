// Generated from packages/core/src/blueprint/components/reader-progress.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e63f6c489afc176f
import { createReaderProgressController, type ReaderProgressController } from "@weiui/core";
import { defineComponent, h, type PropType } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ReaderProgressContext =
  /* @__PURE__ */ createContext<BindingOf<ReaderProgressController>>("ReaderProgress");

/**
 * The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book
 * as a thread to pull.
 */
export const ReaderProgress = /* @__PURE__ */ defineComponent({
  name: "WuiReaderProgress",
  inheritAttrs: false,
  props: {
    /** How far of all the reader is, 0 to 1. */
    value: { type: Number, required: true },
    /** What stands at a share of all: the name of its chapter. */
    formatValue: { type: Function as PropType<(value: number) => string> },
    /** The line was let go at a share of all. Without it, it cannot be pulled. */
    onSeek: { type: Function as PropType<(value: number) => void> },
    /** Called with where it is pulled to, and with nothing once it is let go. */
    onPull: { type: Function as PropType<(value: number | undefined) => void> },
    /** The least it is moved by, as a share of all: a chapter of two thousand is 0.0005. */
    step: { type: Number, default: 0.001 },
    /** Which chapter it is. */
    chapter: String,
    /** What is left, in words ("12 minutes left in this chapter"). */
    remaining: String,
    /** Only the thread is left: while the reader reads undisturbed. */
    quiet: Boolean,
  },
  setup(props, { attrs }) {
    const env = useConfig();
    const binding = bindController(() =>
      createReaderProgressController({
        value: () => props.value,
        get formatValue() {
          return props.formatValue;
        },
        get onSeek() {
          return props.onSeek;
        },
        get onPull() {
          return props.onPull;
        },
        step: () => props.step,
        locale: () => env().locale,
        strings: () => env().strings?.readerProgress,
      }),
    );
    ReaderProgressContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          class: ["wui-reader-progress", props.quiet && "wui-reader-progress--quiet", attrs.class],
        },
        [
          !props.quiet
            ? h("div", { class: "wui-reader-progress__words" }, [
                h("span", { class: "wui-reader-progress__chapter" }, [
                  controller.getPulledText() !== undefined
                    ? controller.getPulledText()
                    : props.chapter,
                ]),
                props.remaining !== undefined
                  ? h("span", { class: "wui-reader-progress__remaining" }, props.remaining)
                  : null,
                h("span", { class: "wui-reader-progress__share" }, controller.getText()),
              ])
            : null,
          controller.canSeek()
            ? h("input", {
                ...partProps(controller.getLineProps()),
                class: "wui-reader-progress__line",
              })
            : h("div", {
                ...partProps(controller.getLineProps()),
                class: "wui-reader-progress__line",
              }),
        ],
      );
    };
  },
});
