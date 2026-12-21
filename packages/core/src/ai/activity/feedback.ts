/*
 * MessageFeedback (docs/design/ai-components.md §8.7): thumbs up and down on a response — two
 * toggle buttons — and, when a value asks for one, a short form for the reason. Pressing the
 * pressed button again clears the value. Focus is never moved: the form appears after the buttons
 * and is announced instead.
 */

import type { CollectionItem } from "../../collection";
import {
  baseController,
  type Controller,
  fieldValue,
  type Live,
  live,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export type FeedbackValue = "up" | "down" | null;

export interface MessageFeedbackState {
  value: FeedbackValue;
  /** The reasons chosen, by value. */
  reasons: readonly string[];
  comment: string;
  submitted: boolean;
}

/** What `onSubmit` receives. */
export interface MessageFeedbackSubmission {
  value: "up" | "down";
  reasons: readonly string[];
  comment: string;
}

export interface MessageFeedbackOptions extends AiControllerOptions {
  id: string;
  /** The owner's value, for an owner that holds it (`null`: none). */
  value?: () => FeedbackValue | undefined;
  /** @default null */
  defaultValue?: FeedbackValue;
  onValueChange?: (value: FeedbackValue) => void;
  /** Ready-made reasons to choose from. */
  reasons?: Live<readonly CollectionItem[] | undefined>;
  /** Which value asks for a reason. @default "down" */
  askReasonFor?: Live<"down" | "both" | "none">;
  /** Whether the form has a comment field. @default true */
  comment?: Live<boolean>;
  onSubmit?: (submission: MessageFeedbackSubmission) => void;
}

export interface MessageFeedbackController extends Controller<MessageFeedbackState> {
  /** Presses up or down: sets it, or clears it when it is the value already. */
  press(value: "up" | "down"): void;
  /** Chooses or unchooses a reason. */
  toggleReason(reason: string): void;
  setComment(comment: string): void;
  /** Sends the value, reasons and comment to `onSubmit`, and says thanks. */
  submit(): void;
  /** The value: the owner's, when it holds one. */
  getValue(): FeedbackValue;
  /** The ready-made reasons offered. */
  getReasons(): readonly CollectionItem[];
  /** Whether the reason form shows now. */
  isFormShown(): boolean;
  getTexts(): {
    up: string;
    down: string;
    reasonLabel: string;
    comment: string;
    submit: string;
    thanks: string;
  };
  getRootProps(): WeiDOMProps;
  getUpProps(): WeiDOMProps;
  getDownProps(): WeiDOMProps;
  getFormProps(): WeiDOMProps;
  getReasonLabelProps(): WeiDOMProps;
  getReasonsProps(): WeiDOMProps;
  getReasonProps(reason: string): WeiDOMProps;
  getCommentProps(): WeiDOMProps;
  getSubmitProps(): WeiDOMProps;
  getThanksProps(): WeiDOMProps;
}

const COMPONENT = "message-feedback";

export function createMessageFeedbackController(
  options: MessageFeedbackOptions,
): MessageFeedbackController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const store = createStore<MessageFeedbackState>({
    value: options.defaultValue ?? null,
    reasons: [],
    comment: "",
    submitted: false,
  });
  const say = (said: string) => announceThrough(options.announcer, "MessageFeedback", said);

  const value = (): FeedbackValue => {
    const held = options.value?.();
    return held === undefined ? store.getState().value : held;
  };
  const asks = (of: FeedbackValue) => {
    if (of === null) return false;
    const ask = live(options.askReasonFor ?? "down");
    if (ask === "none" || (ask === "down" && of !== "down")) return false;
    const reasons = live(options.reasons) ?? [];
    return reasons.length > 0 || live(options.comment ?? true);
  };
  const formShown = () => asks(value()) && !store.getState().submitted;

  const press = (pressed: "up" | "down") => {
    const next: FeedbackValue = value() === pressed ? null : pressed;
    const before = formShown();
    if (options.value?.() === undefined)
      updateStore(store, { value: next, submitted: false, reasons: [], comment: "" });
    else updateStore(store, { submitted: false, reasons: [], comment: "" });
    options.onValueChange?.(next);
    if (!before && asks(next)) say(text("feedback.reasonLabel"));
  };

  const toggleReason = (reason: string) => {
    const { reasons } = store.getState();
    updateStore(store, {
      reasons: reasons.includes(reason)
        ? reasons.filter((each) => each !== reason)
        : [...reasons, reason],
    });
  };
  const submit = () => {
    const current = value();
    if (current === null || store.getState().submitted) return;
    const { reasons, comment } = store.getState();
    updateStore(store, { submitted: true });
    options.onSubmit?.({ value: current, reasons, comment });
    say(text("feedback.thanks"));
  };

  const toggle = (pressed: "up" | "down") => ({
    attributes: {
      ...semanticPart(COMPONENT, pressed, { state: value() === pressed ? "on" : "off" }),
      type: "button",
      "aria-pressed": value() === pressed,
      "aria-label": text(pressed === "up" ? "feedback.up" : "feedback.down"),
    },
    listeners: { click: () => press(pressed) },
  });

  return {
    ...baseController(store),
    press,
    toggleReason,
    setComment: (comment) => updateStore(store, { comment }),
    submit,
    getValue: value,
    isFormShown: formShown,
    getReasons: () => live(options.reasons) ?? [],
    getTexts: () => ({
      up: text("feedback.up"),
      down: text("feedback.down"),
      reasonLabel: text("feedback.reasonLabel"),
      comment: text("feedback.comment"),
      submit: text("feedback.submit"),
      thanks: text("feedback.thanks"),
    }),
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root", { state: value() ?? "none" }),
        role: "group",
        "aria-label": text("feedback.label"),
      },
    }),
    getUpProps: () => toggle("up"),
    getDownProps: () => toggle("down"),
    getFormProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "form"), hidden: !formShown() },
    }),
    getReasonLabelProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "reasonLabel"), id: ids.part("reasonLabel") },
    }),
    getReasonsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "reasons"),
        role: "group",
        "aria-labelledby": ids.part("reasonLabel"),
      },
    }),
    getReasonProps(reason) {
      const chosen = store.getState().reasons.includes(reason);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "reason", { state: chosen ? "on" : "off" }),
          type: "button",
          "aria-pressed": chosen,
        },
        listeners: { click: () => toggleReason(reason) },
      };
    },
    getCommentProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "comment"),
        id: ids.part("comment"),
        "aria-label": text("feedback.comment"),
        value: store.getState().comment,
        hidden: !live(options.comment ?? true),
      },
      listeners: {
        input: (event) => {
          const typed = fieldValue(event.target);
          if (typed !== undefined) updateStore(store, { comment: typed });
        },
      },
    }),
    getSubmitProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "submit"), type: "button" },
      listeners: { click: submit },
    }),
    getThanksProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "thanks"),
        hidden: !store.getState().submitted,
      },
    }),
  };
}
