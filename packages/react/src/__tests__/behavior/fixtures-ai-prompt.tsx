/*
 * React's fixtures for group B's scenarios (`@weiui/scenarios`, `aiPromptFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { PromptAttachment, PromptTriggerDefinition } from "@weiui/core/ai";
import type { AiPromptFixtureName } from "@weiui/scenarios";
import { type ComponentType, type ReactNode, useState } from "react";
import {
  AiProvider,
  PromptAttachments,
  PromptAttachmentsDropOverlay,
  PromptAttachmentsList,
  PromptAttachmentsPick,
  PromptAttachmentsRejections,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptSuggestions,
  PromptTrigger,
  PromptTriggerPopup,
} from "../../ai-entry";

interface Sending {
  id: number;
  text: string;
}

/** What was sent, kept in order: the same text may be sent twice. */
function useSent() {
  const [sent, setSent] = useState<readonly Sending[]>([]);
  const add = (text: string) => setSent((before) => [...before, { id: before.length, text }]);
  return [sent, add] as const;
}

/** The list of what was sent, as every group B fixture shows it. */
function Sent({ items }: { items: readonly Sending[] }) {
  return (
    <ul aria-label="Sent">
      {items.map((item) => (
        <li key={item.id}>{item.text}</li>
      ))}
    </ul>
  );
}

/** A prompt that records each send and streams until stopped or finished. */
function useConversation() {
  const [sent, addSent] = useSent();
  const [streaming, setStreaming] = useState(false);
  const [stopped, setStopped] = useState(false);
  return {
    sent,
    streaming,
    stopped,
    send: (text: string) => {
      addSent(text);
      setStreaming(true);
      setStopped(false);
    },
    stop: () => {
      setStreaming(false);
      setStopped(true);
    },
    finish: () => setStreaming(false),
  };
}

function Prompt({ children }: { children?: ReactNode }) {
  const chat = useConversation();
  return (
    <>
      <PromptInput streaming={chat.streaming} onSubmit={chat.send} onStop={chat.stop}>
        <PromptInputTextarea />
        {children}
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <Sent items={chat.sent} />
      {chat.stopped ? <div role="status">Stopped</div> : null}
      <button type="button" onClick={chat.finish}>
        Finish response
      </button>
    </>
  );
}

function PromptFixture() {
  return (
    <AiProvider>
      <Prompt />
    </AiProvider>
  );
}

/** A prompt given no `onSubmit`: it sends as a form without a handler does. */
function UnhandledFixture() {
  return (
    <AiProvider>
      <PromptInput>
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </AiProvider>
  );
}

/** A prompt whose `onSubmit` the page's state picks: "first", then "second" once replaced. */
function ReplacedHandlerFixture() {
  const [sent, addSent] = useSent();
  const [replaced, setReplaced] = useState(false);
  const by = (name: string) => (text: string) => addSent(`${name}: ${text}`);
  return (
    <AiProvider>
      <PromptInput onSubmit={replaced ? by("second") : by("first")}>
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <button type="button" onClick={() => setReplaced(true)}>
        Replace handler
      </button>
      <Sent items={sent} />
    </AiProvider>
  );
}

function AttachmentsFixture() {
  const [attachments, setAttachments] = useState<readonly PromptAttachment[]>([]);
  const [sent, addSent] = useSent();
  const uploading = (each: PromptAttachment): PromptAttachment => ({
    ...each,
    status: "uploading",
    progress: 40,
    error: undefined,
  });
  return (
    <AiProvider>
      <PromptAttachments
        accept="image/*,text/plain"
        maxSize={1024 * 1024}
        maxFiles={3}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        onFilesAccepted={(added) => {
          const ids = new Set(added.map((each) => each.id));
          setAttachments((list) => list.map((each) => (ids.has(each.id) ? uploading(each) : each)));
        }}
        onRetry={(id) =>
          setAttachments((list) => list.map((each) => (each.id === id ? uploading(each) : each)))
        }
      >
        <PromptInput onSubmit={addSent}>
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
      <button
        type="button"
        onClick={() =>
          setAttachments((list) =>
            list.map((each) =>
              each.status === "uploading"
                ? { ...each, status: "error", error: "Network lost" }
                : each,
            ),
          )
        }
      >
        Fail uploads
      </button>
      <Sent items={sent} />
    </AiProvider>
  );
}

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

function TriggerFixture() {
  const [sent, addSent] = useSent();
  return (
    <AiProvider>
      <PromptTrigger triggers={TRIGGERS}>
        <PromptInput onSubmit={addSent}>
          <PromptInputTextarea />
          <PromptTriggerPopup />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </PromptTrigger>
      <Sent items={sent} />
    </AiProvider>
  );
}

const SUGGESTIONS = [
  { value: "plan", label: "Plan a trip" },
  { value: "explain", label: "Explain a concept" },
];

function SuggestionsFixture({ action }: { action: "fill" | "send" }) {
  return (
    <AiProvider>
      <Prompt>
        <PromptSuggestions items={SUGGESTIONS} action={action} />
      </Prompt>
    </AiProvider>
  );
}

const FillSuggestionsFixture = () => <SuggestionsFixture action="fill" />;
const SendSuggestionsFixture = () => <SuggestionsFixture action="send" />;

export const aiPromptFixtures: Record<AiPromptFixtureName, ComponentType> = {
  "ai-prompt": PromptFixture,
  "ai-prompt-unhandled": UnhandledFixture,
  "ai-prompt-replaced-handler": ReplacedHandlerFixture,
  "ai-prompt-attachments": AttachmentsFixture,
  "ai-prompt-trigger": TriggerFixture,
  "ai-prompt-suggestions": FillSuggestionsFixture,
  "ai-prompt-suggestions-send": SendSuggestionsFixture,
};
