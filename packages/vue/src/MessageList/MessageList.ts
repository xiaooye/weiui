// Generated from packages/core/src/blueprint/components/ai/message-list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b62ee382fac29ff1
import { createMessageListController, type MessageListController } from "@weiui/core/ai";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps, useListens, without } from "../binding/part-props";
import { withAiProvider } from "../binding/provider";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const MessageListContext =
  /* @__PURE__ */ createContext<BindingOf<MessageListController>>("MessageList");

/**
 * Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot
 * replaces the jump button's visible label.
 */
export const MessageList = /* @__PURE__ */ withAiProvider(
  /* @__PURE__ */ defineComponent({
    name: "WuiMessageList",
    inheritAttrs: false,
    props: {
      /** The ID its parts' IDs are derived from. Generated when absent. */
      id: String,
      /** How many messages are loaded. */
      count: { type: Number, required: true },
      /** How many messages the whole conversation has, when known. */
      total: Number,
      /** Whether earlier messages can still be loaded. */
      moreHistory: { type: Boolean, default: false },
      /** Whether earlier messages are being loaded now. */
      loadingHistory: { type: Boolean, default: false },
      /** How close to the start, in pixels, asks for history. */
      historyThreshold: { type: Number, default: 400 },
      /** How close to the end, in pixels, still counts as at the end. */
      stickThreshold: { type: Number, default: 48 },
      /**
       * The list's name. Without it, the `aria-label` written on the list; else "Conversation".
       * Ignored with `labelledBy`.
       */
      label: String,
      /**
       * The IDs of the elements that name the list, over `label`. Without it, the `aria-labelledby`
       * written on the list.
       */
      labelledBy: String,
      /**
       * How much of a response is spoken; the provider's when absent (the provider it renders is
       * given it).
       */
      announce: { type: String as PropType<"status" | "sentences" | "complete"> },
    },
    emits: {
      loadHistory: () => true,
      stuckChange: (_stuck: boolean) => true,
      requestVisible: (_index: number) => true,
      leave: (_direction: "before" | "after") => true,
    },
    slots: Object as SlotsType<{ default?: () => VNode[]; jumpToLatest?: () => VNode[] }>,
    setup(props, { attrs, emit, slots }) {
      const listens = useListens();
      const env = useConfig();
      const readReducedMotion = useReducedMotion();
      const generatedId = useId();
      const scroller = ref<HTMLElement | null>(null);
      const content = ref<HTMLElement | null>(null);
      const binding = bindController(() =>
        createMessageListController({
          id: props.id ?? generatedId,
          label: () => props.label ?? (attrs["aria-label"] as string | undefined),
          labelledBy: () => props.labelledBy ?? (attrs["aria-labelledby"] as string | undefined),
          count: () => props.count,
          total: () => props.total,
          moreHistory: () => props.moreHistory,
          loadingHistory: () => props.loadingHistory,
          historyThreshold: props.historyThreshold,
          stickThreshold: props.stickThreshold,
          announce: () => props.announce ?? env().announce,
          onLoadHistory: () => emit("loadHistory"),
          onStuckChange: (stuck: boolean) => emit("stuckChange", stuck),
          onRequestVisible: (index: number) => emit("requestVisible", index),
          onLeave: listens("leave")
            ? (direction: "before" | "after") => emit("leave", direction)
            : undefined,
          strings: () => env().strings?.ai,
          locale: () => env().locale,
          announcer: env().announcer,
          reducedMotion: () => readReducedMotion(),
        }),
      );
      MessageListContext.provide(binding);
      whileOn(
        () => true,
        () => binding.read().observe(scroller.value, content.value),
      );
      useSync(
        () => [props.count, props.loadingHistory],
        () => binding.read().sync(),
      );
      return () => {
        const controller = binding.read();
        return h(
          "div",
          {
            ...partProps(
              controller.getRootProps(),
              without(attrs, ["aria-describedby", "aria-label", "aria-labelledby"]),
            ),
            class: [attrs.class],
          },
          [
            h(
              "div",
              {
                ...partProps(controller.getScrollerProps(), {
                  "aria-describedby": attrs["aria-describedby"] as string | undefined,
                }),
                ref: scroller,
              },
              h("div", { ...partProps(controller.getContentProps()), ref: content }, [
                h(
                  "div",
                  { ...partProps(controller.getHistoryStatusProps()) },
                  controller.getHistoryStatusText(),
                ),
                slots.default?.(),
              ]),
            ),
            h(
              "button",
              { ...partProps(controller.getJumpToLatestProps()) },
              slots.jumpToLatest?.() ?? controller.getJumpToLatestLabel(),
            ),
          ],
        );
      };
    },
  }),
);
