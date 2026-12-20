import { type AnySample, sample, still } from "../../spec/sample";
import { createAnnouncer } from "../announcer";
import type { PromptAttachment } from "../model";
import { createPromptAttachmentsController, type PromptAttachmentsController } from "./attachments";
import { createPromptInputController, type PromptInputController } from "./prompt-input";
import { createPromptSuggestionsController } from "./suggestions";
import {
  createPromptTriggerController,
  type PromptTriggerController,
  type PromptTriggerDefinition,
} from "./trigger";

const COMMANDS: PromptTriggerDefinition = {
  char: "/",
  kind: "command",
  label: "Commands",
  items: [
    { value: "summarize", label: "summarize", description: "Summarize the conversation" },
    { value: "translate", label: "translate" },
  ],
};
const MENTIONS: PromptTriggerDefinition = {
  char: "@",
  kind: "mention",
  label: "People",
  items: [
    { value: "ada", label: "Ada Lovelace" },
    { value: "grace", label: "Grace Hopper", disabled: true },
  ],
};

const UPLOADING: PromptAttachment = {
  id: "f1",
  name: "deck.pdf",
  size: 2048,
  mediaType: "application/pdf",
  status: "uploading",
  progress: 40,
};

const promptInput = (options: { streaming?: boolean; attachmentsPending?: boolean } = {}) =>
  createPromptInputController({ id: "p", onSubmit: () => {}, scheduler: still, ...options });

const attachments = (list: readonly PromptAttachment[] = []) =>
  createPromptAttachmentsController({
    id: "a",
    defaultAttachments: list,
    announcer: createAnnouncer({ scheduler: still }),
    accept: "image/*",
    maxSize: 1024,
    scheduler: still,
  });

const trigger = (loading = false) =>
  createPromptTriggerController({
    id: "t",
    triggers: [COMMANDS, { ...MENTIONS, loading }],
    scheduler: still,
  });

/**
 * Group B's entries of the specification's samples (`src/spec/samples.ts` spreads them in): one per
 * `create<Name>Controller` this group exports, under `<Name>`.
 */
export const promptSamples: Readonly<Record<string, AnySample>> = {
  PromptInput: sample<PromptInputController>({
    create: () => promptInput(),
    states: {
      ready: (c) => c.setValue("Hello"),
      composing: (c) => {
        c.setValue("にほ");
        c.getTextareaProps().listeners?.compositionstart?.({});
      },
    },
    variants: {
      streaming: () => promptInput({ streaming: true }),
      blocked: () => promptInput({ attachmentsPending: true }),
    },
  }),
  PromptAttachments: sample<PromptAttachmentsController>({
    create: () => attachments(),
    states: {
      "drag-over": (c) =>
        c
          .getDropTargetProps()
          .listeners?.dragover?.({ dataTransfer: { types: ["Files"] } } as never),
      rejected: (c) => c.addFiles([{ name: "notes.txt", size: 10, type: "text/plain" }]),
    },
    variants: {
      uploading: () => attachments([UPLOADING]),
      error: () => attachments([{ ...UPLOADING, status: "error", error: "Network lost" }]),
    },
    args: {
      getItemProps: [["f1"]],
      getItemNameProps: [["f1"]],
      getItemProgressProps: [["f1"]],
      getItemErrorProps: [["f1"]],
      getItemRetryProps: [["f1"]],
      getItemRemoveProps: [["f1"]],
    },
  }),
  PromptTrigger: sample<PromptTriggerController>({
    create: () => trigger(),
    states: {
      "open-commands": (c) => c.detect("/", 1),
      "open-mentions-filtered": (c) => c.detect("Ask @ad", 7),
      empty: (c) => c.detect("/zz", 3),
    },
    variants: {
      loading: () => {
        const c = trigger(true);
        c.detect("@", 1);
        return c;
      },
    },
    args: { getItemProps: [[0], [1]], getItemLabelProps: [[0]], getItemDescriptionProps: [[0]] },
  }),
  PromptSuggestions: sample({
    create: () =>
      createPromptSuggestionsController({
        id: "s",
        items: [
          { value: "plan", label: "Plan a trip" },
          { value: "explain", label: "Explain a concept" },
        ],
      }),
    args: { getItemProps: [[0], [1]] },
  }),
};
