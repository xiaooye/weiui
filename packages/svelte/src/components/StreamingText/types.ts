// Generated from packages/core/src/blueprint/components/ai/streaming-text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 94584640e321d8c4
import type { Block, CitationRef, fenceCode } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Give it the text so far and whether more is coming. The `code` slot replaces how a fence
 * renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).
 */
export interface StreamingTextProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "streaming"
    | "markdown"
    | "citations"
    | "sourceNumbers"
    | "headingOffset"
    | "linkTarget"
    | "allowedProtocols"
    | "linkHost"
    | "allowImage"
    | "announceInterval"
    | "announcePause"
    | "text"
    | "announce"
    | "citation"
    | "code"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** Whether more text is coming. */
  streaming?: boolean;
  /** `false` renders literal text in paragraphs (a user's message). */
  markdown?: boolean;
  /** Where the text cites its sources (`TextPart.citations`). */
  citations?: readonly CitationRef[];
  /**
   * The number of each source (`numberSources(message)`). Without it, sources are numbered in the
   * order this text first cites them.
   */
  sourceNumbers?: ReadonlyMap<string, number>;
  /** Added to a Markdown heading's level: `#` renders `h3`, capped at `h6`. */
  headingOffset?: number;
  linkTarget?: "_blank" | "_self";
  /** Protocols a link may use. */
  allowedProtocols?: readonly string[];
  /** When a link's host is shown after it. */
  linkHost?: "mismatch" | "always" | "never";
  /** Which image URLs render as images; every other image is text. */
  allowImage?: (url: URL) => boolean;
  /** The least time between two batches of sentences, in milliseconds. */
  announceInterval?: number;
  /** A pause in the stream this long flushes the complete sentences, in milliseconds. */
  announcePause?: number;
  /**
   * The text so far: a text that extends the last one is appended (only the open end is parsed
   * again); any other starts over.
   */
  text?: string;
  /** How the text is spoken; the provider's when absent. `"off"`: never. */
  announce?: "status" | "sentences" | "complete" | "off";
  /** The content of its citation slot. */
  citation?: Snippet<
    [
      {
        citation: NonNullable<
          NonNullable<
            NonNullable<readonly Block[]> extends readonly (infer Each)[] ? Each : unknown
          > extends infer Each
            ? Each extends unknown
              ? "inlines" extends keyof Each
                ? Each["inlines"]
                : undefined
              : never
            : never
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      },
    ]
  >;
  /** The content of its code slot. */
  code?: Snippet<
    [
      {
        code: ReturnType<typeof fenceCode>;
        language: NonNullable<
          NonNullable<readonly Block[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "language" extends keyof Each
              ? Each["language"]
              : undefined
            : never
          : never;
        streaming: boolean;
      },
    ]
  >;
}
