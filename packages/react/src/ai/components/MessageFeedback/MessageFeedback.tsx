// Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6d10e2bcdac4f71f
"use client";
import type { CollectionItem } from "@weiui/core";
import type {
  FeedbackValue,
  MessageFeedbackController,
  MessageFeedbackSubmission,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useMessageFeedback } from "../../../ai/headless/activity/MessageFeedback/use-message-feedback";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";

/** What MessageFeedback gives its parts: a new object each render, so that each reads the controller afresh. */
const MessageFeedbackContext = /* @__PURE__ */ createContext<{
  readonly controller: MessageFeedbackController;
} | null>(null);

/**
 * Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots
 * replace their icons, its content the reason form.
 */
export interface MessageFeedbackProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "askReasonFor"
    | "children"
    | "comment"
    | "defaultValue"
    | "downIcon"
    | "onSubmit"
    | "onValueChange"
    | "reasons"
    | "upIcon"
    | "value"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: FeedbackValue;
  /** The value at first, while it holds its own state. */
  defaultValue?: FeedbackValue;
  /** Ready-made reasons to choose from. */
  reasons?: readonly CollectionItem[];
  /** Which value asks for a reason. */
  askReasonFor?: "down" | "both" | "none";
  /** Whether the form has a comment field. */
  comment?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: FeedbackValue) => void;
  /** Called as it is submited. */
  onSubmit?: (submission: MessageFeedbackSubmission) => void;
  /** The content of its `upIcon` slot. */
  upIcon?: ReactNode;
  /** The content of its `downIcon` slot. */
  downIcon?: ReactNode;
  /** Custom feedback content replacing the default reason controls. */
  children?: ReactNode;
}

/**
 * Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots
 * replace their icons, its content the reason form.
 */
export const MessageFeedback = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageFeedbackProps>(function MessageFeedback(
    {
      value,
      defaultValue,
      reasons,
      askReasonFor = "down",
      comment = true,
      onValueChange,
      onSubmit,
      upIcon,
      downIcon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useMessageFeedback({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      reasons,
      askReasonFor,
      comment,
      onSubmit: (submission: MessageFeedbackSubmission) => onSubmit?.(submission),
    });
    return (
      <MessageFeedbackContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <button {...domProps<ComponentPropsWithoutRef<"button">>(controller.getUpProps())}>
            <span aria-hidden="true">{upIcon ?? "👍"}</span>
          </button>
          <button {...domProps<ComponentPropsWithoutRef<"button">>(controller.getDownProps())}>
            <span aria-hidden="true">{downIcon ?? "👎"}</span>
          </button>
          {children ?? <MessageFeedbackReasons />}
          {!controller.getThanksProps()?.attributes?.hidden ? (
            <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getThanksProps())}>
              {controller.getTexts()?.thanks}
            </p>
          ) : null}
        </div>
      </MessageFeedbackContext.Provider>
    );
  }),
  { displayName: "MessageFeedback" },
);

/**
 * The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked
 * for.
 */
export interface MessageFeedbackReasonsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked
 * for.
 */
export const MessageFeedbackReasons = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MessageFeedbackReasonsProps>(
    function MessageFeedbackReasons({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(MessageFeedbackContext),
        "MessageFeedback",
        "MessageFeedbackReasons",
      );
      const controller = root.controller;
      if (controller.getFormProps()?.attributes?.hidden) return null;
      return (
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getFormProps(), rest)}
          className={className}
        >
          <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getReasonLabelProps())}>
            {controller.getTexts()?.reasonLabel}
          </p>
          {controller.getReasons()?.length ? (
            <div {...domProps<ComponentPropsWithoutRef<"div">>(controller.getReasonsProps())}>
              {controller.getReasons().map((reason) => (
                <Fragment key={reason.value}>
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(
                      controller.getReasonProps(reason.value),
                    )}
                  >
                    {reason.label}
                  </button>
                </Fragment>
              ))}
            </div>
          ) : null}
          {!controller.getCommentProps()?.attributes?.hidden ? (
            <textarea
              {...domProps<ComponentPropsWithoutRef<"textarea">>(controller.getCommentProps())}
            />
          ) : null}
          <button {...domProps<ComponentPropsWithoutRef<"button">>(controller.getSubmitProps())}>
            {controller.getTexts()?.submit}
          </button>
        </div>
      );
    },
  ),
  { displayName: "MessageFeedbackReasons" },
);
