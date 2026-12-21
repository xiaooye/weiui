import { useState } from "react";

export default function App() {
  const [html, setHtml] = useState("<p>Hi! Ask me anything.</p>");
  return (
    <div>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <button type="button" onClick={() => setHtml(`${html}<p>You said: Hello</p>`)}>
        Send
      </button>
    </div>
  );
}
