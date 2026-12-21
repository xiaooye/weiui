"use client";

/*
 * The AI components' adapters (all opt-in, preview): only `@weiui/genui/react/extended` brings
 * them into a bundle. Each renders a settled state from the document: nothing streams or counts
 * time here, and what the person does reaches the host only as a declared action.
 */

import type { JsonValue } from "../format";
import type { CollectedItem } from "../instances";
import { type Adapter, Contents, collected, omit, open, plain } from "./adapters";

const text = (value: JsonValue | undefined): string => (typeof value === "string" ? value : "");

/** Images in a model's Markdown never load: a rendered image URL is how injected text leaks data. */
const noImage = () => false;

/** A list's items as `{ value, label }`, with what else each holds. */
const choicesOf = (items: readonly CollectedItem[]) =>
  items.map(({ props }) => ({ ...props, value: text(props.value), label: text(props.label) }));

interface TaskData {
  id: string;
  title: string;
  status: string;
  detail?: string;
  children?: TaskData[];
}

const tasksOf = (items: readonly CollectedItem[]): TaskData[] =>
  items.map(({ props, items: subtasks }) => ({
    id: text(props.value),
    title: text(props.title),
    status: text(props.status),
    ...(typeof props.detail === "string" ? { detail: props.detail } : {}),
    ...(subtasks.length === 0 ? {} : { children: tasksOf(subtasks) }),
  }));

/** The open state of a disclosure (Reasoning, ToolCall, ResponseError). */
const disclosure = (
  state: { value: JsonValue | undefined; set(value: JsonValue): void } | undefined,
) => ({
  open: state?.value === true,
  onOpenChange: (open: boolean) => state?.set(open),
});

