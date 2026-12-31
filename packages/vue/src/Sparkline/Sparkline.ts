// Generated from packages/core/src/blueprint/components/sparkline.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 8ae0926b62e37f4c
import { createSparklineController, type SparklineController } from "@weiui/core";
import { defineComponent, h, type PropType } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SparklineContext =
  /* @__PURE__ */ createContext<BindingOf<SparklineController>>("Sparkline");

/**
 * One series over time as a small line, as wide as its room. Name it with `label`: a screen
 * reader hears its first, last and lowest value.
 */
export const Sparkline = /* @__PURE__ */ defineComponent({
  name: "WuiSparkline",
  inheritAttrs: false,
  props: {
    /** The values, in even steps, the oldest first. */
    values: { type: Array as PropType<readonly number[]>, required: true },
    /** What each value is of: a day, a month. Read with it. */
    labels: { type: Array as PropType<readonly string[]> },
    shape: { type: String as PropType<"line" | "step">, default: "line" },
    /** Whether a press or the arrow keys read its points. */
    interactive: { type: Boolean, default: false },
    /** A value that is waited for: a dashed line. */
    target: Number,
    /** What a moved target is a whole number of. */
    targetStep: { type: Number, default: 1 },
    /** Values a dragged target catches on: the lowest price there was. */
    targetSnap: { type: Array as PropType<readonly number[]> },
    /** What the target is, before its value. */
    targetLabel: String,
    /** The lowest value there is room for: under a line that never comes near it there is a gap. */
    floor: Number,
    /**
     * A drawing alone, from edge to edge: no mark, no points to read, nothing for a screen
     * reader.
     */
    bare: Boolean,
    /** What it shows, for a screen reader. */
    label: String,
    /** A value as text. */
    formatValue: { type: Function as PropType<(value: number) => string> },
    /** How tall it is, in pixels. */
    height: { type: Number, default: 48 },
    /** Its colour: how what it shows is. */
    color: {
      type: String as PropType<"default" | "primary" | "success" | "warning" | "destructive">,
      default: "default",
    },
    /** A ring at its lowest value. */
    markLowest: Boolean,
    /** A faint ground under its line. */
    filled: Boolean,
  },
  emits: { targetChange: (_target: number) => true },
  setup(props, { attrs, emit }) {
    const listens = useListens();
    const env = useConfig();
    const binding = bindController(() =>
      createSparklineController({
        values: () => props.values,
        labels: () => props.labels,
        shape: () => props.shape,
        interactive: () => props.interactive,
        target: () => props.target,
        onTargetChange: listens("targetChange")
          ? (target: number) => emit("targetChange", target)
          : undefined,
        targetStep: () => props.targetStep,
        targetSnap: () => props.targetSnap,
        targetLabel: () => props.targetLabel,
        floor: () => props.floor,
        bare: () => props.bare,
        label: () => props.label,
        get formatValue() {
          return props.formatValue;
        },
        locale: () => env().locale,
        strings: () => env().strings?.sparkline,
      }),
    );
    SparklineContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), attrs),
            class: [
              "wui-sparkline",
              !(props.color === "default") &&
                props.color !== undefined &&
                `wui-sparkline--${props.color}`,
              props.filled && "wui-sparkline--filled",
              props.bare && "wui-sparkline--bare",
              attrs.class,
            ],
          },
          { "--wui-sparkline-height": props.height },
        ),
        [
          h("div", { ...partProps(controller.getPlotProps()), class: "wui-sparkline__plot" }, [
            !props.bare
              ? [
                  props.markLowest
                    ? h("div", {
                        ...partProps(controller.getLowestProps()),
                        class: "wui-sparkline__lowest",
                      })
                    : null,
                  h("div", {
                    ...partProps(controller.getMarkProps()),
                    class: "wui-sparkline__mark",
                  }),
                ]
              : null,
          ]),
          binding.state.value.point !== undefined
            ? h(
                "div",
                { ...partProps(controller.getReadoutProps()), class: "wui-sparkline__readout" },
                h("span", null, controller.getReadout()),
              )
            : null,
          controller.hasTarget()
            ? h(
                "div",
                { ...partProps(controller.getTargetProps()), class: "wui-sparkline__target" },
                h("span", { class: "wui-sparkline__target-label" }, controller.getTargetText()),
              )
            : null,
        ],
      );
    };
  },
});
