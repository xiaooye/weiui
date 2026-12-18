// Generated from packages/core/src/blueprint/components/ai/working-status.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 13c6247fb974c00f
import { createWorkingStatusController, type WorkingStatusController } from "@weiui/core/ai";
import { defineComponent, h } from "vue";
import { createContext } from "../binding/context";
import { useSync, whileActive } from "../binding/page";
import { partProps } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const WorkingStatusContext =
  createContext<BindingOf<WorkingStatusController>>("WorkingStatus");

export const WorkingStatus = defineComponent({
  name: "WuiWorkingStatus",
  inheritAttrs: false,
  props: {
    /** What it is doing. */
    label: String,
    active: { type: Boolean, default: true },
    /** When the work started, in epoch milliseconds: the elapsed count starts there. */
    startedAt: Number,
    /** Whether the elapsed seconds show. */
    showElapsed: { type: Boolean, default: false },
    /** Milliseconds of silence after which "Still working" is said; `0`: never. */
    remindEvery: { type: Number, default: 10000 },
    /** The least time, in milliseconds, between two labels shown. */
    minLabelInterval: { type: Number, default: 2000 },
  },
  setup(props, { attrs }) {
    const env = useWeiUI();
    const binding = bindController(() =>
      createWorkingStatusController({
        label: () => props.label,
        active: () => props.active,
        startedAt: () => props.startedAt,
        showElapsed: () => props.showElapsed,
        remindEvery: () => props.remindEvery,
        minLabelInterval: props.minLabelInterval,
        strings: () => env.strings("ai"),
        locale: () => env.locale(),
        announcer: env.announcer(),
        reducedMotion: () => env.reducedMotion(),
      }),
    );
    WorkingStatusContext.provide(binding);
    useSync(
      () => props.label,
      (value) => binding.controller.syncLabel(value),
    );
    whileActive(
      () => props.active,
      () => {
        binding.controller.start();
        return () => binding.controller.stop();
      },
    );
    return () => {
      const controller = binding.read();
      return h("div", { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] }, [
        h("span", { ...partProps(controller.getIndicatorProps()) }),
        h(
          "span",
          { ...partProps(controller.getStatusProps()) },
          controller.isActive() ? binding.state.value.label : "",
        ),
        !(controller.getElapsedText() === "")
          ? h("span", { ...partProps(controller.getElapsedProps()) }, controller.getElapsedText())
          : null,
      ]);
    };
  },
});
