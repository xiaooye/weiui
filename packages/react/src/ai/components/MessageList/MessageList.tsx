// Generated from packages/core/src/blueprint/components/ai/message-list.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 34e3472eb734e3ac
"use client";
import type { MessageListController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useMessageList } from "../../../ai/headless/conversation/MessageList/use-message-list";
import { AiProviderWhenAlone } from "../../../ai/headless/shared/ai-provider-when-alone";
import { useFollowing } from "../../../headless/hooks/use-page";
import { domProps } from "../../../headless/utils/dom-props";
import { useProvided } from "../../../provider/config";

/** What MessageList gives its parts: a new object each render, so that each reads the controller afresh. */
export const MessageListContext = /* @__PURE__ */ createContext<{
  readonly controller: MessageListController;
} | null>(null);

/**
 * Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot
 * replaces the jump button's visible label.
 */
export interface MessageListProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "announce"
    | "children"
    | "count"
    | "historyThreshold"
    | "jumpToLatest"
    | "label"
    | "labelledBy"
    | "loadingHistory"
    | "moreHistory"
    | "onLeave"
    | "onLoadHistory"
    | "onRequestVisible"
    | "onStuckChange"
    | "stickThreshold"
    | "total"
  > {
  /** How many messages are loaded. */
  count: number;
  /** How many messages the whole conversation has, when known. */
  total?: number;
  /** Whether earlier messages can still be loaded. */
  moreHistory?: boolean;
  /** Whether earlier messages are being loaded now. */
  loadingHistory?: boolean;
  /** How close to the start, in pixels, asks for history. */
  historyThreshold?: number;
  /** How close to the end, in pixels, still counts as at the end. */
  stickThreshold?: number;
  /**
   * The list's name. Without it, the `aria-label` written on the list; else "Conversation". Ignored
   * with `labelledBy`.
   */
  label?: string;
  /**
   * The IDs of the elements that name the list, over `label`. Without it, the `aria-labelledby`
   * written on the list.
   */
  labelledBy?: string;
  /**
   * How much of a response is spoken; the provider's when absent (the provider it renders is given
   * it).
   */
  announce?: "status" | "sentences" | "complete";
  /** Handles the loadHistory event. */
  onLoadHistory?: () => void;
  /** Handles the stuckChange event. */
  onStuckChange?: (stuck: boolean) => void;
  /** Handles the requestVisible event. */
  onRequestVisible?: (index: number) => void;
  /** Handles the leave event. */
  onLeave?: (direction: "before" | "after") => void;
  /** The content of its `jumpToLatest` slot. */
  jumpToLatest?: ReactNode;
  /** Messages displayed in the conversation list. */
  children?: ReactNode;
}

const MessageListOwn = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageListProps>(function MessageListOwn(
    {
      count,
      total,
      moreHistory = false,
      loadingHistory = false,
      historyThreshold = 400,
      stickThreshold = 48,
      label,
      labelledBy,
      announce,
      onLoadHistory,
      onStuckChange,
      onRequestVisible,
      onLeave,
      jumpToLatest,
      "aria-describedby": attrAriaDescribedby,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const scrollerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const controller = useMessageList({
      id: rest.id,
      label: label ?? attrAriaLabel,
      labelledBy: labelledBy ?? attrAriaLabelledby,
      count,
      total,
      moreHistory,
      loadingHistory,
      historyThreshold,
      stickThreshold,
      announce: announce ?? weiui.announce,
      onLoadHistory: () => onLoadHistory?.(),
      onStuckChange: (stuck: boolean) => onStuckChange?.(stuck),
      onRequestVisible: (index: number) => onRequestVisible?.(index),
      onLeave:
        onLeave !== undefined ? (direction: "before" | "after") => onLeave?.(direction) : undefined,
    });
    useEffect(() => {
      const release: unknown = controller.observe(scrollerRef.current, contentRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = [count, loadingHistory];
    useFollowing(effect1, () => controller.sync());
    return (
      <MessageListContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <div
            ref={scrollerRef}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getScrollerProps(), {
              "aria-describedby": attrAriaDescribedby,
            })}
          >
            <div
              ref={contentRef}
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps())}
            >
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHistoryStatusProps())}
              >
                {controller.getHistoryStatusText()}
              </div>
              {children}
            </div>
          </div>
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getJumpToLatestProps())}
          >
            {jumpToLatest ?? controller.getJumpToLatestLabel()}
          </button>
        </div>
      </MessageListContext.Provider>
    );
  }),
  { displayName: "MessageList" },
);

/**
 * Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot
 * replaces the jump button's visible label.
 */
export const MessageList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageListProps>(function MessageList(props, ref) {
    return (
      <AiProviderWhenAlone announce={props.announce}>
        <MessageListOwn {...props} ref={ref} />
      </AiProviderWhenAlone>
    );
  }),
  { displayName: "MessageList" },
);
