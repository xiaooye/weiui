// Generated from packages/core/src/blueprint/components/ai/message.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated ebc3a45135ba5536
import {
  type MessageStatus as CoreMessageStatus,
  createMessageController,
  type MessageController,
  type MessagePart,
  type MessageRole,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { createContext } from "../binding/context";
import { useSync, whileOn } from "../binding/page";
import { partProps } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { MessageListContext } from "../MessageList/MessageList";
import { StreamingText } from "../StreamingText/StreamingText";

export const MessageContext = createContext<
  BindingOf<MessageController> & { readonly role: () => MessageRole }
>("Message");

/**
 * Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's
 * position, Tab stop and keys are on it.
 */
export const Message = defineComponent({
  name: "WuiMessage",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    role: { type: String as PropType<MessageRole>, required: true },
    status: { type: String as PropType<CoreMessageStatus>, default: "complete" },
    /** The author's name; `message.author.<role>` when absent. */
    authorName: String,
    /** What went wrong, for the `error` status. */
    error: { type: Object as PropType<{ message: string }> },
    /** Its place among the list's loaded messages, from 0. */
    index: Number,
    /** How its status is spoken; the provider's when absent. */
    announce: { type: String as PropType<"status" | "sentences" | "complete"> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useWeiUI();
    const generatedId = useId();
    const messageList = MessageListContext.optional();
    const binding = bindController(() =>
      createMessageController({
        id: props.id ?? generatedId,
        role: () => props.role,
        status: () => props.status,
        authorName: () => props.authorName,
        error: () => props.error,
        announce: () => props.announce ?? env.announce(),
        list: () => messageList?.read(),
        index: () => props.index,
        strings: () => env.strings("ai"),
        locale: () => env.locale(),
        announcer: env.announcer(),
        reducedMotion: () => env.reducedMotion(),
      }),
    );
    MessageContext.provide({ ...binding, role: () => props.role });
    useSync(
      () => props.status,
      (value) => binding.controller.syncStatus(value),
    );
    whileOn(
      () => true,
      () => binding.read().placed(),
    );
    return () => {
      const controller = binding.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getRootProps(), attrs),
            class: [attrs.class],
          })
        : h(
            "article",
            { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

/** The author's name, the message's name: "You" or "Assistant" by role when none is given. */
export const MessageAuthor = defineComponent({
  name: "WuiMessageAuthor",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = MessageContext.use("MessageAuthor");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getAuthorProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getAuthorName(),
      );
    };
  },
});

/**
 * Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part),
 * or initials or an icon as content.
 */
export const MessageAvatar = defineComponent({
  name: "WuiMessageAvatar",
  inheritAttrs: false,
  props: {
    src: String,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = MessageContext.use("MessageAvatar");
    return () => {
      const controller = root.read();
      return props.src !== undefined
        ? h("img", {
            ...partProps(controller.getAvatarProps(true), { ...attrs, src: props.src }),
            class: [attrs.class],
          })
        : h(
            "div",
            { ...partProps(controller.getAvatarProps(false), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

/** "Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise. */
export const MessageStatus = defineComponent({
  name: "WuiMessageStatus",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = MessageContext.use("MessageStatus");
    return () => {
      const controller = root.read();
      if (!(slots.default !== undefined || controller.getStatusText() !== undefined)) return null;
      return h(
        "div",
        { ...partProps(controller.getStatusProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getStatusText(),
      );
    };
  },
});

/** A group named "Message actions": copy, retry, edit, feedback. */
export const MessageActions = defineComponent({
  name: "WuiMessageActions",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = MessageContext.use("MessageActions");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getActionsProps(), attrs),
            class: [attrs.class],
          })
        : h(
            "div",
            { ...partProps(controller.getActionsProps(), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

/** When it was written; the text is the consumer's. */
export const MessageTime = defineComponent({
  name: "WuiMessageTime",
  inheritAttrs: false,
  props: {
    /** The machine-readable time (`createdAt`). */
    dateTime: String,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = MessageContext.use("MessageTime");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTimeProps(props.dateTime), attrs),
            class: [attrs.class],
          })
        : h(
            "time",
            { ...partProps(controller.getTimeProps(props.dateTime), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

/**
 * The message's content: its children, then its `parts`. A text part renders through
 * StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{
 * part, index }`).
 */
export const MessageBody = defineComponent({
  name: "WuiMessageBody",
  inheritAttrs: false,
  props: {
    /** The message's parts. */
    parts: { type: Array as PropType<readonly MessagePart[]> },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
    part?: (scope: {
      part: NonNullable<readonly MessagePart[] | undefined> extends readonly (infer Each)[]
        ? Each
        : unknown;
      index: number;
    }) => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const root = MessageContext.use("MessageBody");
    return () => {
      const controller = root.read();
      return h("div", { ...partProps(controller.getBodyProps(), attrs), class: [attrs.class] }, [
        slots.default?.(),
        props.parts !== undefined
          ? props.parts.map((entry, at) =>
              h(
                Fragment,
                {
                  key:
                    entry?.type === undefined || at === undefined
                      ? undefined
                      : `${entry?.type}:${at}`,
                },
                [
                  slots.part?.({ part: entry, index: at }) ?? [
                    entry?.type === "text"
                      ? h(StreamingText, {
                          text: entry?.text,
                          streaming: entry?.state === "streaming",
                          citations: entry?.citations,
                          markdown: !(root.role() === "user"),
                        })
                      : null,
                  ],
                ],
              ),
            )
          : null,
      ]);
    };
  },
});
