// Generated from packages/core/src/blueprint/components/ai/message-list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 7166a237c8e376e3
import { createMessageListController, type MessageListController } from "@weiui/core/ai";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useSync, whileOn } from "../binding/page";
import { partProps, useListens } from "../binding/part-props";
import { useWeiUI, withAiProvider } from "../binding/provider";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const MessageListContext = createContext<BindingOf<MessageListController>>("MessageList");

/**
 * Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot
 * replaces the jump button's visible label.
 */
export const MessageList = withAiProvider(
  defineComponent({
    name: "WuiMessageList",
    inheritAttrs: false,
    props: {
      /** The ID its parts' IDs are derived from. Generated when absent. */
      id: String,
      /** The list's name. */
      label: String,
      /** The id of the element that names the list. */
      labelledBy: String,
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
      const env = useWeiUI();
      const generatedId = useId();
      const scroller = ref<HTMLElement | null>(null);
      const content = ref<HTMLElement | null>(null);
      const binding = bindController(() =>
        createMessageListController({
          id: props.id ?? generatedId,
          label: () => props.label,
          labelledBy: () => props.labelledBy,
          count: () => props.count,
          total: () => props.total,
          moreHistory: () => props.moreHistory,
          loadingHistory: () => props.loadingHistory,
          historyThreshold: props.historyThreshold,
          stickThreshold: props.stickThreshold,
          announce: () => props.announce ?? env.announce(),
          onLoadHistory: () => emit("loadHistory"),
          onStuckChange: (stuck: boolean) => emit("stuckChange", stuck),
          onRequestVisible: (index: number) => emit("requestVisible", index),
          onLeave: listens("leave")
            ? (direction: "before" | "after") => emit("leave", direction)
            : undefined,
          strings: () => env.strings("ai"),
          locale: () => env.locale(),
          announcer: env.announcer(),
          reducedMotion: () => env.reducedMotion(),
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
        return h("div", { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] }, [
          h(
            "div",
            { ...partProps(controller.getScrollerProps()), ref: scroller },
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
        ]);
      };
    },
  }),
);
