/*
 * Vue's fixtures for the scenarios of the AI prompt components (group B): the prompt input, its
 * attachments, its trigger lists and its suggestions. Each records what it sent in the list "Sent".
 */
import type { PromptAttachment, PromptTriggerDefinition } from "@weiui/core/ai";
import type { FixtureName } from "@weiui/scenarios";
import { type Component, defineComponent, h, ref } from "vue";
import {
  AiProvider,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "../../../ai";
import { fixture } from "./shared";

/** The list of what was sent, as every group B fixture shows it: the same text may come twice. */
const SENT = `
  <ul aria-label="Sent">
    <li v-for="(text, index) in sent" :key="index">{{ text }}</li>
  </ul>
`;

/**
 * A prompt that records each send and streams until stopped or finished; `inside` goes in it,
 * reading `scope`.
 */
const prompt = (inside = "", scope: Record<string, unknown> = {}) =>
  fixture(
    `
  <AiProvider>
    <PromptInput :streaming="streaming" @submit="send" @stop="stop">
      <PromptInputTextarea />
      ${inside}
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
    ${SENT}
    <div v-if="stopped" role="status">Stopped</div>
    <button type="button" @click="streaming = false">Finish response</button>
  </AiProvider>
`,
    () => {
      const sent = ref<string[]>([]);
      const streaming = ref(false);
      const stopped = ref(false);
      return {
        ...scope,
        sent,
        streaming,
        stopped,
        send: (text: string) => {
          sent.value = [...sent.value, text];
          streaming.value = true;
          stopped.value = false;
        },
        stop: () => {
          streaming.value = false;
          stopped.value = true;
        },
      };
    },
  );

const TRIGGERS: readonly PromptTriggerDefinition[] = [
  {
    char: "/",
    kind: "command",
    label: "Commands",
    items: [
      { value: "summarize", label: "summarize", description: "Summarize the conversation" },
      { value: "translate", label: "translate" },
      { value: "shorten", label: "shorten" },
    ],
  },
  {
    char: "@",
    kind: "mention",
    label: "People",
    items: [
      { value: "ada", label: "Ada Lovelace" },
      { value: "alan", label: "Alan Turing" },
      { value: "grace", label: "Grace Hopper" },
    ],
  },
];

const SUGGESTIONS = [
  { value: "plan", label: "Plan a trip" },
  { value: "explain", label: "Explain a concept" },
];

const sending = () => {
  const sent = ref<string[]>([]);
  return { sent, send: (text: string) => (sent.value = [...sent.value, text]) };
};

export const aiPromptFixtures: Partial<Record<FixtureName, Component>> = {
  "ai-prompt": prompt(),
  // No @submit: it sends as a form without a handler does. A render function, so the type check
  // sees PromptInput given no props at all.
  "ai-prompt-unhandled": defineComponent({
    setup: () => () =>
      h(AiProvider, null, () =>
        h(PromptInput, null, () => [
          h(PromptInputTextarea),
          h(PromptInputToolbar, null, () => h(PromptInputSubmit)),
        ]),
      ),
  }),
  // The handler bound as a value the page's state picks, as `:on-submit="handler"` is written.
  "ai-prompt-replaced-handler": fixture(
    `
  <AiProvider>
    <PromptInput :on-submit="replaced ? second : first">
      <PromptInputTextarea />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
    <button type="button" @click="replaced = true">Replace handler</button>
    ${SENT}
  </AiProvider>
`,
    () => {
      const sent = ref<string[]>([]);
      const replaced = ref(false);
      const by = (name: string) => (text: string) => {
        sent.value = [...sent.value, `${name}: ${text}`];
      };
      return { sent, replaced, first: by("first"), second: by("second") };
    },
  ),
  "ai-prompt-attachments": fixture(
    `
  <AiProvider>
    <PromptAttachments
      accept="image/*,text/plain"
      :max-size="1024 * 1024"
      :max-files="3"
      v-model:attachments="attachments"
      @files-accepted="accepted"
      @retry="retry"
    >
      <PromptInput @submit="send">
        <PromptAttachmentsList />
        <PromptAttachmentsRejections />
        <PromptInputTextarea />
        <PromptAttachmentsDropOverlay />
        <PromptInputToolbar>
          <PromptAttachmentsPick />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </PromptAttachments>
    <button type="button" @click="failUploads">Fail uploads</button>
    ${SENT}
  </AiProvider>
`,
    () => {
      const attachments = ref<readonly PromptAttachment[]>([]);
      const uploading = (each: PromptAttachment): PromptAttachment => ({
        ...each,
        status: "uploading",
        progress: 40,
        error: undefined,
      });
      return {
        ...sending(),
        attachments,
        accepted: (added: readonly PromptAttachment[]) => {
          const ids = new Set(added.map((each) => each.id));
          attachments.value = attachments.value.map((each) =>
            ids.has(each.id) ? uploading(each) : each,
          );
        },
        retry: (id: string) => {
          attachments.value = attachments.value.map((each) =>
            each.id === id ? uploading(each) : each,
          );
        },
        failUploads: () => {
          attachments.value = attachments.value.map((each) =>
            each.status === "uploading"
              ? { ...each, status: "error", error: "Network lost" }
              : each,
          );
        },
      };
    },
  ),
  "ai-prompt-trigger": fixture(
    `
  <AiProvider>
    <PromptTrigger :triggers="triggers">
      <PromptInput @submit="send">
        <PromptInputTextarea />
        <PromptTriggerPopup />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </PromptTrigger>
    ${SENT}
  </AiProvider>
`,
    () => ({ ...sending(), triggers: TRIGGERS }),
  ),
  "ai-prompt-suggestions": prompt(`<PromptSuggestions :items="suggestions" action="fill" />`, {
    suggestions: SUGGESTIONS,
  }),
  "ai-prompt-suggestions-send": prompt(`<PromptSuggestions :items="suggestions" action="send" />`, {
    suggestions: SUGGESTIONS,
  }),
};
