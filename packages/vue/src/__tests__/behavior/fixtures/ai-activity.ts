/*
 * Vue's fixtures for the scenarios of the AI activity components (group C): tool calls,
 * reasoning, citations, confirmations, task lists, usage, feedback, sources, errors, status.
 */
import type { ConfirmationStatus, Task } from "@weiui/core/ai";
import type { FixtureName } from "@weiui/scenarios";
import { type Component, ref } from "vue";
import { fixture } from "./shared";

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

interface ConfirmationFixture {
  title?: string;
  description?: string;
  /** Shown at once, its arguments streaming, with "Finish arguments" instead of "Ask". */
  streamingFirst?: boolean;
  /** Attributes for the Confirmation (`focus-on-appear`, `destructive`, …). */
  more?: string;
}

/** A confirmation the owner answers a second after a choice is made, with the status it asked for. */
const confirmationFixture = ({
  title = "Send the email",
  description = "To the whole team.",
  streamingFirst = false,
  more = "",
}: ConfirmationFixture = {}) =>
  fixture(
    `
    <AiProvider>
      <button v-if="${streamingFirst}" type="button" @click="streaming = false">Finish arguments</button>
      <button v-else type="button" @click="shown = true">Ask</button>
      <Confirmation
        v-if="shown"
        title="${title}"
        description="${description}"
        :status="status"
        :streaming="streaming"
        ${more}
        @approve="answer('approved')"
        @deny="answer('denied')"
        @edit="answer('edited')"
      >
        <template #details><label><input type="checkbox" /> Always allow</label></template>
      </Confirmation>
    </AiProvider>
  `,
    () => {
      const status = ref<ConfirmationStatus>("pending");
      return {
        shown: ref(streamingFirst),
        streaming: ref(streamingFirst),
        status,
        // The owner acts on a choice, then answers: a second later.
        answer: (next: ConfirmationStatus) => {
          setTimeout(() => {
            status.value = next;
          }, 1000);
        },
      };
    },
  );

export const aiActivityFixtures: Partial<Record<FixtureName, Component>> = {
  "ai-citations": fixture(
    `
    <AiProvider>
      <Citations :sources="sources" :numbers="numbers">
        <p>
          Paris is the capital of France<CitationMarker source-id="s1" /><CitationMarker
            source-id="s2"
          /><CitationMarker source-id="gone" />.
        </p>
        <CitationSources />
      </Citations>
    </AiProvider>
  `,
    () => ({
      sources: [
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
      ],
      numbers: new Map([
        ["s1", 1],
        ["s2", 2],
        ["gone", 3],
      ]),
    }),
  ),
  "ai-confirmation": confirmationFixture(),
  "ai-confirmation-focus": confirmationFixture({ more: "focus-on-appear" }),
  "ai-confirmation-destructive": confirmationFixture({
    title: "Delete 3 files",
    description: "From the project folder.",
    more: 'destructive focus-on-appear initial-focus="approve"',
  }),
  "ai-confirmation-streaming": confirmationFixture({ streamingFirst: true }),
  "ai-confirmation-dialog": confirmationFixture({ more: 'presentation="dialog"' }),
  "ai-message-feedback": fixture(`
    <AiProvider>
      <MessageFeedback
        :reasons="[
          { value: 'wrong', label: 'Not accurate' },
          { value: 'long', label: 'Too long' },
        ]"
      />
      <button type="button">After</button>
    </AiProvider>
  `),
  "ai-tool-call": fixture(
    `
    <AiProvider>
      <ToolCall
        name="get_weather"
        title="Get weather"
        :status="failed ? 'failed' : 'succeeded'"
        :input="{ city: 'Paris' }"
        output="<b>21°C</b> sunny"
        :error="failed ? 'Service unavailable' : undefined"
      />
      <button type="button" @click="failed = true">Fail tool</button>
    </AiProvider>
  `,
    () => ({ failed: ref(false) }),
  ),
  "ai-tool-call-approval": fixture(`
    <AiProvider>
      <ToolCall name="delete_files" title="Delete files" status="awaiting-approval" :input="{ count: 3 }">
        <template #approval>
          <Confirmation title="Delete 3 files?" status="pending" @approve="() => {}" @deny="() => {}" />
        </template>
      </ToolCall>
    </AiProvider>
  `),
  "ai-tool-call-long": fixture(
    `
    <AiProvider>
      <ToolCall name="read_log" title="Read log" status="succeeded" default-open :max-chars="100" :output="long" />
    </AiProvider>
  `,
    () => ({ long: "x".repeat(500) }),
  ),
  "ai-task-list": fixture(
    `
    <AiProvider>
      <TaskList :tasks="tasks" />
      <button type="button" @click="failTests">Fail tests</button>
      <button type="button" @click="finish">Finish plan</button>
    </AiProvider>
  `,
    () => {
      const tasks = ref<readonly Task[]>(TASKS);
      return {
        tasks,
        failTests: () => {
          tasks.value = mapTasks(tasks.value, (task) =>
            task.id === "tests" ? { ...task, status: "failed" } : task,
          );
        },
        finish: () => {
          tasks.value = mapTasks(tasks.value, (task) =>
            task.status === "failed" ? task : { ...task, status: "done" },
          );
        },
      };
    },
  ),
  "ai-response-error": fixture(
    `
    <AiProvider>
      <article aria-label="Assistant message" tabindex="-1">
        <p v-if="state === 'recovered'">Recovered answer.</p>
        <ResponseError
          v-else
          message="The model is overloaded."
          details="HTTP 529: overloaded_error"
          :retrying="state === 'retrying'"
          @retry="retry"
        />
      </article>
    </AiProvider>
  `,
    () => {
      const state = ref<"failed" | "retrying" | "recovered">("failed");
      return {
        state,
        retry: () => {
          state.value = "retrying";
          setTimeout(() => {
            state.value = "recovered";
          }, 1000);
        },
      };
    },
  ),
  "ai-reasoning": fixture(
    `
    <AiProvider>
      <Reasoning :streaming="!done" :duration="done ? 12000 : undefined">
        <ReasoningTrigger />
        <ReasoningContent>
          <p>Considering the options.{{ done ? " Settled on one." : "" }}</p>
        </ReasoningContent>
      </Reasoning>
      <button type="button" @click="done = true">Finish thinking</button>
    </AiProvider>
  `,
    () => ({ done: ref(false) }),
  ),
  "ai-usage-meter": fixture(
    `
    <AiProvider>
      <UsageMeter :used="used" :max="200000" label="Context used" />
      <button type="button" @click="used = 170000">Use more</button>
    </AiProvider>
  `,
    () => ({ used: ref(150_000) }),
  ),
  "ai-source-card": fixture(
    `
    <AiProvider>
      <SourceCard :source="{ type: 'source', sourceId: 'guide', title: 'WeiUI guide', url: 'https://docs.example.com/guide' }" />
      <SourceCard
        :source="{ type: 'source', sourceId: 'plan', title: 'Release plan', kind: 'artifact' }"
        @open="opened = 'Opened: Release plan'"
      />
      <div role="status">{{ opened }}</div>
    </AiProvider>
  `,
    () => ({ opened: ref("") }),
  ),
  "ai-working-status": fixture(
    `
    <AiProvider>
      <WorkingStatus :label="label" show-elapsed />
      <button type="button" @click="label = 'Running tests'">Next step</button>
    </AiProvider>
  `,
    () => ({ label: ref("Reading files") }),
  ),
};
