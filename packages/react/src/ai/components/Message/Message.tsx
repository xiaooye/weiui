// Generated from packages/core/src/blueprint/components/ai/message.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 5d24c24b65a24dfb
"use client";
import type {
  MessageStatus as CoreMessageStatus,
  MessageController,
  MessagePart,
  MessageRole,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
} from "react";
import { useMessage } from "../../../ai/headless/conversation/Message/use-message";
import { useSteady } from "../../../headless/hooks/use-core-controller";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { Slot } from "../../../headless/utils/slot";
import { useProvided } from "../../../provider/config";
import { MessageListContext } from "../MessageList/MessageList";
import { StreamingText } from "../StreamingText/StreamingText";

/** What Message gives its parts: the same object until something they read changes. */
export const MessageContext = /* @__PURE__ */ createContext<{
  readonly controller: MessageController;
  readonly role: MessageRole;
} | null>(null);

/**
 * Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's
 * position, Tab stop and keys are on it.
 */
export interface MessageProps
  extends Omit<
    ComponentPropsWithoutRef<"article">,
    "announce" | "asChild" | "authorName" | "children" | "error" | "index" | "role" | "status"
  > {
  role: MessageRole;
  status?: CoreMessageStatus;
  /** The author's name; `message.author.<role>` when absent. */
  authorName?: string;
  /** What went wrong, for the `error` status. */
  error?: { message: string };
  /** Its place among the list's loaded messages, from 0. */
  index?: number;
  /** How its status is spoken; the provider's when absent. */
  announce?: "status" | "sentences" | "complete";
  /** MessageAuthor, MessageAvatar, MessageBody, MessageStatus and other message parts. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's
 * position, Tab stop and keys are on it.
 */
export const Message = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, MessageProps>(function Message(
    {
      role,
      status = "complete",
      authorName,
      error,
      index,
      announce,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const messageList = useContext(MessageListContext);
    const controller = useMessage({
      id: rest.id,
      role,
      status,
      authorName,
      error,
      announce: announce ?? weiui.announce,
      list: messageList?.controller,
      index,
    });
    useEffect(() => {
      const release: unknown = controller.placed();
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const provided = useSteady({ controller, role: role }, [
      controller,
      weiui,
      role,
      authorName,
      controller.getState().status,
    ]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"article">>(controller.getRootProps(), rest),
      className,
    } as const;
    return (
      <MessageContext.Provider value={provided}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <article ref={ref} {...elementProps}>
            {children}
          </article>
        )}
      </MessageContext.Provider>
    );
  }),
  { displayName: "Message" },
);

/** The author's name, the message's name: "You" or "Assistant" by role when none is given. */
export interface MessageAuthorProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom author name; defaults to the name derived by the controller. */
  children?: ReactNode;
}

/** The author's name, the message's name: "You" or "Assistant" by role when none is given. */
export const MessageAuthor = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageAuthorProps>(function MessageAuthor(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageAuthor");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getAuthorProps(), rest)}
        className={className}
      >
        {children ?? controller.getAuthorName()}
      </div>
    );
  }),
  { displayName: "MessageAuthor" },
);

/**
 * Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part),
 * or initials or an icon as content.
 */
export interface MessageAvatarProps
  extends Omit<ComponentPropsWithoutRef<"img">, "children" | "src"> {
  /** URL of the image representing the message author. */
  src?: string;
  /** Custom visual representation of the author when an image is not supplied. */
  children?: ReactNode;
}

/**
 * Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part),
 * or initials or an icon as content.
 */
export const MessageAvatar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLImageElement, MessageAvatarProps>(function MessageAvatar(
    { src, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageAvatar");
    const controller = root.controller;
    return src != null ? (
      <img
        ref={ref}
        alt=""
        {...domProps<ComponentPropsWithoutRef<"img">>(controller.getAvatarProps(true), {
          ...rest,
          src,
        })}
        className={className}
      />
    ) : (
      <div
        ref={ref as Ref<HTMLDivElement>}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getAvatarProps(false), rest)}
        className={className}
      >
        {children}
      </div>
    );
  }),
  { displayName: "MessageAvatar" },
);

/** "Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise. */
export interface MessageStatusProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom status text; defaults to the controller's status label. */
  children?: ReactNode;
}

/** "Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise. */
export const MessageStatus = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageStatusProps>(function MessageStatus(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageStatus");
    const controller = root.controller;
    if (!(children != null || controller.getStatusText() != null)) return null;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getStatusProps(), rest)}
        className={className}
      >
        {children ?? controller.getStatusText()}
      </div>
    );
  }),
  { displayName: "MessageStatus" },
);

/** A group named "Message actions": copy, retry, edit, feedback. */
export interface MessageActionsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Actions associated with this message. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** A group named "Message actions": copy, retry, edit, feedback. */
export const MessageActions = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageActionsProps>(function MessageActions(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageActions");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getActionsProps(), rest),
      className,
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "MessageActions" },
);

/** When it was written; the text is the consumer's. */
export interface MessageTimeProps
  extends Omit<ComponentPropsWithoutRef<"time">, "asChild" | "children" | "dateTime"> {
  /** The machine-readable time (`createdAt`). */
  dateTime?: string;
  /** Visible timestamp or other time content. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** When it was written; the text is the consumer's. */
export const MessageTime = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLTimeElement, MessageTimeProps>(function MessageTime(
    { dateTime, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageTime");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"time">>(controller.getTimeProps(dateTime), rest),
      className,
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <time ref={ref} {...elementProps}>
        {children}
      </time>
    );
  }),
  { displayName: "MessageTime" },
);

/**
 * The message's content: its children, then its `parts`. A text part renders through
 * StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{
 * part, index }`).
 */
export interface MessageBodyProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "part" | "parts"> {
  /** The message's parts. */
  parts?: readonly MessagePart[];
  /** The content of its `part` slot, or a function of what it gives that content. */
  part?:
    | ReactNode
    | ((scope: {
        part: NonNullable<readonly MessagePart[] | undefined> extends readonly (infer Each)[]
          ? Each
          : unknown;
        index: number;
      }) => ReactNode);
  /** Message content rendered before the structured message parts. */
  children?: ReactNode;
}

/**
 * The message's content: its children, then its `parts`. A text part renders through
 * StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{
 * part, index }`).
 */
export const MessageBody = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageBodyProps>(function MessageBody(
    { parts, part, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MessageContext), "Message", "MessageBody");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBodyProps(), rest)}
        className={className}
      >
        {children}
        {parts != null
          ? parts.map((entry, at) => (
              <Fragment
                key={
                  entry.type === undefined || at === undefined ? undefined : `${entry.type}:${at}`
                }
              >
                {(typeof part === "function" ? part({ part: entry, index: at }) : part) ??
                  (entry.type === "text" ? (
                    <StreamingText
                      text={entry.text}
                      streaming={entry.state === "streaming"}
                      citations={entry.citations}
                      markdown={!(root.role === "user")}
                    />
                  ) : null)}
              </Fragment>
            ))
          : null}
      </div>
    );
  }),
  { displayName: "MessageBody" },
);
