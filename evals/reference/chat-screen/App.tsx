import {
  AiProvider,
  Message,
  MessageAuthor,
  MessageBody,
  MessageList,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  StreamingText,
} from "@weiui/react/ai";
import { useState } from "react";

interface Turn {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export default function App() {
  const [turns, setTurns] = useState<Turn[]>([
    { id: "m0", role: "assistant", text: "Hi! Ask me anything." },
  ]);

  function send(text: string) {
    setTurns((now) => [
      ...now,
      { id: `u${now.length}`, role: "user", text },
      { id: `a${now.length}`, role: "assistant", text: `You said: ${text}` },
    ]);
  }

  return (
    <AiProvider>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          blockSize: "30rem",
          gap: "var(--wui-spacing-3)",
        }}
      >
        <MessageList label="Conversation" count={turns.length}>
          {turns.map((turn, index) => (
            <Message key={turn.id} id={turn.id} index={index} role={turn.role}>
              <MessageAuthor />
              <MessageBody>
                <StreamingText text={turn.text} markdown={turn.role !== "user"} />
              </MessageBody>
            </Message>
          ))}
        </MessageList>
        <PromptInput onSubmit={send}>
          <PromptInputTextarea />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </AiProvider>
  );
}
