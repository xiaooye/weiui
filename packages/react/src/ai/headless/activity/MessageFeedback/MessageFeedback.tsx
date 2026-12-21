"use client";
import type { MessageFeedbackController } from "@weiui/core/ai";
import {
  type ChangeEvent,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
} from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseMessageFeedbackOptions, useMessageFeedback } from "./use-message-feedback";

const FeedbackContext = createContext<{ controller: MessageFeedbackController } | null>(null);

export interface MessageFeedbackProps
  extends UseMessageFeedbackOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onSubmit"> {
  /** Icons for the two buttons (their names are "Good response" / "Bad response"). */
  upIcon?: ReactNode;
  downIcon?: ReactNode;
  /** @default the reason form (`MessageFeedbackReasons`), when a value asks for one */
  children?: ReactNode;
}

/**
 * Thumbs up and down on a response: a named group of two toggle buttons. Pressing the pressed one
 * again clears it. When a value asks for a reason the form appears after the buttons, announced,
 * and focus stays where it is.
 */
export function MessageFeedback({
  id,
  value,
  defaultValue,
  onValueChange,
  reasons,
  askReasonFor,
  comment,
  onSubmit,
  upIcon,
  downIcon,
  children,
  ...props
}: MessageFeedbackProps) {
  const controller = useMessageFeedback({
    id,
    value,
    defaultValue,
    onValueChange,
    reasons,
    askReasonFor,
    comment,
    onSubmit,
  });
  const thanks = controller.getThanksProps();
  return (
    <FeedbackContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), props)}>
        <button {...domProps(controller.getUpProps())}>
          <span aria-hidden="true">{upIcon ?? "👍"}</span>
        </button>
        <button {...domProps(controller.getDownProps())}>
          <span aria-hidden="true">{downIcon ?? "👎"}</span>
        </button>
        {children ?? <MessageFeedbackReasons />}
        {thanks.attributes?.hidden ? null : (
          <p {...domProps(thanks)}>{controller.getTexts().thanks}</p>
        )}
      </div>
    </FeedbackContext.Provider>
  );
}

export interface MessageFeedbackReasonsProps extends HTMLAttributes<HTMLDivElement> {}

/** The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked for. */
export function MessageFeedbackReasons(props: MessageFeedbackReasonsProps) {
  const { controller } = requireRoot(
    useContext(FeedbackContext),
    "MessageFeedback",
    "MessageFeedbackReasons",
  );
  const form = controller.getFormProps();
  if (form.attributes?.hidden) return null;
  const texts = controller.getTexts();
  const reasons = controller.getReasons();
  const comment = domProps(controller.getCommentProps()) as Record<string, unknown>;
  // React owns a controlled field through onChange: Core's input listener becomes that.
  const { onInput: _coreInput, ...commentProps } = comment;
  return (
    <div {...domProps(form, props)}>
      <p {...domProps(controller.getReasonLabelProps())}>{texts.reasonLabel}</p>
      {reasons.length === 0 ? null : (
        <div {...domProps(controller.getReasonsProps())}>
          {reasons.map((reason) => (
            <button key={reason.value} {...domProps(controller.getReasonProps(reason.value))}>
              {reason.label}
            </button>
          ))}
        </div>
      )}
      {commentProps.hidden === true ? null : (
        <textarea
          {...commentProps}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            controller.setComment(event.target.value)
          }
        />
      )}
      <button {...domProps(controller.getSubmitProps())}>{texts.submit}</button>
    </div>
  );
}
