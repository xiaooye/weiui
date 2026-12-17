"use client";
/*
 * Message (docs/design/ai-components.md §6.2), unstyled: one turn by one author, an `article`.
 * Inside a MessageList it carries its place (`aria-posinset`), the list's roving tab stop and
 * keys. `MessageBody` maps the message's parts to renderers.
 */
import { describeDiagnostic, mergeDOMProps, warnOnce } from "@weiui/core";
import { type MessagePart, type MessageRole, messagePartKeys } from "@weiui/core/ai";
import {
  Fragment,
  forwardRef,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { mergeRefs } from "../../../../headless/utils/merge-refs";
import { useMessageListContext } from "../MessageList/MessageList";
import { StreamingText } from "../StreamingText/StreamingText";
import { MessageContext, useMessageContext } from "./message-context";
import { type UseMessageOptions, useMessage } from "./use-message";

export interface MessageProps
  extends UseMessageOptions,
    Omit<HTMLAttributes<HTMLElement>, "id" | "role"> {
  /**
   * Its place among the loaded messages, from 0. Inside a MessageList, give it: without it the
   * place is read from the page after the first render (and a server render has no tab stop).
   */
  index?: number;
  children?: ReactNode;
}

const messageSelector = '[data-wui-component="message"][data-part="root"]';
const listSelector = '[data-wui-component="message-list"][data-part="content"]';

export const Message = forwardRef<HTMLElement, MessageProps>(
  ({ id, role, status, authorName, error, announce, index, children, ...props }, ref) => {
    const controller = useMessage({ id, role, status, authorName, error, announce });
    const list = useMessageListContext();
    const element = useRef<HTMLElement | null>(null);
    const merged = useMemo(() => mergeRefs(ref, element), [ref]);
    const [found, setFound] = useState<number | undefined>(undefined);
    const place = index ?? found;
    const arrived = useRef(false);

    useLayoutEffect(() => {
      if (index !== undefined || element.current === null) return;
      const content = element.current.closest(listSelector);
      if (content === null) return;
      setFound(Array.from(content.querySelectorAll(messageSelector)).indexOf(element.current));
    });

    // Once, when the message mounts with its place known: did it arrive live, at the end?
    const decided = useRef(false);
    useLayoutEffect(() => {
      if (decided.current || list === null || place === undefined) return;
      decided.current = true;
      if (!list.arrival(place)) return;
      arrived.current = true;
      list.appended(role);
      controller.arrived();
    }, [list, place, role, controller]);

    const domId = controller.getRootProps().attributes?.id;
    useEffect(() => {
      if (list === null || typeof domId !== "string") return;
      return list.register(domId);
    }, [list, domId]);

    const own = controller.getRootProps();
    const item = list !== null && place !== undefined ? list.controller.getItemProps(place) : {};
    return (
      <MessageContext.Provider value={{ controller, arrived }}>
        <article ref={merged} {...domProps(mergeDOMProps(own, item), props)}>
          {children}
        </article>
      </MessageContext.Provider>
    );
  },
);
Message.displayName = "Message";

export interface MessageAuthorProps extends HTMLAttributes<HTMLDivElement> {}

/** The author's name: the message's name. "You" / "Assistant" by role when none is given. */
export const MessageAuthor = forwardRef<HTMLDivElement, MessageAuthorProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useMessageContext("MessageAuthor");
    return (
      <div ref={ref} {...domProps(controller.getAuthorProps(), props)}>
        {children ?? controller.getAuthorName()}
      </div>
    );
  },
);
MessageAuthor.displayName = "MessageAuthor";

export interface MessageAvatarProps extends HTMLAttributes<HTMLElement> {
  /** An image: rendered as `img` with `alt=""` (the name is in the author part). */
  src?: string;
  imgProps?: ImgHTMLAttributes<HTMLImageElement>;
}

