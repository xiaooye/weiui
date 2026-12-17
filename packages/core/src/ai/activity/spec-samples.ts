import { type AnySample, sample, still } from "../../spec/sample";
import { createAnnouncer } from "../announcer";
import type { SourcePart, Task } from "../model";
import { createCitationsController } from "./citations";
import { createConfirmationController } from "./confirmation";
import { createMessageFeedbackController } from "./feedback";
import { createReasoningController } from "./reasoning";
import { createResponseErrorController } from "./response-error";
import { createSourceCardController } from "./source-card";
import { createTaskListController } from "./task-list";
import { createToolCallController } from "./tool-call";
import { createUsageMeterController } from "./usage-meter";
import { createWorkingStatusController } from "./working-status";

/**
 * Group C's entries of the specification's samples (`src/spec/samples.ts` spreads them in):
 * one per `create<Name>Controller` this group exports, under `<Name>`, written with `sample` from
 * `src/spec/sample.ts`. Every state of §8 is here; nothing waits on a real clock (`still`).
 */

const SOURCES: readonly SourcePart[] = [
  { type: "source", sourceId: "s1", url: "https://example.com/a", title: "A", snippet: "…" },
  { type: "source", sourceId: "s2", title: "Notes.md", kind: "file" },
];

const TASKS: readonly Task[] = [
  { id: "a", title: "Read", status: "done" },
  {
    id: "b",
    title: "Write",
    status: "in-progress",
    children: [{ id: "b1", title: "Tests", status: "pending" }],
  },
  { id: "c", title: "Ship", status: "failed", detail: "Checks failed" },
];

const noop = () => {};
/** An announcer whose timers never fire: a sample that speaks reports no WUI208. */
const announcer = createAnnouncer({ scheduler: still });

const toolCall = (more: Partial<Parameters<typeof createToolCallController>[0]> = {}) =>
  createToolCallController({
    id: "tc",
    name: "get_weather",
    status: "running",
    input: { city: "Paris" },
    scheduler: still,
    ...more,
  });

const confirmation = (more: Partial<Parameters<typeof createConfirmationController>[0]> = {}) =>
  createConfirmationController({
    id: "cf",
    title: "Delete 3 files",
    description: "From the project folder.",
    status: "pending",
    onApprove: noop,
    onDeny: noop,
    onEdit: noop,
    scheduler: still,
    announcer,
    ...more,
  });

const meter = (used: number) =>
  createUsageMeterController({ id: "um", used, max: 200_000, scheduler: still });

export const activitySamples: Readonly<Record<string, AnySample>> = {
  Citations: sample({
    create: () => createCitationsController({ id: "ct", sources: SOURCES, scheduler: still }),
    states: {
      "preview-open": (c) => c.preview("s1").syncOpen(true),
    },
    variants: {
      "missing-source": () =>
        createCitationsController({
          id: "ct",
          sources: SOURCES,
          numbers: new Map([
            ["s1", 1],
            ["s2", 2],
            ["gone", 3],
          ]),
          scheduler: still,
        }),
    },
    args: {
      getMarkerProps: [["s1"], ["gone"]],
      getPreviewProps: [["s1"]],
      getSourceProps: [["s1"], ["s2"]],
      getSourceLinkProps: [["s1"], ["s2"]],
    },
  }),
  Confirmation: sample({
    create: () => confirmation(),
    states: {
      resolving: (c) => c.approve(),
      approved: (c) => c.syncStatus("approved"),
      denied: (c) => c.syncStatus("denied"),
      editing: (c) => c.edit(),
    },
    variants: {
      "pending-destructive": () => confirmation({ destructive: true }),
      streaming: () => confirmation({ streaming: true }),
      dialog: () => confirmation({ presentation: "dialog" }),
    },
  }),
  MessageFeedback: sample({
    create: () =>
      createMessageFeedbackController({
        id: "mf",
        reasons: [{ value: "wrong", label: "Not accurate" }],
        scheduler: still,
        announcer,
      }),
    states: {
      up: (c) => c.press("up"),
      "down-with-form": (c) => {
        c.press("down");
        c.toggleReason("wrong");
      },
      submitted: (c) => {
        c.press("down");
        c.submit();
      },
    },
    args: { getReasonProps: [["wrong"]] },
  }),
  Reasoning: sample({
    create: () => createReasoningController({ id: "rs", streaming: true, scheduler: still }),
    states: { "done-open": (c) => c.open() },
    variants: {
      "done-with-duration": () =>
        createReasoningController({ id: "rs", duration: 12_000, scheduler: still }),
      redacted: () => createReasoningController({ id: "rs", redacted: true, scheduler: still }),
    },
  }),
  ResponseError: sample({
    create: () =>
      createResponseErrorController({
        id: "re",
        message: "The model is overloaded.",
        details: "HTTP 529",
        onRetry: noop,
        scheduler: still,
      }),
    states: { "details-open": (c) => c.open() },
    variants: {
      retrying: () =>
        createResponseErrorController({
          id: "re",
          retrying: true,
          onRetry: noop,
          scheduler: still,
        }),
      "not-retryable": () =>
        createResponseErrorController({ id: "re", retryable: false, scheduler: still }),
    },
  }),
  SourceCard: sample({
    create: () =>
      createSourceCardController({
        id: "sc",
        source: { type: "source", sourceId: "1", url: "https://example.com/a", title: "Guide" },
      }),
    variants: {
      file: () =>
        createSourceCardController({
          id: "sc",
          source: {
            type: "source",
            sourceId: "1",
            url: "https://example.com/r.pdf",
            title: "Report",
            kind: "file",
          },
          linkTarget: "_self",
        }),
      "artifact-button": () =>
        createSourceCardController({
          id: "sc",
          source: { type: "source", sourceId: "1", title: "Plan", kind: "artifact" },
          onOpen: noop,
        }),
    },
  }),
  TaskList: sample({
    create: () => createTaskListController({ id: "tl", tasks: TASKS, scheduler: still }),
    variants: {
      planning: () =>
        createTaskListController({
          id: "tl",
          tasks: [{ id: "a", title: "Read", status: "pending" }],
          scheduler: still,
        }),
      "finished-with-failure": () =>
        createTaskListController({
          id: "tl",
          tasks: [
            { id: "a", title: "Read", status: "done" },
            { id: "c", title: "Ship", status: "failed" },
          ],
          scheduler: still,
        }),
    },
    args: {
      getItemProps: TASKS.map((task): [Task] => [task]),
      getItemIconProps: TASKS.map((task): [Task] => [task]),
      getItemStatusProps: TASKS.map((task): [Task] => [task]),
    },
  }),
  ToolCall: sample({
    create: () => toolCall({ status: "pending" }),
    variants: {
      running: () => toolCall(),
      "succeeded-open": () =>
        toolCall({ status: "succeeded", output: { temperature: 21 }, defaultOpen: true }),
      failed: () => toolCall({ status: "failed", error: "Timed out", defaultOpen: true }),
      "awaiting-approval": () => toolCall({ status: "awaiting-approval" }),
      truncated: () =>
        toolCall({ status: "succeeded", output: "x".repeat(40), maxChars: 10, defaultOpen: true }),
    },
  }),
  UsageMeter: sample({
    create: () => meter(12_000),
    variants: { warn: () => meter(170_000), critical: () => meter(195_000) },
  }),
  WorkingStatus: sample({
    create: () => createWorkingStatusController({ scheduler: still }),
    variants: {
      "active-with-elapsed": () =>
        createWorkingStatusController({ showElapsed: true, scheduler: still }),
      inactive: () => createWorkingStatusController({ active: false, scheduler: still }),
    },
  }),
};
