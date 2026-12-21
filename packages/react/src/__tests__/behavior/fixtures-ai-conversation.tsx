/*
 * React's fixtures for group A's scenarios (docs/design/ai-components.md §12.2): the markup a
 * consumer writes, the plain documented way, to get what `aiConversationFixtureContracts` says.
 */
import type { AnnounceMode, MessageRole, MessageStatus } from "@weiui/core/ai";
import type { AiConversationFixtureName } from "@weiui/scenarios";
import { type ComponentType, useRef, useState } from "react";
import {
  AiProvider,
  CodeBlock,
  Message,
  MessageActions,
  MessageAuthor,
  MessageBody,
  MessageList,
  MessageStatus as MessageStatusPart,
  StreamingText,
} from "../../ai-entry";

interface Turn {
  id: string;
  role: MessageRole;
  text: string;
  status?: MessageStatus;
  error?: { message: string };
}

function Turns({ turns, actions = false }: { turns: readonly Turn[]; actions?: boolean }) {
  return (
    <>
      {turns.map((turn, index) => (
        <Message
          key={turn.id}
          id={turn.id}
          index={index}
          role={turn.role}
          status={turn.status}
          error={turn.error}
        >
          <MessageAuthor />
          <MessageBody>
            <StreamingText
              text={turn.text}
              streaming={turn.status === "streaming"}
              markdown={turn.role !== "user"}
            />
          </MessageBody>
          <MessageStatusPart />
          {actions && turn.role === "assistant" ? (
            <MessageActions>
              <button type="button">Copy message</button>
            </MessageActions>
          ) : null}
        </Message>
      ))}
    </>
  );
}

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

function MessageListFixture() {
  const [turns, setTurns] = useState<readonly Turn[]>(sortTurns);
  const [loading, setLoading] = useState(false);
  const [more, setMore] = useState(true);
  const replies = useRef(0);
  return (
    <>
      <button type="button">Before</button>
      {/* A chat layout: the list fills a parent that has a height, and scrolls inside it. */}
      <div style={{ display: "flex", flexDirection: "column", blockSize: "10rem" }}>
        <MessageList
          count={turns.length}
          moreHistory={more}
          loadingHistory={loading}
          onLoadHistory={() => {
            setLoading(true);
            setTimeout(() => {
              setTurns((now) => [...earlierTurns, ...now]);
              setLoading(false);
              setMore(false);
            }, 1000);
          }}
        >
          <Turns turns={turns} />
        </MessageList>
      </div>
      <textarea aria-label="Prompt" />
      <button
        type="button"
        onClick={() => {
          replies.current += 1;
          setTurns((now) => [
            ...now,
            { id: `reply-${replies.current}`, role: "assistant", text: "Another reply" },
          ]);
        }}
      >
        Add reply
      </button>
    </>
  );
}

function Conversation({ announce }: { announce?: AnnounceMode }) {
  const [turns, setTurns] = useState<readonly Turn[]>([
    { id: "c1", role: "user", text: "What is WeiUI?" },
    { id: "c2", role: "assistant", text: "A design system." },
  ]);
  const next = useRef(0);
  const id = () => {
    next.current += 1;
    return `new-${next.current}`;
  };
  /** Changes the newest assistant message. */
  const latest = (change: (turn: Turn) => Turn) =>
    setTurns((now) => {
      const at = now.map((turn) => turn.role).lastIndexOf("assistant");
      return now.map((turn, index) => (index === at ? change(turn) : turn));
    });
  return (
    <>
      <MessageList count={turns.length} announce={announce}>
        <Turns turns={turns} actions />
      </MessageList>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <button
          type="button"
          onClick={() => setTurns((now) => [...now, { id: id(), role: "user", text: "Hello" }])}
        >
          Send
        </button>
        <button
          type="button"
          onClick={() =>
            setTurns((now) => [
              ...now,
              { id: id(), role: "assistant", text: "", status: "streaming" },
            ])
          }
        >
          Start response
        </button>
        <button
          type="button"
          onClick={() =>
            latest((turn) => ({ ...turn, text: `${turn.text}First sentence. Second sen` }))
          }
        >
          Stream
        </button>
        <button
          type="button"
          onClick={() =>
            latest((turn) => ({ ...turn, text: `${turn.text}tence.`, status: "complete" }))
          }
        >
          Finish
        </button>
        <button type="button" onClick={() => latest((turn) => ({ ...turn, status: "stopped" }))}>
          Stop
        </button>
        <button
          type="button"
          onClick={() =>
            latest((turn) => ({ ...turn, status: "error", error: { message: "Network lost" } }))
          }
        >
          Fail
        </button>
      </div>
    </>
  );
}

function StreamingTextFixture() {
  return (
    <AiProvider>
      <StreamingText streaming text={"Run this:\n\n```py\nprint('hi')"} />
      <StreamingText streaming text="Read [the guide](https://exa" />
      <StreamingText text="Do not [click me](javascript:alert(1))" />
      <StreamingText text="Read [the docs](https://example.com/docs)." />
      <StreamingText text="<b>bold</b> and <script>alert(1)</script>" />
      <StreamingText text="![A chart](https://example.com/chart.png)" />
      <StreamingText text={"# Title\n\nBody"} />
      <StreamingText markdown={false} text={"**not bold**\n# not a heading"} />
    </AiProvider>
  );
}

/**
 * A test DOM lays nothing out: a code block's code gets the widths a browser would give it from
 * the moment it is on the page (the code measures itself in its own layout effect, before any
 * effect around it runs). Every other element keeps the test DOM's widths. A browser lays the
 * page out (its root has a width): there the code's own widths stand. A server has no page: the
 * client's render, which runs before the layout effect, widens it.
 */
let wideCode = false;
function widenCode(): void {
  if (wideCode || typeof document === "undefined") return;
  if (document.documentElement.getBoundingClientRect().width > 0) return;
  wideCode = true;
  const widths = { scrollWidth: 900, clientWidth: 400 };
  for (const [name, value] of Object.entries(widths)) {
    const own = Object.getOwnPropertyDescriptor(Element.prototype, name);
    Object.defineProperty(HTMLPreElement.prototype, name, {
      configurable: true,
      get(this: HTMLPreElement) {
        return this.matches('[data-wui-component="code-block"]')
          ? value
          : (own?.get?.call(this) as number);
      },
    });
  }
}

function CodeBlockFixture() {
  widenCode();
  return (
    <AiProvider>
      <CodeBlock
        language="typescript"
        code={`const greeting = "hello";\nconsole.log(${JSON.stringify("x".repeat(600))});`}
        copyText={() => {}}
      />
    </AiProvider>
  );
}

export const aiConversationFixtures: Record<AiConversationFixtureName, ComponentType> = {
  "ai-message-list": MessageListFixture,
  "ai-conversation": () => <Conversation />,
  "ai-conversation-sentences": () => <Conversation announce="sentences" />,
  "ai-conversation-complete": () => <Conversation announce="complete" />,
  "ai-streaming-text": StreamingTextFixture,
  "ai-code-block": CodeBlockFixture,
};
