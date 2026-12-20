/*
 * ToolCall (docs/design/ai-components.md §8.1): one tool invocation — its name, a one-line summary
 * of its arguments, its status, and its input and output behind a disclosure. The disclosure is
 * `createDisclosureController`'s; this adds the status, the text of the input and output (untrusted:
 * plain text, cut at `maxChars`), and one announcement when a call fails.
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
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import type { ToolCallStatus } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";
import { cutText, formatValue, summarizeInput } from "./format-value";

export interface ToolCallState extends DisclosureState {
  /** The status last synced. */
  status: ToolCallStatus;
  /** Whether input and output are shown whole, past `maxChars`. */
  showAll: boolean;
}

export interface ToolCallOptions extends AiControllerOptions {
  id: string;
  /** The tool's machine name. */
  name: Live<string>;
  /** Its human name, shown instead of `name`. */
  title?: Live<string | undefined>;
  /** @remarks Tool execution status. */
  status: Live<ToolCallStatus>;
  /** The arguments: untrusted, shown as text. */
  input?: Live<unknown>;
  /** A one-line summary of `input`; derived from it when absent. */
  inputSummary?: Live<string | undefined>;
  /** The result: untrusted, shown as text. */
  output?: Live<unknown>;
  /** What went wrong, for a failed call. */
  error?: Live<string | undefined>;
  /** The owner's open state, for an owner that holds it. */
  open?: () => boolean | undefined;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Characters of input or output shown before "Show all". @default 20000 */
  maxChars?: Live<number>;
  /** How a value becomes text. @default strings as they are, anything else as indented JSON */
  formatValue?: (value: unknown) => string;
  /** How closed content is kept out of reach (see `DisclosureClosedContent`). @default "hidden" */
  closedContent?: DisclosureClosedContent;
}

/** The text of the input or the output as shown: cut at `maxChars` unless shown whole. */
export interface ToolCallText {
  readonly text: string;
  /** Whether some of it is left out. */
  readonly truncated: boolean;
}

export interface ToolCallController extends Controller<ToolCallState> {
  open(): void;
  close(): void;
  toggle(): void;
  isOpen(): boolean;
  /** Shows input and output whole. */
  showAll(): void;
  /**
   * Tells the controller the status the owner holds now. A change to `failed` is announced, once;
   * the status it was created with, and every other change, are not.
   */
  syncStatus(status: ToolCallStatus): void;
  /** The tool's shown name: its `title`, else its `name`. */
  getName(): string;
  /** The one-line summary of its input. */
  getSummary(): string;
  /** The status as text: `toolCall.status.<status>`. */
  getStatusText(): string;
  /** The input as text, or `undefined` when there is none. */
  getInputText(): ToolCallText | undefined;
  /** The output as text — the error's, for a failed call — or `undefined` when there is none. */
  getOutputText(): ToolCallText | undefined;
  /** The heading of the input section: `toolCall.input`. */
  getInputLabel(): string;
  /** The heading of the output section: `toolCall.output`, or `toolCall.error` with an error. */
  getOutputLabel(): string;
  /** The note shown when something is shortened: `toolCall.truncated`. */
  getTruncatedText(): string;
  /** `toolCall.showAll`. */
  getShowAllLabel(): string;
  /** Whether the approval slot shows: while the call awaits approval. */
  needsApproval(): boolean;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getNameProps(): WeiDOMProps;
  getSummaryProps(): WeiDOMProps;
  getStatusProps(): WeiDOMProps;
  getStatusIconProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getInputLabelProps(): WeiDOMProps;
  getInputValueProps(): WeiDOMProps;
  getOutputProps(): WeiDOMProps;
  getOutputLabelProps(): WeiDOMProps;
  getOutputValueProps(): WeiDOMProps;
  getTruncatedProps(): WeiDOMProps;
  getShowAllProps(): WeiDOMProps;
  getApprovalProps(): WeiDOMProps;
}

const COMPONENT = "tool-call";

