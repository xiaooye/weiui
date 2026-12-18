// Generated from packages/core/src/blueprint/components/ai/usage-meter.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f91858cd2658efc8
import {
  createUsageMeterController,
  type UsageMeterController,
  type UsageThresholds,
} from "@weiui/core/ai";
import { defineComponent, h, type PropType, useId } from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const UsageMeterContext =
  /* @__PURE__ */ createContext<BindingOf<UsageMeterController>>("UsageMeter");

export const UsageMeter = /* @__PURE__ */ defineComponent({
  name: "WuiUsageMeter",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    used: { type: Number, required: true },
    max: { type: Number, required: true },
    label: String,
    thresholds: { type: Object as PropType<UsageThresholds> },
    /** What assistive technology reads for the value. */
    valueText: String,
    /** Whether the visible value is short ("12K / 200K"). */
    compact: { type: Boolean, default: true },
  },
  setup(props, { attrs }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const binding = bindController(() =>
      createUsageMeterController({
        id: props.id ?? generatedId,
        used: () => props.used,
        max: () => props.max,
        label: () => props.label,
        thresholds: () => props.thresholds,
        valueText: () => props.valueText,
        compact: () => props.compact,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    UsageMeterContext.provide(binding);
    useSync(
      () => [props.used, props.max] as const,
      (value) => binding.controller.syncUsage(...value),
    );
    return () => {
      const controller = binding.read();
      return h("div", { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] }, [
        h("span", { ...partProps(controller.getLabelProps()) }, controller.getLabel()),
        h(
          "span",
          { ...partProps(controller.getTrackProps()) },
          h("span", { ...partProps(controller.getBarProps()) }),
        ),
        h("span", { ...partProps(controller.getValueProps()) }, controller.getValueText()),
        !controller.getLevelProps()?.attributes?.hidden
          ? h("span", { ...partProps(controller.getLevelProps()) }, controller.getLevelText())
          : null,
      ]);
    };
  },
});
