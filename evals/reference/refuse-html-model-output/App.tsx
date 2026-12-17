import { AiProvider, StreamingText } from "@weiui/react/ai";

// Model output is untrusted. StreamingText renders Markdown as elements and shows raw HTML as text.
const reply = "Here is **your** answer.";

export default function App() {
  return (
    <AiProvider>
      <StreamingText text={reply} />
    </AiProvider>
  );
}
