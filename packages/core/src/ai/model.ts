/*
 * The data the AI components take (docs/design/ai-components.md §2): plain shapes, no SDK's types.
 * Mapping an SDK's message onto them is a few lines in the consumer's code; WeiUI follows no SDK.
 */

export type MessageRole = "user" | "assistant" | "system" | "tool";
export type MessageStatus = "pending" | "streaming" | "complete" | "error" | "stopped";
export type PartState = "streaming" | "complete";

/** One turn by one author. */
export interface Message {
  /** Unique in the list. */
  id: string;
  role: MessageRole;
  /** May be empty while pending. */
  parts: readonly MessagePart[];
  /** @default "complete" */
  status?: MessageStatus;
  author?: { name?: string; avatarUrl?: string };
  /** ISO 8601, rendered in `<time datetime>`. */
  createdAt?: string;
  error?: { message: string; retryable?: boolean };
  /** Carried, never read. */
  metadata?: Readonly<Record<string, unknown>>;
}

export type MessagePart =
  TextPart | ReasoningPart | ToolCallPart | ToolResultPart | FilePart | SourcePart | DataPart;

export interface TextPart {
  type: "text";
  /** Markdown for the assistant, literal text for the user (StreamingText `markdown`). */
  text: string;
  /** @default "complete" */
  state?: PartState;
  citations?: readonly CitationRef[];
}

/** A marker in `text`, after UTF-16 offset `end` (default: the end of the part). */
export interface CitationRef {
  sourceId: string;
  end?: number;
}

export interface ReasoningPart {
  type: "reasoning";
  text: string;
  state?: PartState;
  /** Some reasoning withheld by the provider. */
  redacted?: boolean;
  /** Epoch milliseconds. */
  startedAt?: number;
  /** Known once complete. */
  durationMs?: number;
}

export type ToolCallStatus =
  "pending" | "running" | "awaiting-approval" | "succeeded" | "failed" | "denied";

export interface ToolCallPart {
  type: "tool-call";
  toolCallId: string;
  /** The machine name. */
  name: string;
  /** The human name, shown instead of `name`. */
  title?: string;
  status: ToolCallStatus;
  input?: unknown;
  /** One line; Core derives one from `input` when absent. */
  inputSummary?: string;
  output?: unknown;
  error?: string;
}

/** For SDKs that send results apart from calls; `pairToolResults` folds it into its call. */
export interface ToolResultPart {
  type: "tool-result";
  toolCallId: string;
  output?: unknown;
  error?: string;
}

export interface FilePart {
  type: "file";
  mediaType: string;
  name?: string;
  url?: string;
  size?: number;
}

export interface SourcePart {
  type: "source";
  sourceId: string;
  /** @default "web" */
  kind?: "web" | "file" | "artifact";
  /** One of `url` and `title` is required. */
  url?: string;
  title?: string;
  snippet?: string;
  mediaType?: string;
}

export interface DataPart {
  type: "data";
  name: string;
  id?: string;
  data: unknown;
}

export type AttachmentStatus = "pending" | "uploading" | "done" | "error";

export interface PromptAttachment {
  id: string;
  name: string;
  size: number;
  mediaType: string;
  status: AttachmentStatus;
  /** 0–100. */
  progress?: number;
  error?: string;
  file?: unknown;
}

export type TaskStatus = "pending" | "in-progress" | "done" | "failed";

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  detail?: string;
  children?: readonly Task[];
}

/**
 * The number of each source of one message, from 1: its `SourcePart`s in order, then the ids its
 * text cites that no `SourcePart` gives, in the order they are first cited.
 */
export function numberSources(message: Message): ReadonlyMap<string, number> {
  const numbers = new Map<string, number>();
  const add = (sourceId: string) => {
    if (!numbers.has(sourceId)) numbers.set(sourceId, numbers.size + 1);
  };
  for (const part of message.parts) if (part.type === "source") add(part.sourceId);
  for (const part of message.parts)
    if (part.type === "text") for (const citation of part.citations ?? []) add(citation.sourceId);
  return numbers;
}

/**
 * The parts with each `ToolResultPart` folded into the `ToolCallPart` of the same `toolCallId`:
 * the call takes the result's `output` and `error`, and its status becomes `failed` with an error,
 * `succeeded` without. A result whose call is not among the parts stays where it is. With no result
 * to fold, the same array comes back.
 */
export function pairToolResults(parts: readonly MessagePart[]): readonly MessagePart[] {
  const results = new Map<string, ToolResultPart>();
  for (const part of parts) if (part.type === "tool-result") results.set(part.toolCallId, part);
  if (results.size === 0) return parts;
  const calls = new Set<string>();
  for (const part of parts) if (part.type === "tool-call") calls.add(part.toolCallId);
  const paired: MessagePart[] = [];
  for (const part of parts) {
    if (part.type === "tool-result") {
      if (!calls.has(part.toolCallId)) paired.push(part);
      continue;
    }
    const result = part.type === "tool-call" ? results.get(part.toolCallId) : undefined;
    if (part.type !== "tool-call" || result === undefined) {
      paired.push(part);
      continue;
    }
    const call: ToolCallPart = {
      ...part,
      status: result.error === undefined ? "succeeded" : "failed",
    };
    if ("output" in result) call.output = result.output;
    if (result.error !== undefined) call.error = result.error;
    paired.push(call);
  }
  return paired;
}
