// Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 883bb5100c456db1
import type { FileRejection } from "@weiui/core";
import type { PromptAttachment as CorePromptAttachment } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no
 * element of its own.
 */
export interface PromptAttachmentsProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
  accept?: string;
  /** The largest a file may be, in bytes. */
  maxSize?: number;
  /** The most files the prompt may hold. */
  maxFiles?: number;
  /** Several files at once; without, the prompt holds one. */
  multiple?: boolean;
  disabled?: boolean;
  /**
   * The owner's attachments, while it holds one: shown as given, and changes are only reported.
   * `bind:attachments`.
   */
  attachments?: readonly CorePromptAttachment[];
  /** The attachments at first, while it holds its own state. */
  defaultAttachments?: readonly CorePromptAttachment[];
  /** Called with the attachments an interaction asks for. */
  onAttachmentsChange?: (attachments: readonly CorePromptAttachment[]) => void;
  onFilesAccepted?: (added: readonly CorePromptAttachment[]) => void;
  onReject?: (rejection: FileRejection) => void;
  onRetry?: (id: string) => void;
  /** The content. */
  children?: Snippet;
}

/** The "Attach files" button, and the file picker's hidden input beside it. */
export interface PromptAttachmentsPickProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The attachments, a named list; nothing while there are none. */
export interface PromptAttachmentsListProps extends Omit<SvelteHTMLElements["ul"], "children"> {
  /** The content. */
  children?: Snippet;
}

/**
 * One attachment, described by its error once it fails. By default: its name, its progress while
 * uploading, its error and Retry when it failed, and Remove.
 */
export interface PromptAttachmentProps
  extends Omit<SvelteHTMLElements["li"], "children" | "attachment"> {
  attachment: CorePromptAttachment;
  /** The content. */
  children?: Snippet;
}

/** The file's name: what the progress bar is named by. */
export interface PromptAttachmentNameProps extends Omit<SvelteHTMLElements["span"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The upload's progress bar, read as "Uploading {name}, {percent}%". */
export interface PromptAttachmentProgressProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** Why the upload failed (its `error`, else "Upload failed"): the item's description. */
export interface PromptAttachmentErrorProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
export interface PromptAttachmentRetryProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/**
 * "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else
 * Attach.
 */
export interface PromptAttachmentRemoveProps
  extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** What the prompt shows while files are dragged over it; hidden from assistive technology. */
export interface PromptAttachmentsDropOverlayProps
  extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** Why the latest files were turned away, as text (they were also announced); nothing otherwise. */
export interface PromptAttachmentsRejectionsProps
  extends Omit<SvelteHTMLElements["div"], "children"> {}