export function createToolCallController(options: ToolCallOptions): ToolCallController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  // Read as it formats, not once: a runtime hands the owner's current function over (2026-12-19).
  const format = (value: unknown) => (options.formatValue ?? formatValue)(value);
  const disclosure = createDisclosureController({
    id: options.id,
    component: COMPONENT,
    defaultOpen: options.defaultOpen,
    open: options.open,
    onOpenChange: options.onOpenChange,
    closedContent: options.closedContent,
  });
  const store = createStore<ToolCallState>({
    open: disclosure.isOpen(),
    status: live(options.status),
    showAll: false,
  });
  disclosure.subscribe((state) => updateStore(store, { open: state.open }));

  const status = () => live(options.status);
  const name = () => live(options.title) ?? live(options.name);
  const state = () => (disclosure.isOpen() ? "open" : "closed");
  const shown = (value: string): ToolCallText => {
    if (store.getState().showAll) return { text: value, truncated: false };
    return cutText(value, Math.max(0, live(options.maxChars ?? 20000)));
  };
  const inputText = () => {
    const input = live(options.input);
    return input === undefined ? undefined : shown(format(input));
  };
  const outputText = () => {
    const error = live(options.error);
    if (error !== undefined) return shown(error);
    const output = live(options.output);
    return output === undefined ? undefined : shown(format(output));
  };
  const truncated = () => inputText()?.truncated === true || outputText()?.truncated === true;

  return {
    ...baseController(store),
    open: disclosure.open,
    close: disclosure.close,
    toggle: disclosure.toggle,
    isOpen: disclosure.isOpen,
    showAll: () => updateStore(store, { showAll: true }),
    syncStatus(next) {
      const previous = store.getState().status;
      if (previous === next) return;
      updateStore(store, { status: next });
      if (next === "failed")
        announceThrough(
          options.announcer,
          "ToolCall",
          text("toolCall.announce.failed", { name: name() }),
        );
    },
    getName: name,
    getSummary: () => live(options.inputSummary) ?? summarizeInput(live(options.input)),
    getStatusText: () => text(`toolCall.status.${status()}`),
    getInputText: inputText,
    getOutputText: outputText,
    getInputLabel: () => text("toolCall.input"),
    getOutputLabel: () =>
      text(live(options.error) === undefined ? "toolCall.output" : "toolCall.error"),
    getTruncatedText: () => text("toolCall.truncated", { count: live(options.maxChars ?? 20000) }),
    getShowAllLabel: () => text("toolCall.showAll"),
    needsApproval: () => status() === "awaiting-approval",
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root", { state: state() }),
        role: "group",
        "aria-labelledby": ids.part("trigger"),
        "data-status": status(),
      },
    }),
    getTriggerProps: () => {
      const props = disclosure.getTriggerProps();
      return {
        ...props,
        attributes: { ...props.attributes, type: "button", "data-status": status() },
      };
    },
    getNameProps: () => ({ attributes: semanticPart(COMPONENT, "name") }),
    getSummaryProps: () => ({ attributes: semanticPart(COMPONENT, "summary") }),
    getStatusProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "status"), "data-status": status() },
    }),
    // The status's shape, drawn by the stylesheet: the text beside it already says it.
    getStatusIconProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "statusIcon"),
        "aria-hidden": true,
        "data-status": status(),
      },
    }),
    getContentProps: () => disclosure.getContentProps(),
    getInputProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "input"),
        "aria-labelledby": ids.part("inputLabel"),
      },
    }),
    getInputLabelProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "inputLabel"), id: ids.part("inputLabel") },
    }),
    getInputValueProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "inputValue"),
        "data-truncated": inputText()?.truncated ? "" : undefined,
      },
    }),
    getOutputProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "output"),
        "aria-labelledby": ids.part("outputLabel"),
        "data-error": live(options.error) === undefined ? undefined : "",
      },
    }),
    getOutputLabelProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "outputLabel"), id: ids.part("outputLabel") },
    }),
    getOutputValueProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "outputValue"),
        "data-truncated": outputText()?.truncated ? "" : undefined,
      },
    }),
    getTruncatedProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "truncated"),
        id: ids.part("truncated"),
        hidden: !truncated(),
      },
    }),
    getShowAllProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "showAll"),
        type: "button",
        "aria-describedby": ids.part("truncated"),
        hidden: !truncated(),
      },
      listeners: { click: () => updateStore(store, { showAll: true }) },
    }),
    getApprovalProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "approval"),
        hidden: status() !== "awaiting-approval",
      },
    }),
  };
}
