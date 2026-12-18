"use client";
import { describeDiagnostic, warnOnce } from "@weiui/core";
/*
 * MessageList (docs/design/ai-components.md §6.1), unstyled: the conversation's log. It renders
 * root › scroller › content (history status, then the messages) and the jump-to-latest button,
 * and an `AiProvider` around itself when none is above it. The messages are the consumer's
 * `Message` elements; each finds the list through context.
 */
import {
  applyScrollInstruction,
  type MessageListController,
  type MessageListState,
  type MessageRole,
  scrollMetricsOf,
} from "@weiui/core/ai";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { getFocusableElements } from "../../../../headless/utils/focus";
import { mergeRefs } from "../../../../headless/utils/merge-refs";
import { AiProvider, useAiConfig } from "../../shared/ai-provider";
import { type UseMessageListOptions, useMessageList } from "./use-message-list";

export interface MessageListContextValue {
  controller: MessageListController;
  /** The list's state: a new context value when it changes, so every message renders again. */
  state: MessageListState;
  /** Whether the message at `index`, mounting now, arrived live (not history, not hydration). */
  arrival(index: number): boolean;
  /** A message arrived at the end: a user's sticks to the end, another counts as unseen. */
  appended(role: MessageRole): void;
  /** Registers a message's ID; two alike report WUI202. Returns the unregister. */
  register(id: string): () => void;
}

export const MessageListContext = createContext<MessageListContextValue | null>(null);

/** The list a `Message` sits in, or `null` for a message on its own. */
export function useMessageListContext(): MessageListContextValue | null {
  return useContext(MessageListContext);
}

export interface MessageListProps
  extends UseMessageListOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "id"> {
  children?: ReactNode;
  /** Props for the scroller (`role="log"`). */
  scrollerProps?: HTMLAttributes<HTMLDivElement>;
  /** Props for the jump-to-latest button; `children` replaces its visible label. */
  jumpToLatestProps?: ButtonHTMLAttributes<HTMLButtonElement>;
}

/** Moves focus to the first focusable element after (or the last before) `root`. */
function leaveFrom(root: HTMLElement | null, direction: "before" | "after") {
  if (root === null) return;
  const all = getFocusableElements(root.ownerDocument.body).filter(
    (element) => !root.contains(element),
  );
  const following = (element: HTMLElement) =>
    (root.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  const target =
    direction === "after"
      ? all.find(following)
      : all.filter((element) => !following(element)).pop();
  target?.focus();
}

const MessageListInner = forwardRef<HTMLDivElement, MessageListProps>(
  (
    {
      id,
      label,
      labelledBy,
      count,
      total,
      moreHistory,
      loadingHistory,
      historyThreshold,
      stickThreshold,
      announce,
      onLoadHistory,
      onStuckChange,
      onRequestVisible,
      onLeave,
      scrollerProps,
      jumpToLatestProps,
      children,
      ...props
    },
    ref,
  ) => {
    const root = useRef<HTMLDivElement | null>(null);
    const scroller = useRef<HTMLDivElement | null>(null);
    const content = useRef<HTMLDivElement | null>(null);
    const mergedRoot = useMemo(() => mergeRefs(ref, root), [ref]);
    const controller = useMessageList({
      id,
      label,
      labelledBy,
      count,
      total,
      moreHistory,
      loadingHistory,
      historyThreshold,
      stickThreshold,
      announce,
      onLoadHistory,
      onStuckChange,
      onRequestVisible,
      onLeave: onLeave ?? ((direction) => leaveFrom(root.current, direction)),
    });

    // After every render, once the messages' own effects have run; a sync only when what it
    // compares changed, since a sync with nothing new would forget a pending `prepending()`.
    const synced = useRef<string | undefined>(undefined);
    useLayoutEffect(() => {
      const now = `${count}\u0000${loadingHistory ?? false}`;
      if (synced.current === now) return;
      synced.current = now;
      controller.sync();
    });

    // Growth of the messages, and of the view: Core says where the scroller goes.
    useEffect(() => {
      const element = scroller.current;
      if (element === null) return;
      const measure = () => {
        const instruction = controller.resized(scrollMetricsOf(element));
        if (instruction !== null) applyScrollInstruction(element, instruction);
      };
      measure();
      if (typeof ResizeObserver !== "function") return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      if (content.current !== null) observer.observe(content.current);
      return () => observer.disconnect();
    }, [controller]);

    const ids = useRef(new Map<string, number>());
    const state = controller.getState();
    const context = useMemo<MessageListContextValue>(
      () => ({
        controller,
        state,
        arrival: (index) => controller.arrival(index),
        appended: (role) => controller.messageAppended(role),
        register(messageId) {
          const seen = ids.current.get(messageId) ?? 0;
          ids.current.set(messageId, seen + 1);
          if (seen > 0)
            warnOnce(
              "WUI202",
              describeDiagnostic(
                `Two messages in one MessageList have the id "${messageId}"`,
                "give every message its own id (the message's id from your data)",
              ),
            );
          return () => {
            const left = (ids.current.get(messageId) ?? 1) - 1;
            if (left > 0) ids.current.set(messageId, left);
            else ids.current.delete(messageId);
          };
        },
      }),
      [controller, state],
    );

    const historyText = controller.getHistoryStatusText();
    const { children: jumpChildren, ...jumpProps } = jumpToLatestProps ?? {};
    return (
      <MessageListContext.Provider value={context}>
        <div ref={mergedRoot} {...domProps(controller.getRootProps(), props)}>
          <div ref={scroller} {...domProps(controller.getScrollerProps(), scrollerProps)}>
            <div ref={content} {...domProps(controller.getContentProps())}>
              <div {...domProps(controller.getHistoryStatusProps())}>{historyText}</div>
              {children}
            </div>
          </div>
          <button {...domProps(controller.getJumpToLatestProps(), jumpProps)}>
            {jumpChildren ?? controller.getJumpToLatestLabel()}
          </button>
        </div>
      </MessageListContext.Provider>
    );
  },
);

/**
 * The conversation's scrolling log. It stays at the newest message until the user scrolls away,
 * then offers "Jump to latest"; loads history upward without moving what the user sees; and
 * owns the announcer: it renders an `AiProvider` when none is above it.
 */
export const MessageList = forwardRef<HTMLDivElement, MessageListProps>((props, ref) => {
  const { provided } = useAiConfig();
  const list = <MessageListInner ref={ref} {...props} />;
  return provided ? list : <AiProvider announce={props.announce}>{list}</AiProvider>;
});
MessageList.displayName = "MessageList";
