/*
 * Reasoning (docs/design/ai-components.md §8.2): the model's thinking, collapsed by default, named
 * by what it is doing ("Thinking") or what it did ("Thought for 12 seconds"), with a ticking count
 * of seconds while it streams. The disclosure is `createDisclosureController`'s. Nothing here is
 * ever announced: the reasoning text is not the answer.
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
  pageTimers,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createStore } from "../../store";
import { type AiControllerOptions, aiTextFor } from "../options";

export interface ReasoningState extends DisclosureState {
  /** Seconds since it started, while it streams (client only: 0 on the server). */
  elapsedSeconds: number;
}

export interface ReasoningOptions extends AiControllerOptions {
  id: string;
  /** Whether the model is still thinking. @default false */
  streaming?: Live<boolean>;
  /** When it started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: Live<number | undefined>;
  /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
  duration?: Live<number | undefined>;
  /** Whether the provider withheld some of it. @default false */
  redacted?: Live<boolean>;
  /** The owner's open state, for an owner that holds it. */
  open?: () => boolean | undefined;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How closed content is kept out of reach (see `DisclosureClosedContent`). @default "hidden" */
  closedContent?: DisclosureClosedContent;
  /** The time, in epoch milliseconds. @default `Date.now`, looked up on call */
  now?: () => number;
}

export interface ReasoningController extends Controller<ReasoningState> {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  /** Starts the elapsed count: a tick every second through the scheduler, while streaming. */
  start(): void;
  /** Stops the elapsed count. */
  stop(): void;
  /** The trigger's text, which names it. */
  getLabel(): string;
  /** The elapsed count as shown (`reasoning.elapsed`), or empty when not streaming. */
  getElapsedText(): string;
  /** `reasoning.redacted`. */
  getRedactedText(): string;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getElapsedProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getRedactedProps(): WeiDOMProps;
}

const COMPONENT = "reasoning";
const TICK = 1000;

export function createReasoningController(options: ReasoningOptions): ReasoningController {
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const now = options.now ?? (() => Date.now());
  const disclosure = createDisclosureController({
    id: options.id,
    component: COMPONENT,
    defaultOpen: options.defaultOpen,
    open: options.open,
    onOpenChange: options.onOpenChange,
    closedContent: options.closedContent,
  });
  const store = createStore<ReasoningState>({ open: disclosure.isOpen(), elapsedSeconds: 0 });
  disclosure.subscribe((state) => updateStore(store, { open: state.open }));

  const streaming = () => live(options.streaming ?? false);
  let cancel: (() => void) | undefined;
  let startedLocally = 0;

  const measure = () => {
    const from = live(options.startedAt) ?? startedLocally;
    updateStore(store, { elapsedSeconds: Math.max(0, Math.floor((now() - from) / TICK)) });
  };
  const tick = () => {
    cancel = undefined;
    if (!streaming()) return;
    measure();
    cancel = schedule(tick, TICK);
  };
  const stop = () => {
    cancel?.();
    cancel = undefined;
  };
  const state = () => (disclosure.isOpen() ? "open" : "closed");
  const label = () => {
    if (streaming()) return text("reasoning.streaming");
    const duration = live(options.duration);
    if (duration === undefined || !Number.isFinite(duration)) return text("reasoning.doneNoTime");
    return text("reasoning.done", { count: Math.max(1, Math.round(duration / TICK)) });
  };

  return {
    ...baseController(store),
    open: disclosure.open,
    close: disclosure.close,
    toggle: disclosure.toggle,
    isOpen: disclosure.isOpen,
    start() {
      if (cancel !== undefined || !streaming()) return;
      startedLocally = now();
      measure();
      cancel = schedule(tick, TICK);
    },
    stop,
    getLabel: label,
    getElapsedText: () =>
      streaming() ? text("reasoning.elapsed", { seconds: store.getState().elapsedSeconds }) : "",
    getRedactedText: () => text("reasoning.redacted"),
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root", { state: state() }),
        "data-streaming": streaming() ? "" : undefined,
      },
    }),
    getTriggerProps: () => {
      const props = disclosure.getTriggerProps();
      return { ...props, attributes: { ...props.attributes, type: "button" } };
    },
    // The ticking seconds: for the eye only, or a screen reader would hear every one.
    getElapsedProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "elapsed"),
        "aria-hidden": true,
        hidden: !streaming(),
      },
    }),
    getContentProps: () => {
      const props = disclosure.getContentProps();
      return {
        ...props,
        attributes: { ...props.attributes, "aria-busy": streaming() ? true : undefined },
      };
    },
    getRedactedProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "redacted"),
        hidden: !live(options.redacted ?? false),
      },
    }),
  };
}
