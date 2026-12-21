// Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1783c44ba282d586
import type { ToolCallStatus as CoreToolCallStatus } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ToolCallProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "name"
    | "title"
    | "status"
    | "input"
    | "inputSummary"
    | "output"
    | "error"
    | "open"
    | "defaultOpen"
    | "maxChars"
    | "formatValue"
    | "onOpenChange"
    | "approval"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The tool's machine name. */
  name: string;
  /** Its human name, shown instead of `name`. */
  title?: string;
  status: CoreToolCallStatus;
  /** The arguments: untrusted, shown as text. */
  input?: unknown;
  /** A one-line summary of `input`; derived from it when absent. */
  inputSummary?: string;
  /** The result: untrusted, shown as text. */
  output?: unknown;
  /** What went wrong, for a failed call. */
  error?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Characters of input or output shown before "Show all". */
  maxChars?: number;
  /** How a value becomes text. */
  formatValue?: (value: unknown) => string;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet;
  /** The content of its approval slot. */
  approval?: Snippet;
}

/**
 * The disclosure button: its name says the tool, its summary and its status. Its content replaces
 * them.
 */
export interface ToolCallTriggerProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The status in words, with an icon for the eye only. */
export interface ToolCallStatusProps extends Omit<SvelteHTMLElements["span"], "children"> {}

/**
 * Input and output (its content replaces them), rendered only while open. After them, when either
 * was shortened, a note and "Show all".
 */
export interface ToolCallContentProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The arguments, as text: never Markdown, never HTML. Nothing when there are none. */
export interface ToolCallInputProps
  extends Omit<SvelteHTMLElements["section"], "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/** The result, or the error, as text: never Markdown, never HTML. Nothing when there is none. */
export interface ToolCallOutputProps
  extends Omit<SvelteHTMLElements["section"], "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/**
 * Where the approval (the consumer's Confirmation) goes: outside the content, visible while the
 * call awaits approval only.
 */
export interface ToolCallApprovalProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
