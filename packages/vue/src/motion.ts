import type {
  MotionDirection,
  MotionDuration,
  MotionEasing,
  MotionMode,
  MotionPreference,
  MotionPreset,
} from "@weiui/core/motion";
import {
  createPresenceMotion,
  type PresenceMotionOptions,
  readMotionMode,
  watchMotionMode,
} from "@weiui/core/motion-dom";
import {
  Comment,
  cloneVNode,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  type PropType,
  shallowRef,
  type VNode,
  watchEffect,
} from "vue";

export * from "@weiui/core/motion";
export * from "@weiui/core/motion-dom";

/** The effective mounted preference as a Vue ref. */
export function useMotionPreference(
  node: () => Element | null,
  local?: () => MotionPreference | undefined,
  source?: () => Element | null,
) {
  const mode = shallowRef<MotionMode>("none");
  watchEffect(
    (cleanup) => {
      const element = node();
      if (!element) {
        mode.value = "none";
        return;
      }
      const preference = local?.();
      const logical = source?.();
      mode.value = readMotionMode(element, preference, logical);
      cleanup(
        watchMotionMode(
          element,
          (next) => {
            mode.value = next;
          },
          preference,
          logical,
        ),
      );
    },
    { flush: "post" },
  );
  return mode;
}

/** An interruptible single-root view. The render target remains stable across direction changes. */
export const Presence = defineComponent({
  name: "WuiPresence",
  inheritAttrs: false,
  props: {
    present: { type: Boolean, required: true },
    appear: Boolean,
    mode: String as PropType<MotionPreference>,
    preset: String as PropType<MotionPreset>,
    direction: String as PropType<MotionDirection>,
    speed: String as PropType<MotionDuration>,
    easing: String as PropType<MotionEasing>,
    startDelay: Number,
    source: Object as PropType<Element | null>,
    returnFocus: Function as PropType<PresenceMotionOptions["returnFocus"]>,
  },
  emits: { exitComplete: () => true },
  setup(props, { slots, emit }) {
    const retained = shallowRef(props.present);
    let child: VNode | undefined;
    let target: HTMLElement | undefined;
    let motion: ReturnType<typeof createPresenceMotion> | undefined;
    let first = true;
    const sync = () => {
      const element = child?.el as HTMLElement | undefined;
      const initial = first;
      first = false;
      if (target !== element) {
        motion?.destroy();
        target = element;
        motion =
          element?.nodeType === 1
            ? createPresenceMotion(element, () => {
                if (props.present) return;
                retained.value = false;
                emit("exitComplete");
              })
            : undefined;
      }
      if (props.present) retained.value = true;
      if (motion) motion.update(props.present, { ...props, appear: props.appear || !initial });
      else if (!props.present && retained.value) {
        retained.value = false;
        emit("exitComplete");
      }
    };
    onMounted(sync);
    onUpdated(sync);
    onBeforeUnmount(() => motion?.destroy());
    return () => {
      if (!props.present && !retained.value) {
        child = undefined;
        return null;
      }
      const nodes = slots.default?.() ?? [];
      // Development builds keep template comments. A lone comment is a `v-if` placeholder.
      const elements = nodes.filter((node) => node.type !== Comment);
      // A single DOM-root VNode is required. A fragment cannot hold an inert exit view.
      const root = elements[0] ?? nodes[0];
      if (elements.length > 1 || !root)
        throw new Error("Presence requires one element with a DOM root");
      child = cloneVNode(root);
      return child;
    };
  },
});
