const source =
  '{ type: "source", sourceId: "docs", title: "WeiUI", url: "https://ui.wei-dev.com" }';

export const aiExamples: Record<string, string> = {
  MessageList: `import { Message, MessageList } from "@weiui/react/ai";

<MessageList label="Conversation" count={2}>
  <Message index={0} role="user">How do I close the dialog?</Message>
  <Message index={1} role="assistant">Press Escape.</Message>
</MessageList>`,
  Message: `import { Message, MessageAuthor, MessageBody } from "@weiui/react/ai";

<Message role="assistant">
  <MessageAuthor />
  <MessageBody parts={[{ type: "text", text: "Press **Escape** to close the dialog." }]} />
</Message>`,
  StreamingText: `import { StreamingText } from "@weiui/react/ai";

<StreamingText text="A **focus trap** keeps focus inside a dialog." />`,
  CodeBlock: `import { CodeBlock } from "@weiui/react/ai";

<CodeBlock language="typescript" code="const answer = 42;" />`,
  PromptInput: `import { useState } from "react";
import { PromptInput, PromptInputTextarea, PromptInputToolbar, PromptInputSubmit } from "@weiui/react/ai";

function Example() {
  const [message, setMessage] = useState("");
  return (
    <PromptInput label="Message" onSubmit={setMessage}>
      <PromptInputTextarea />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
      <output>{message}</output>
    </PromptInput>
  );
}`,
  PromptAttachments: `import { PromptAttachments, PromptAttachmentsPick, PromptAttachmentsList, PromptInput, PromptInputTextarea } from "@weiui/react/ai";

<PromptAttachments>
  <PromptInput label="Message" clearOnSubmit={false}>
    <PromptInputTextarea />
    <PromptAttachmentsPick />
    <PromptAttachmentsList />
  </PromptInput>
</PromptAttachments>`,
  PromptTrigger: `import { PromptTrigger, PromptTriggerPopup, PromptInput, PromptInputTextarea } from "@weiui/react/ai";

<PromptTrigger triggers={[{
  char: "/", kind: "command", label: "Commands",
  items: [{ value: "outline", label: "outline" }]
}]}>
  <PromptInput label="Message" clearOnSubmit={false}>
    <PromptInputTextarea placeholder="Type / for commands" />
    <PromptTriggerPopup />
  </PromptInput>
</PromptTrigger>`,
  PromptSuggestions: `import { PromptSuggestions, PromptInput, PromptInputTextarea } from "@weiui/react/ai";

<PromptInput label="Message" clearOnSubmit={false}>
  <PromptInputTextarea />
  <PromptSuggestions items={[{ value: "outline", label: "Create an outline" }]} />
</PromptInput>`,
  ToolCall: `import { ToolCall } from "@weiui/react/ai";

<ToolCall name="search" status="succeeded" input={{ query: "Dialog" }} output={{ count: 1 }} />`,
  Reasoning: `import { Reasoning, ReasoningTrigger, ReasoningContent } from "@weiui/react/ai";

<Reasoning>
  <ReasoningTrigger />
  <ReasoningContent>Compared the keyboard shortcuts.</ReasoningContent>
</Reasoning>`,
  Citations: `import { Citations, CitationMarker, CitationSources } from "@weiui/react/ai";

<Citations sources={[${source}]}>
  <p>WeiUI supports React <CitationMarker sourceId="docs" /></p>
  <CitationSources />
</Citations>`,
  Confirmation: `import { useState } from "react";
import { Confirmation } from "@weiui/react/ai";

function Example() {
  const [status, setStatus] = useState<"pending" | "approved" | "denied">("pending");
  return (
    <Confirmation title="Approve the outline?" status={status}
      onApprove={() => setStatus("approved")}
      onDeny={() => setStatus("denied")} />
  );
}`,
  TaskList: `import { TaskList } from "@weiui/react/ai";

<TaskList tasks={[
  { id: "1", title: "Read document", status: "done" },
  { id: "2", title: "Create an outline", status: "in-progress" }
]} />`,
  UsageMeter: `import { UsageMeter } from "@weiui/react/ai";

<UsageMeter label="Tokens used" used={1500} max={4096} />`,
  MessageFeedback: `import { MessageFeedback } from "@weiui/react/ai";

<MessageFeedback reasons={[{ value: "detail", label: "Needs more detail" }]} />`,
  SourceCard: `import { SourceCard } from "@weiui/react/ai";

<SourceCard source={${source}} />`,
  ResponseError: `import { ResponseError } from "@weiui/react/ai";

<ResponseError message="The document is too large." retryable={false} />`,
  WorkingStatus: `import { WorkingStatus } from "@weiui/react/ai";

<WorkingStatus label="Reading document" showElapsed />`,
};