export const aiAdapters: Readonly<Record<string, Adapter>> = {
  PromptInput: {
    uses: ["PromptInput", "PromptInputTextarea", "PromptInputToolbar", "PromptInputSubmit"],
    submits: true,
    render: ({ C, props, attrs, state, fire }) => {
      const [PromptInput, Textarea, Toolbar, Submit] = [
        open(C.PromptInput),
        open(C.PromptInputTextarea),
        open(C.PromptInputToolbar),
        open(C.PromptInputSubmit),
      ];
      return (
        <PromptInput
          {...omit(props, "value")}
          {...attrs}
          value={text(state?.value)}
          onValueChange={(value: string) => state?.set(value)}
          onSubmit={(value: string) => fire("submit", { value })}
        >
          <Textarea />
          <Toolbar>
            <Submit />
          </Toolbar>
        </PromptInput>
      );
    },
  },
  PromptSuggestions: {
    uses: ["PromptSuggestions"],
    collects: ["item"],
    render: ({ C, props, attrs, items, fireItem }) => {
      const PromptSuggestions = open(C.PromptSuggestions);
      const all = items("item");
      return (
        <PromptSuggestions
          {...props}
          {...attrs}
          items={choicesOf(all)}
          onSelect={(chosen: { value: string }) => {
            const item = all.find((candidate) => text(candidate.props.value) === chosen.value);
            if (item !== undefined) fireItem(item, "press");
          }}
        />
      );
    },
  },
  "PromptSuggestions.item": collected,
  PromptAttachments: {
    uses: ["PromptAttachments", "PromptAttachmentsPick", "PromptAttachmentsList"],
    render: ({ C, props, attrs, fire }) => {
      const [PromptAttachments, Pick, List] = [
        open(C.PromptAttachments),
        open(C.PromptAttachmentsPick),
        open(C.PromptAttachmentsList),
      ];
      return (
        <Contents attrs={attrs}>
          <PromptAttachments {...props} onAttachmentsChange={() => fire("change")}>
            <Pick />
            <List />
          </PromptAttachments>
        </Contents>
      );
    },
  },
  MessageList: {
    uses: ["MessageList"],
    render: ({ C, node, props, attrs, children }) => {
      const MessageList = open(C.MessageList);
      return (
        <MessageList
          {...props}
          {...attrs}
          count={Array.isArray(node.children) ? node.children.length : 0}
        >
          {children}
        </MessageList>
      );
    },
  },
  Message: plain("Message"),
  StreamingText: {
    uses: ["StreamingText"],
    render: ({ C, props, attrs }) => {
      const StreamingText = open(C.StreamingText);
      return <StreamingText {...props} {...attrs} allowImage={noImage} />;
    },
  },
  CodeBlock: plain("CodeBlock", false),
  Reasoning: {
    uses: ["Reasoning", "ReasoningTrigger", "ReasoningContent"],
    render: ({ C, props, attrs, state, children }) => {
      const [Reasoning, Trigger, Content] = [
        open(C.Reasoning),
        open(C.ReasoningTrigger),
        open(C.ReasoningContent),
      ];
      return (
        <Reasoning {...omit(props, "open")} {...attrs} {...disclosure(state)}>
          <Trigger />
          <Content>{children}</Content>
        </Reasoning>
      );
    },
  },
  ToolCall: {
    uses: ["ToolCall"],
    render: ({ C, props, attrs, state, slots }) => {
      const ToolCall = open(C.ToolCall);
      return (
        <ToolCall
          {...omit(props, "open")}
          {...attrs}
          {...disclosure(state)}
          approval={slots.approval}
        />
      );
    },
  },
  Confirmation: {
    uses: ["Confirmation"],
    collects: ["approve", "deny", "edit"],
    render: ({ C, props, attrs, items, fireItem }) => {
      const Confirmation = open(C.Confirmation);
      const press = (part: string) => {
        const [item] = items(part);
        return item === undefined ? undefined : () => fireItem(item, "press");
      };
      return (
        <Confirmation
          {...props}
          {...attrs}
          onApprove={press("approve")}
          onDeny={press("deny")}
          onEdit={press("edit")}
        />
      );
    },
  },
  "Confirmation.approve": collected,
  "Confirmation.deny": collected,
  "Confirmation.edit": collected,
  ResponseError: {
    uses: ["ResponseError"],
    render: ({ C, props, attrs, state, fire }) => {
      const ResponseError = open(C.ResponseError);
      return (
        <ResponseError
          {...omit(props, "open")}
          {...attrs}
          {...disclosure(state)}
          onRetry={() => fire("press")}
        />
      );
    },
  },
  WorkingStatus: plain("WorkingStatus", false),
  TaskList: {
    uses: ["TaskList"],
    collects: ["item"],
    render: ({ C, props, attrs, items }) => {
      const TaskList = open(C.TaskList);
      return <TaskList {...props} {...attrs} tasks={tasksOf(items("item"))} />;
    },
  },
  "TaskList.item": collected,
  Citations: {
    uses: ["Citations", "CitationSources"],
    collects: ["source"],
    render: ({ C, props, attrs, items }) => {
      const [Citations, Sources] = [open(C.Citations), open(C.CitationSources)];
      const sources = items("source").map((item) => ({ ...item.props, type: "source" }));
      return (
        <Contents attrs={attrs}>
          <Citations {...props} sources={sources}>
            <Sources />
          </Citations>
        </Contents>
      );
    },
  },
  "Citations.source": collected,
  SourceCard: {
    uses: ["SourceCard"],
    render: ({ C, node, props, attrs }) => {
      const SourceCard = open(C.SourceCard);
      const { linkTarget, ...source } = props;
      return (
        <SourceCard
          {...(linkTarget === undefined ? {} : { linkTarget })}
          {...attrs}
          source={{ ...source, type: "source", sourceId: node.id }}
        />
      );
    },
  },
  MessageFeedback: {
    uses: ["MessageFeedback"],
    collects: ["reason"],
    submits: true,
    render: ({ C, props, attrs, state, items, fire }) => {
      const MessageFeedback = open(C.MessageFeedback);
      return (
        <MessageFeedback
          {...withValue(omit(props, "value"), state?.value)}
          {...attrs}
          reasons={choicesOf(items("reason"))}
          onValueChange={(value: string) => state?.set(value)}
          onSubmit={(submission: { value: string; reasons: readonly string[]; comment: string }) =>
            fire("submit", {
              value: submission.value,
              reasons: [...submission.reasons],
              comment: submission.comment,
            })
          }
        />
      );
    },
  },
  "MessageFeedback.reason": collected,
};

/** A rating that is not set yet is `undefined` to the component, never a value it does not know. */
function withValue(props: Readonly<Record<string, JsonValue>>, value: JsonValue | undefined) {
  return value === "up" || value === "down" ? { ...props, value } : { ...props, value: undefined };
}
