/*
 * Vue's fixtures for the scenarios of the AI conversation components (group A): message lists,
 * messages, streaming text, code blocks.
 */
import type { MessageRole, MessageStatus } from "@weiui/core/ai";
import type { FixtureName } from "@weiui/scenarios";
import { type Component, type Directive, ref } from "vue";
import { fixture } from "./shared";

interface Turn {
  id: string;
  role: MessageRole;
  text: string;
  status?: MessageStatus;
  error?: { message: string };
}

/** The turns, each a Message given its place, its author, its text and its status. */
const turnsTemplate = (actions: boolean) => `
  <Message
    v-for="(turn, index) in turns"
    :key="turn.id"
    :id="turn.id"
    :index="index"
    :role="turn.role"
    :status="turn.status"
    :error="turn.error"
  >
    <MessageAuthor />
    <MessageBody>
      <StreamingText
        :text="turn.text"
        :streaming="turn.status === 'streaming'"
        :markdown="turn.role !== 'user'"
      />
    </MessageBody>
    <MessageStatus />
    ${
      actions
        ? `<MessageActions v-if="turn.role === 'assistant'">
      <button type="button">Copy message</button>
    </MessageActions>`
        : ""
    }
  </Message>
`;

const sortTurns: readonly Turn[] = [
  { id: "m3", role: "user", text: "How do I sort a list?" },
  { id: "m4", role: "assistant", text: "Use sorted()." },
  { id: "m5", role: "user", text: "And in place?" },
  { id: "m6", role: "assistant", text: "Call list.sort()." },
];
const earlierTurns: readonly Turn[] = [
  { id: "m1", role: "user", text: "Hello" },
  { id: "m2", role: "assistant", text: "Hi! How can I help?" },
];

const messageList = fixture(
  `
  <button type="button">Before</button>
  <!-- A chat layout: the list fills a parent that has a height, and scrolls inside it. -->
  <div style="display: flex; flex-direction: column; block-size: 10rem">
    <MessageList
      :count="turns.length"
      :more-history="more"
      :loading-history="loading"
      @load-history="loadHistory"
    >
      ${turnsTemplate(false)}
    </MessageList>
  </div>
  <textarea aria-label="Prompt"></textarea>
  <button type="button" @click="addReply">Add reply</button>
`,
  () => {
    const turns = ref<readonly Turn[]>(sortTurns);
    const loading = ref(false);
    const more = ref(true);
    let replies = 0;
    return {
      turns,
      loading,
      more,
      loadHistory: () => {
        loading.value = true;
        setTimeout(() => {
          turns.value = [...earlierTurns, ...turns.value];
          loading.value = false;
          more.value = false;
        }, 1000);
      },
      addReply: () => {
        replies += 1;
        turns.value = [
          ...turns.value,
          { id: `reply-${replies}`, role: "assistant", text: "Another reply" },
        ];
      },
    };
  },
);

const conversation = (announce?: string) =>
  fixture(
    `
  <MessageList :count="turns.length" ${announce === undefined ? "" : `announce="${announce}"`}>
    ${turnsTemplate(true)}
  </MessageList>
  <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
    <button type="button" @click="add({ role: 'user', text: 'Hello' })">Send</button>
    <button type="button" @click="add({ role: 'assistant', text: '', status: 'streaming' })">
      Start response
    </button>
    <button
      type="button"
      @click="latest((turn) => ({ ...turn, text: turn.text + 'First sentence. Second sen' }))"
    >
      Stream
    </button>
    <button
      type="button"
      @click="latest((turn) => ({ ...turn, text: turn.text + 'tence.', status: 'complete' }))"
    >
      Finish
    </button>
    <button type="button" @click="latest((turn) => ({ ...turn, status: 'stopped' }))">Stop</button>
    <button
      type="button"
      @click="latest((turn) => ({ ...turn, status: 'error', error: { message: 'Network lost' } }))"
    >
      Fail
    </button>
  </div>
`,
    () => {
      const turns = ref<readonly Turn[]>([
        { id: "c1", role: "user", text: "What is WeiUI?" },
        { id: "c2", role: "assistant", text: "A design system." },
      ]);
      let next = 0;
      return {
        turns,
        add: (turn: Omit<Turn, "id">) => {
          next += 1;
          turns.value = [...turns.value, { id: `new-${next}`, ...turn }];
        },
        /** Changes the newest assistant message. */
        latest: (change: (turn: Turn) => Turn) => {
          const at = turns.value.map((turn) => turn.role).lastIndexOf("assistant");
          turns.value = turns.value.map((turn, index) => (index === at ? change(turn) : turn));
        },
      };
    },
  );

/**
 * A test DOM lays nothing out: the code element is given the widths a browser would (900 px of
 * content in a 400 px box) as it is created, before the block measures it.
 */
const laidOut: Directive<HTMLElement> = {
  created(root) {
    const code = root.querySelector("pre");
    if (code === null || code.scrollWidth > 0) return;
    Object.defineProperty(code, "scrollWidth", { configurable: true, value: 900 });
    Object.defineProperty(code, "clientWidth", { configurable: true, value: 400 });
  },
};

export const aiConversationFixtures: Partial<Record<FixtureName, Component>> = {
  "ai-message-list": messageList,
  "ai-conversation": conversation(),
  "ai-conversation-sentences": conversation("sentences"),
  "ai-conversation-complete": conversation("complete"),
  "ai-streaming-text": fixture(`
    <AiProvider>
      <StreamingText streaming :text="'Run this:\\n\\n\`\`\`py\\nprint(\\'hi\\')'" />
      <StreamingText streaming text="Read [the guide](https://exa" />
      <StreamingText text="Do not [click me](javascript:alert(1))" />
      <StreamingText text="Read [the docs](https://example.com/docs)." />
      <StreamingText text="&lt;b&gt;bold&lt;/b&gt; and &lt;script&gt;alert(1)&lt;/script&gt;" />
      <StreamingText text="![A chart](https://example.com/chart.png)" />
      <StreamingText :text="'# Title\\n\\nBody'" />
      <StreamingText :markdown="false" :text="'**not bold**\\n# not a heading'" />
    </AiProvider>
  `),
  "ai-code-block": {
    ...fixture(
      `
    <AiProvider>
      <CodeBlock v-laid-out language="typescript" :code="code" :copy-text="() => {}" />
    </AiProvider>
  `,
      () => ({
        code: `const greeting = "hello";\nconsole.log(${JSON.stringify("x".repeat(600))});`,
      }),
    ),
    directives: { laidOut },
  },
};
