// Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 47def4c03aba7e30
import type { HighlightToken } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Without content it renders the whole block: a header with the language, Copy and Wrap, then the
 * code.
 */
export interface CodeBlockProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "code"
    | "language"
    | "streaming"
    | "wrap"
    | "defaultWrap"
    | "highlight"
    | "copyText"
    | "copiedDuration"
    | "onWrapChange"
    | "onCopy"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  code: string;
  /** Kept only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
  language?: string;
  /** Whether more code is coming. */
  streaming?: boolean;
  /**
   * The owner's wrap, while it holds one: shown as given, and changes are only reported.
   * `bind:wrap`.
   */
  wrap?: boolean;
  /** The wrap at first, while it holds its own state. */
  defaultWrap?: boolean;
  /**
   * An outside highlighter: one token array per line. Called once streaming has ended, and again
   * when the code changes after that; synchronous, so the server renders highlighted code.
   */
  highlight?: (
    code: string,
    language: string | undefined,
  ) => readonly (readonly HighlightToken[])[];
  /** Writes the code to the clipboard; one that returns nothing has finished. */
  copyText?: (text: string) => Promise<void> | void;
  /** How long Copy says "Copied", in milliseconds. */
  copiedDuration?: number;
  /** Called with the wrap an interaction asks for. */
  onWrapChange?: (wrap: boolean) => void;
  onCopy?: (text: string) => void;
  /** The content. */
  children?: Snippet;
}

export interface CodeBlockHeaderProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The language's name; nothing when the block has none. */
export interface CodeBlockLanguageProps extends Omit<SvelteHTMLElements["span"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** Named by what it shows: "Copy code", and "Copied" for a moment after copying. */
export interface CodeBlockCopyProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** A toggle button: wrap long lines, or scroll them. */
export interface CodeBlockWrapProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The code, one line per `span`; a focusable, named region while it overflows without wrapping. */
export interface CodeBlockCodeProps extends Omit<SvelteHTMLElements["pre"], "children"> {}