/** Decoration beside the author: an image, or initials or an icon as children. */
export const MessageAvatar = forwardRef<HTMLElement, MessageAvatarProps>(
  ({ src, imgProps, children, ...props }, ref) => {
    const { controller } = useMessageContext("MessageAvatar");
    if (src !== undefined)
      return (
        <img
          ref={ref as never}
          src={src}
          {...domProps(controller.getAvatarProps(true), { ...props, ...imgProps })}
          alt=""
        />
      );
    return (
      <div ref={ref as never} {...domProps(controller.getAvatarProps(), props)}>
        {children}
      </div>
    );
  },
);
MessageAvatar.displayName = "MessageAvatar";

export interface MessageStatusProps extends HTMLAttributes<HTMLDivElement> {}

/** "Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise. */
export const MessageStatus = forwardRef<HTMLDivElement, MessageStatusProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useMessageContext("MessageStatus");
    const text = controller.getStatusText();
    if (text === undefined && children === undefined) return null;
    return (
      <div ref={ref} {...domProps(controller.getStatusProps(), props)}>
        {children ?? text}
      </div>
    );
  },
);
MessageStatus.displayName = "MessageStatus";

export interface MessageActionsProps extends HTMLAttributes<HTMLDivElement> {}

/** A group named "Message actions": copy, retry, edit, feedback. */
export const MessageActions = forwardRef<HTMLDivElement, MessageActionsProps>((props, ref) => {
  const { controller } = useMessageContext("MessageActions");
  return <div ref={ref} {...domProps(controller.getActionsProps(), props)} />;
});
MessageActions.displayName = "MessageActions";

export interface MessageTimeProps extends HTMLAttributes<HTMLTimeElement> {
  /** The machine-readable time (`createdAt`). */
  dateTime?: string;
}

/** When it was written; the text is the consumer's. */
export const MessageTime = forwardRef<HTMLTimeElement, MessageTimeProps>(
  ({ dateTime, ...props }, ref) => {
    const { controller } = useMessageContext("MessageTime");
    const { datetime, ...rest } = domProps(controller.getTimeProps(dateTime)) as Record<
      string,
      unknown
    >;
    return <time ref={ref} {...rest} dateTime={datetime as string | undefined} {...props} />;
  },
);
MessageTime.displayName = "MessageTime";

export type MessagePartRenderers = {
  [Type in MessagePart["type"]]?: (
    part: Extract<MessagePart, { type: Type }>,
    index: number,
  ) => ReactNode;
};

export interface MessageBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** The message's parts, rendered by `render`; text parts by StreamingText unless given. */
  parts?: readonly MessagePart[];
  /** A renderer per part type. A type without one reports WUI204 and renders nothing. */
  render?: MessagePartRenderers;
}

/** The message's content: children, or its parts mapped through `render`. */
export const MessageBody = forwardRef<HTMLDivElement, MessageBodyProps>(
  ({ parts, render, children, ...props }, ref) => {
    const { controller } = useMessageContext("MessageBody");
    const role = controller.getRootProps().attributes?.["data-role"] as MessageRole | undefined;
    // Keys from Core: a part's own id where it has one, else its type and place among that type.
    const keys = useMemo(() => messagePartKeys(parts ?? []), [parts]);
    return (
      <div ref={ref} {...domProps(controller.getBodyProps(), props)}>
        {children}
        {parts?.map((part, index) => {
          const key = keys[index];
          const renderer = render?.[part.type] as
            | ((part: MessagePart, index: number) => ReactNode)
            | undefined;
          if (renderer !== undefined) return <Fragment key={key}>{renderer(part, index)}</Fragment>;
          if (part.type === "text")
            return (
              <StreamingText
                key={key}
                text={part.text}
                streaming={part.state === "streaming"}
                citations={part.citations}
                markdown={role !== "user"}
              />
            );
          warnOnce(
            "WUI204",
            describeDiagnostic(
              `MessageBody has no renderer for a "${part.type}" part`,
              `pass \`render={{ "${part.type}": (part) => … }}\`, or leave such parts out`,
            ),
          );
          return null;
        })}
      </div>
    );
  },
);
MessageBody.displayName = "MessageBody";
