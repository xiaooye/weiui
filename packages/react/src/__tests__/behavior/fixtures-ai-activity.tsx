/*
 * React's fixtures for group C's scenarios (`@weiui/scenarios`, `aiActivityFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { ConfirmationStatus, Task, ToolCallStatus } from "@weiui/core/ai";
import type { AiActivityFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import {
  CitationMarker,
  CitationSources,
  Citations,
  Confirmation,
  MessageFeedback,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
  ResponseError,
  SourceCard,
  TaskList,
  ToolCall,
  UsageMeter,
  WorkingStatus,
} from "../../ai/components/activity";
import { AiProvider } from "../../ai/headless/shared";

function ToolCallFixture() {
  const [failed, setFailed] = useState(false);
  return (
    <AiProvider>
      <ToolCall
        name="get_weather"
        title="Get weather"
        status={failed ? "failed" : "succeeded"}
        input={{ city: "Paris" }}
        output="<b>21°C</b> sunny"
        error={failed ? "Service unavailable" : undefined}
      />
      <button type="button" onClick={() => setFailed(true)}>
        Fail tool
      </button>
    </AiProvider>
  );
}

function ToolCallApprovalFixture() {
  const status: ToolCallStatus = "awaiting-approval";
  return (
    <AiProvider>
      <ToolCall
        name="delete_files"
        title="Delete files"
        status={status}
        input={{ count: 3 }}
        approval={
          <Confirmation
            title="Delete 3 files?"
            status="pending"
            onApprove={() => {}}
            onDeny={() => {}}
          />
        }
      />
    </AiProvider>
  );
}

function ToolCallLongFixture() {
  return (
    <AiProvider>
      <ToolCall
        name="read_log"
        title="Read log"
        status="succeeded"
        defaultOpen
        maxChars={100}
        output={"x".repeat(500)}
      />
    </AiProvider>
  );
}

function ReasoningFixture() {
  const [done, setDone] = useState(false);
  return (
    <AiProvider>
      <Reasoning streaming={!done} duration={done ? 12_000 : undefined}>
        <ReasoningTrigger />
        <ReasoningContent>
          <p>Considering the options.{done ? " Settled on one." : ""}</p>
        </ReasoningContent>
      </Reasoning>
      <button type="button" onClick={() => setDone(true)}>
        Finish thinking
      </button>
    </AiProvider>
  );
}

function CitationsFixture() {
  return (
    <AiProvider>
      <Citations
        sources={[
          {
            type: "source",
            sourceId: "s1",
            title: "Paris — Wikipedia",
            url: "https://en.wikipedia.org/wiki/Paris",
            snippet: "Paris is the capital of France.",
          },
          {
            type: "source",
            sourceId: "s2",
            title: "France facts",
            url: "https://example.com/france",
          },
        ]}
        numbers={
          new Map([
            ["s1", 1],
            ["s2", 2],
            ["gone", 3],
          ])
        }
      >
        <p>
          Paris is the capital of France
          <CitationMarker sourceId="s1" />
          <CitationMarker sourceId="s2" />
          <CitationMarker sourceId="gone" />.
        </p>
        <CitationSources />
      </Citations>
    </AiProvider>
  );
}

interface ConfirmationFixtureProps {
  title?: string;
  description?: string;
  destructive?: boolean;
  focusOnAppear?: boolean;
  initialFocus?: "deny" | "approve";
  presentation?: "inline" | "dialog";
  streamingFirst?: boolean;
}

function ConfirmationFixture({
  title = "Send the email",
  description = "To the whole team.",
  streamingFirst = false,
  ...more
}: ConfirmationFixtureProps) {
  const [shown, setShown] = useState(streamingFirst);
  const [streaming, setStreaming] = useState(streamingFirst);
  const [status, setStatus] = useState<ConfirmationStatus>("pending");
  // The owner acts on a choice, then answers: a second later.
  const answer = (next: ConfirmationStatus) => () => {
    setTimeout(() => setStatus(next), 1000);
  };
  return (
    <AiProvider>
      {streamingFirst ? (
        <button type="button" onClick={() => setStreaming(false)}>
          Finish arguments
        </button>
      ) : (
        <button type="button" onClick={() => setShown(true)}>
          Ask
        </button>
      )}
      {shown ? (
        <Confirmation
          title={title}
          description={description}
          status={status}
          streaming={streaming}
          onApprove={answer("approved")}
          onDeny={answer("denied")}
          onEdit={answer("edited")}
          details={
            <label>
              <input type="checkbox" /> Always allow
            </label>
          }
          {...more}
        />
      ) : null}
    </AiProvider>
  );
}

const TASKS: readonly Task[] = [
  { id: "read", title: "Read the files", status: "done" },
  {
    id: "write",
    title: "Write the fix",
    status: "in-progress",
    children: [
      { id: "parser", title: "Parser", status: "done" },
      { id: "tests", title: "Tests", status: "pending" },
    ],
  },
  { id: "pr", title: "Open a pull request", status: "pending" },
];

function mapTasks(tasks: readonly Task[], change: (task: Task) => Task): Task[] {
  return tasks.map((task) => {
    const changed = change(task);
    return task.children === undefined
      ? changed
      : { ...changed, children: mapTasks(task.children, change) };
  });
}

function TaskListFixture() {
  const [tasks, setTasks] = useState<readonly Task[]>(TASKS);
  return (
    <AiProvider>
      <TaskList tasks={tasks} />
      <button
        type="button"
        onClick={() =>
          setTasks((now) =>
            mapTasks(now, (task) => (task.id === "tests" ? { ...task, status: "failed" } : task)),
          )
        }
      >
        Fail tests
      </button>
      <button
        type="button"
        onClick={() =>
          setTasks((now) =>
            mapTasks(now, (task) =>
              task.status === "failed" ? task : { ...task, status: "done" },
            ),
          )
        }
      >
        Finish plan
      </button>
    </AiProvider>
  );
}

function UsageMeterFixture() {
  const [used, setUsed] = useState(150_000);
  return (
    <AiProvider>
      <UsageMeter used={used} max={200_000} label="Context used" />
      <button type="button" onClick={() => setUsed(170_000)}>
        Use more
      </button>
    </AiProvider>
  );
}

function MessageFeedbackFixture() {
  return (
    <AiProvider>
      <MessageFeedback
        reasons={[
          { value: "wrong", label: "Not accurate" },
          { value: "long", label: "Too long" },
        ]}
      />
      <button type="button">After</button>
    </AiProvider>
  );
}

function SourceCardFixture() {
  const [opened, setOpened] = useState("");
  return (
    <AiProvider>
      <SourceCard
        source={{
          type: "source",
          sourceId: "guide",
          title: "WeiUI guide",
          url: "https://docs.example.com/guide",
        }}
      />
      <SourceCard
        source={{ type: "source", sourceId: "plan", title: "Release plan", kind: "artifact" }}
        onOpen={() => setOpened("Opened: Release plan")}
      />
      <div role="status">{opened}</div>
    </AiProvider>
  );
}

function ResponseErrorFixture() {
  const [state, setState] = useState<"failed" | "retrying" | "recovered">("failed");
  return (
    <AiProvider>
      <article aria-label="Assistant message" tabIndex={-1}>
        {state === "recovered" ? (
          <p>Recovered answer.</p>
        ) : (
          <ResponseError
            message="The model is overloaded."
            details="HTTP 529: overloaded_error"
            retrying={state === "retrying"}
            onRetry={() => {
              setState("retrying");
              setTimeout(() => setState("recovered"), 1000);
            }}
          />
        )}
      </article>
    </AiProvider>
  );
}

function WorkingStatusFixture() {
  const [label, setLabel] = useState("Reading files");
  return (
    <AiProvider>
      <WorkingStatus label={label} showElapsed />
      <button type="button" onClick={() => setLabel("Running tests")}>
        Next step
      </button>
    </AiProvider>
  );
}

export const aiActivityFixtures: Record<AiActivityFixtureName, ComponentType> = {
  "ai-tool-call": ToolCallFixture,
  "ai-tool-call-approval": ToolCallApprovalFixture,
  "ai-tool-call-long": ToolCallLongFixture,
  "ai-reasoning": ReasoningFixture,
  "ai-citations": CitationsFixture,
  "ai-confirmation": () => <ConfirmationFixture />,
  "ai-confirmation-focus": () => <ConfirmationFixture focusOnAppear />,
  "ai-confirmation-destructive": () => (
    <ConfirmationFixture
      title="Delete 3 files"
      description="From the project folder."
      destructive
      focusOnAppear
      initialFocus="approve"
    />
  ),
  "ai-confirmation-streaming": () => <ConfirmationFixture streamingFirst />,
  "ai-confirmation-dialog": () => <ConfirmationFixture presentation="dialog" />,
  "ai-task-list": TaskListFixture,
  "ai-usage-meter": UsageMeterFixture,
  "ai-message-feedback": MessageFeedbackFixture,
  "ai-source-card": SourceCardFixture,
  "ai-response-error": ResponseErrorFixture,
  "ai-working-status": WorkingStatusFixture,
};
