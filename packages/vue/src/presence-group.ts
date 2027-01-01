import {
  type MotionDirection,
  type MotionDuration,
  type MotionEasing,
  type MotionPreference,
  type MotionPreset,
  motionStagger,
  type PresenceEntry,
  presenceEntries,
} from "@weiui/core/motion";
import { defineComponent, h, onMounted, type SlotsType, shallowRef, type VNode } from "vue";
import { Presence } from "./motion";

export interface PresenceGroupProps<T> {
  /** What is there: a list's items, or one or none for what comes and goes. */
  items: readonly T[];
  /** What tells an item from the others as the list changes. @default its place */
  getKey?: (item: T, index: number) => PropertyKey;
  /** Also those there when the group is first shown, not only what comes later. */
  appear?: boolean;
  /** Milliseconds between one that comes and the next, for the first few that come together. */
  stagger?: number;
  mode?: MotionPreference;
  preset?: MotionPreset;
  direction?: MotionDirection;
  speed?: MotionDuration;
  easing?: MotionEasing;
}

/**
 * Presence for each of `items`: one that is no longer among them stays, drawn from the item as it
 * last was and inert, until it has left. The slot draws one item, as one element.
 */
export const PresenceGroup = /* @__PURE__ */ defineComponent(
  <T>(
    props: PresenceGroupProps<T>,
    { slots }: { slots: { default?: (scope: { item: T; index: number }) => VNode[] } },
  ) => {
    let shown: PresenceEntry<T>[] = [];
    let mounted = false;
    const left = shallowRef(0);
    onMounted(() => {
      mounted = true;
    });
    return () => {
      void left.value;
      const { items, getKey, appear = false, stagger, ...motion } = props;
      shown = presenceEntries(shown, items, getKey ?? ((_, index) => index));
      let coming = 0;
      return shown.map(({ key, item, index, present, fresh }) => {
        const comes = fresh && (mounted || appear);
        const delay = comes && stagger ? motionStagger(coming++, stagger) : undefined;
        return h(
          Presence,
          {
            key,
            ...motion,
            present,
            appear: comes && delay !== null,
            ...(delay == null ? {} : { startDelay: delay }),
            onExitComplete: () => {
              shown = shown.filter((entry) => entry.present || entry.key !== key);
              left.value++;
            },
          },
          () => slots.default?.({ item, index }),
        );
      });
    };
  },
  {
    name: "WuiPresenceGroup",
    props: [
      "items",
      "getKey",
      "appear",
      "stagger",
      "mode",
      "preset",
      "direction",
      "speed",
      "easing",
      // biome-ignore lint/suspicious/noExplicitAny: Vue checks the names against no item type.
    ] as any,
    slots: Object as SlotsType<{ default?: (scope: { item: unknown; index: number }) => VNode[] }>,
  },
) as unknown as new <T>(
  props: PresenceGroupProps<T>,
) => {
  $props: PresenceGroupProps<T>;
  $slots: { default?: (scope: { item: T; index: number }) => VNode[] };
};
