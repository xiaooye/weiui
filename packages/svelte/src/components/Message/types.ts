// Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0db27dac5a9707b0
import type { MessageStatus as CoreMessageStatus, MessagePart, MessageRole } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Give it its place among the loaded messages (`index`, from 0) inside a MessageList: the list's
 * position, Tab stop and keys are on it.
 */
export interface MessageProps
  extends Omit<
    SvelteHTMLElements["article"],
    "children" | "id" | "role" | "status" | "authorName" | "error" | "index" | "announce" | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  role: MessageRole;
  status?: CoreMessageStatus;
  /** The author's name; `message.author.<role>` when absent. */
  authorName?: string;
  /** What went wrong, for the `error` status. */
  error?: { message: string };
  /** Its place among the list's loaded messages, from 0. */
  index?: number;
  /** How its status is spoken; the provider's when absent. */
  announce?: "status" | "sentences" | "complete";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The author's name, the message's name: "You" or "Assistant" by role when none is given. */
export interface MessageAuthorProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/**
 * Decoration beside the author: an image (`src`, with `alt=""`: the name is in the author part),
 * or initials or an icon as content.
 */
export interface MessageAvatarProps extends Omit<SvelteHTMLElements["img"], "children" | "src"> {
  /** URL of the image representing the message author. */
  src?: string;
  /** The content. */
  children?: Snippet;
}

/** "Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise. */
export interface MessageStatusProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** A group named "Message actions": copy, retry, edit, feedback. */
export interface MessageActionsProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** When it was written; the text is the consumer's. */
export interface MessageTimeProps
  extends Omit<SvelteHTMLElements["time"], "children" | "dateTime" | "child"> {
  /** The machine-readable time (`createdAt`). */
  dateTime?: string;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * The message's content: its children, then its `parts`. A text part renders through
 * StreamingText (Markdown unless the user wrote it); every other part through the `part` slot (`{
 * part, index }`).
 */
export interface MessageBodyProps
  extends Omit<SvelteHTMLElements["div"], "children" | "parts" | "part"> {
  /** The message's parts. */
  parts?: readonly MessagePart[];
  /** The content. */
  children?: Snippet;
  /** The content of its part slot. */
  part?: Snippet<
    [
      {
        part: NonNullable<readonly MessagePart[] | undefined> extends readonly (infer Each)[]
          ? Each
          : unknown;
        index: number;
      },
    ]
  >;
}
