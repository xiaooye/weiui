// Generated from packages/core/src/blueprint/components/ai/working-status.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 553889ef0600bba0
import { createWorkingStatusController, type WorkingStatusController } from "@weiui/core/ai";
import { defineComponent, h } from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync, whileActive } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const WorkingStatusContext =
  /* @__PURE__ */ createContext<BindingOf<WorkingStatusController>>("WorkingStatus");

export const WorkingStatus = /* @__PURE__ */ defineComponent({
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
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const binding = bindController(() =>
      createWorkingStatusController({
        label: () => props.label,
        active: () => props.active,
        startedAt: () => props.startedAt,
        showElapsed: () => props.showElapsed,
        remindEvery: () => props.remindEvery,
        minLabelInterval: props.minLabelInterval,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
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
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          class: [attrs.class],
        },
        [
          h("span", { ...partProps(controller.getIndicatorProps()) }),
          h(
            "span",
            {
              ...partProps(controller.getStatusProps(), {
                "aria-label": attrs["aria-label"] as string | undefined,
                "aria-labelledby": attrs["aria-labelledby"] as string | undefined,
                "aria-describedby": attrs["aria-describedby"] as string | undefined,
              }),
            },
            controller.isActive() ? binding.state.value.label : "",
          ),
          !(controller.getElapsedText() === "")
            ? h("span", { ...partProps(controller.getElapsedProps()) }, controller.getElapsedText())
            : null,
        ],
      );
    };
  },
});
