// Generated from packages/core/src/blueprint/components/ai/citations.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1948be0d4c7391f1
import type { SourcePart } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The markers and the source list of one message: its content holds the response's text with its
 * `CitationMarker`s, and its `CitationSources`.
 */
export interface CitationsProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The message's sources. */
  sources: readonly SourcePart[];
  /** Each source's number. */
  numbers?: ReadonlyMap<string, number>;
  linkTarget?: "_blank" | "_self";
  allowedProtocols?: readonly string[];
  /** The content. */
  children?: Snippet;
}

/**
 * A numbered link to its source in the list, named "Source n", described by a preview that shows
 * on hover and focus. A source the message does not give renders as `[n]` text.
 */
export interface CitationMarkerProps
  extends Omit<SvelteHTMLElements["a"], "children" | "sourceId"> {
  /** The source's `sourceId`. */
  sourceId: string;
}

/**
 * The numbered list of the message's sources, under a "Sources" heading: a `CitationSource` for
 * every source, in number order, unless its content gives them.
 */
export interface CitationSourcesProps
  extends Omit<SvelteHTMLElements["section"], "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The content. */
  children?: Snippet;
}

/** One source: a link when its URL passes the policy (text otherwise), then its host and kind. */
export interface CitationSourceProps
  extends Omit<SvelteHTMLElements["li"], "children" | "sourceId"> {
  /** The source's `sourceId`. */
  sourceId: string;
}
