// Generated from packages/core/src/blueprint/components/tooltip-provider.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 84e3a640711ed134
import { createTooltipGroupController, type TooltipGroupController } from "@weiui/core";
import { defineComponent, type SlotsType, type VNode } from "vue";
import { createContext } from "../binding/context";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const TooltipProviderContext =
  /* @__PURE__ */ createContext<BindingOf<TooltipGroupController>>("TooltipProvider");

/**
 * Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once.
 * Every Tooltip inside it belongs to its group.
 */
export const TooltipProvider = /* @__PURE__ */ defineComponent({
  name: "WuiTooltipProvider",
  inheritAttrs: false,
  props: {
    /**
     * Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its
     * own.
     */
    openDelay: { type: Number, default: 700 },
    /** Milliseconds after the last tooltip closed in which the next opens at once. */
    skipDelayDuration: { type: Number, default: 300 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const binding = bindController(() =>
      createTooltipGroupController({
        openDelay: () => props.openDelay,
        skipDelayDuration: () => props.skipDelayDuration,
      }),
    );
    TooltipProviderContext.provide(binding);
    return () => {
      binding.read();
      return slots.default?.();
    };
  },
});
