/*
 * ResponseError (docs/design/ai-components.md §8.9): a failed response — what went wrong, its
 * details behind a disclosure (`createDisclosureController`), and Retry. While retrying, Retry stays
 * focusable but `aria-disabled` and says so. It never retries by itself.
 */

import {
  createDisclosureController,
  type DisclosureClosedContent,
  type DisclosureState,
} from "../../controllers/disclosure";
import {
  baseController,
  type Controller,
  type Live,
  live,
  prevent,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export interface ResponseErrorState extends DisclosureState {
  retrying: boolean;
}

export interface ResponseErrorOptions extends AiControllerOptions {
  id: string;
  /** @remarks Error heading.  @default "Something went wrong" */
  title?: Live<string | undefined>;
  /** @remarks Why the response failed. */
  message?: Live<string | undefined>;
  /** Technical details, shown as text behind a disclosure. */
  details?: Live<string | undefined>;
  /** Whether Retry is offered. @default true */
  retryable?: Live<boolean>;
  /** Whether a retry is under way (the owner's). @default false */
  retrying?: Live<boolean>;
  onRetry?: () => void;
  /**
   * Whether it announces itself, assertively, when it appears. Off by default: the message's error
   * status has already been announced. @default false
   */
  announce?: Live<boolean>;
  /** The details' open state, for an owner that holds it. */
  open?: () => boolean | undefined;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How closed details are kept out of reach (see `DisclosureClosedContent`). @default "hidden" */
  closedContent?: DisclosureClosedContent;
}

export interface ResponseErrorController extends Controller<ResponseErrorState> {
  /** Asks the owner to retry: not while retrying, nor when not retryable. */
  retry(): void;
  /** Tells the controller whether a retry is under way. */
  syncRetrying(retrying: boolean): void;
  /** Announces it, when `announce` is on: the binding calls it once, on mount. */
  appear(): void;
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  /** Whether Retry is offered. */
  canRetry(): boolean;
  hasDetails(): boolean;
  getTitle(): string;
  /** Retry's label: "Retry", or "Retrying" while it is under way. */
  getRetryLabel(): string;
  /** "Details". */
  getDetailsLabel(): string;
  getRootProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getMessageProps(): WeiDOMProps;
  getDetailsTriggerProps(): WeiDOMProps;
  getDetailsProps(): WeiDOMProps;
  getRetryProps(): WeiDOMProps;
}

const COMPONENT = "response-error";

export function createResponseErrorController(
  options: ResponseErrorOptions,
): ResponseErrorController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const disclosure = createDisclosureController({
    id: options.id,
    component: COMPONENT,
    defaultOpen: options.defaultOpen,
    open: options.open,
    onOpenChange: options.onOpenChange,
    closedContent: options.closedContent,
  });
  const store = createStore<ResponseErrorState>({
    open: disclosure.isOpen(),
    retrying: live(options.retrying ?? false),
  });
  disclosure.subscribe((state) => updateStore(store, { open: state.open }));

  const retrying = () => live(options.retrying ?? false);
  const title = () => live(options.title) ?? text("responseError.title");
  const canRetry = () => live(options.retryable ?? true) && options.onRetry !== undefined;
  const retry = () => {
    if (retrying() || !canRetry()) return;
    options.onRetry?.();
  };

  /** It has appeared: once, though a mount effect runs twice or the element is moved. */
  let appeared = false;

  return {
    ...baseController(store),
    retry,
    syncRetrying: (next) => updateStore(store, { retrying: next }),
    appear() {
      if (appeared) return;
      appeared = true;
      if (!live(options.announce ?? false)) return;
      const message = live(options.message);
      announceThrough(
        options.announcer,
        "ResponseError",
        message === undefined ? title() : `${title()}. ${message}`,
        { priority: "assertive" },
      );
    },
    open: disclosure.open,
    close: disclosure.close,
    toggle: disclosure.toggle,
    isOpen: disclosure.isOpen,
    canRetry,
    hasDetails: () => (live(options.details) ?? "") !== "",
    getTitle: title,
    getRetryLabel: () => text(retrying() ? "responseError.retrying" : "responseError.retry"),
    getDetailsLabel: () => text("responseError.details"),
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root", { state: retrying() ? "retrying" : "idle" }),
        role: "group",
        "aria-labelledby": ids.part("title"),
        "aria-describedby": live(options.message) === undefined ? undefined : ids.part("message"),
      },
    }),
    getTitleProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "title"), id: ids.part("title") },
    }),
    getMessageProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "message"), id: ids.part("message") },
    }),
    getDetailsTriggerProps: () => {
      const props = disclosure.getTriggerProps();
      return {
        ...props,
        attributes: {
          ...props.attributes,
          ...semanticPart(COMPONENT, "detailsTrigger", {
            state: disclosure.isOpen() ? "open" : "closed",
          }),
          type: "button",
        },
      };
    },
    getDetailsProps: () => {
      const props = disclosure.getContentProps();
      return {
        ...props,
        attributes: {
          ...props.attributes,
          ...semanticPart(COMPONENT, "details", {
            state: disclosure.isOpen() ? "open" : "closed",
          }),
        },
      };
    },
    getRetryProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "retry", { state: retrying() ? "retrying" : "idle" }),
        type: "button",
        "aria-disabled": retrying() ? true : undefined,
      },
      listeners: {
        click: (event) => {
          prevent(event);
          retry();
        },
      },
    }),
  };
}
