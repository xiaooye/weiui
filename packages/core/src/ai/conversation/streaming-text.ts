/*
 * StreamingText (docs/design/ai-components.md §6.3): text that grows while a response streams.
 * Deltas go into the incremental parser (`markdown.ts`), which re-reads only the open end; the
 * blocks before it stay the same objects, so a runtime renders only what changed (D4). Subscribers
 * hear at most once per frame (D5). What it says to a screen reader is §4.2–4.3: in the
 * `"sentences"` mode, whole sentences in batches; in `"complete"`, the whole text at the end;
 * in `"status"` (the default) nothing — the Message says "Responding" and "Response complete".
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  pageTimers,
  updateStore,
} from "../../controllers/shared";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import { semanticPart, type WeiAttributeValue, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { sentencesOf } from "../../sentences";
import { createStore } from "../../store";
import { type AnnounceMode, announceThrough } from "../announcer";
import { LINK_REL } from "../links";
import type { CitationRef } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";
import {
  type Block,
  CITATION_MARK,
  type CitationNode,
  createMarkdownStream,
  type ImageNode,
  type LinkNode,
  type MarkdownStream,
  sanitizeSource,
} from "./markdown";
import { blockPlainText } from "./plain-text";

export interface StreamingTextState {
  /** The blocks as of the last notification. */
  blocks: readonly Block[];
  streaming: boolean;
}

export interface StreamingTextOptions extends AiControllerOptions {
  id: string;
  /** The text at first: what the server renders. @default "" */
  initialText?: string;
  /** Whether more text is coming. @default false */
  streaming?: Live<boolean>;
  /** `false` renders literal text in paragraphs (a user's message). @default true */
  markdown?: Live<boolean>;
  /** Where the text cites its sources (`TextPart.citations`). */
  citations?: Live<readonly CitationRef[] | undefined>;
  /**
   * The number of each source (`numberSources(message)`). Without it, sources are numbered in
   * the order this text first cites them.
   */
  sourceNumbers?: Live<ReadonlyMap<string, number> | undefined>;
  /** Added to a Markdown heading's level: `#` renders `h3`, capped at `h6`. @default 2 */
  headingOffset?: number;
  /** @remarks Target for links in the text.  @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** Protocols a link may use. @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
  /** When a link's host is shown after it. @default "mismatch" */
  linkHost?: "mismatch" | "always" | "never";
  /** Which image URLs render as images; every other image is text. @default () => false */
  allowImage?: (url: URL) => boolean;
  /** How much is spoken; `"off"` for text never announced (reasoning). @default "status" */
  announce?: Live<AnnounceMode | "off">;
  /** The least time between two batches of sentences, in milliseconds. @default 1500 */
  announceInterval?: number;
  /** A pause in the stream this long flushes the complete sentences, in milliseconds. @default 1000 */
  announcePause?: number;
  /**
   * How to wait for the next frame. @default `requestAnimationFrame`, looked up when called,
   * else the scheduler's 16 ms
   */
  frame?: (callback: () => void) => () => void;
}

export interface StreamingTextController extends Controller<StreamingTextState> {
  /** Adds a delta at the end. Reports WUI203 when the text is not streaming. */
  append(delta: string): void;
  /** The whole text: appended when it starts with the current text, else parsed again. */
  setText(text: string): void;
  /** Whether more text is coming; `false` closes every block and ends the announcing. */
  syncStreaming(streaming: boolean): void;
  /** Starts over. */
  reset(text?: string): void;
  /**
   * Says the text arrived live, as part of a new response, rather than as history: in the
   * `"sentences"` and `"complete"` modes a text that is already complete is spoken whole.
   */
  arrived(): void;
  /** The blocks now (parsing what is pending). */
  getBlocks(): readonly Block[];
  /**
   * The block the caret is drawn at the end of while the text streams: the last, when it is a
   * paragraph or a heading. `undefined` otherwise: the caret then follows the blocks.
   */
  getCaretBlock(): Block | undefined;
  /** The Markdown, as given: what Copy copies. */
  getSource(): string;
  /** The text as a screen reader is told it (§4.3). */
  getPlainText(): string;
  /** The text of an image shown as text: "Image: {alt}". */
  getImageText(alt: string): string;
  /** The hidden text after a link that opens a new tab. */
  getNewTabText(): string;
  /** A citation as text, for a runtime with no `renderCitation`: `[1]`. */
  getCitationText(node: CitationNode): string;
  /** Cancels a pending frame and the announcing timers. */
  dispose(): void;
  getRootProps(): WeiDOMProps;
  getBlockProps(block: Block): WeiDOMProps;
  getLinkProps(node: LinkNode): WeiDOMProps;
  getNewTabProps(): WeiDOMProps;
  getHostProps(): WeiDOMProps;
  getImageProps(node: ImageNode): WeiDOMProps;
  getCaretProps(): WeiDOMProps;
}

/** The citations of a text, grouped by where they stand, as markers and nodes. */
interface CitationPlan {
  /** Marker index → node. */
  readonly nodes: readonly Omit<CitationNode, "key">[];
  /** UTF-16 offset in the source → the marker that goes after it. */
  readonly at: ReadonlyMap<number, number>;
  /** The node that goes at the end of the text, for citations with no `end`. */
  readonly atEnd: Omit<CitationNode, "key"> | undefined;
  readonly key: string;
}

function planCitations(
  citations: readonly CitationRef[] | undefined,
  numbers: ReadonlyMap<string, number> | undefined,
): CitationPlan {
  const list = citations ?? [];
  const own = new Map<string, number>();
  const numberOf = (sourceId: string) => {
    const given = numbers?.get(sourceId);
    if (given !== undefined) return given;
    if (!own.has(sourceId)) own.set(sourceId, own.size + 1);
    return own.get(sourceId) as number;
  };
  // Every id numbered in the order of the list, so a marker's number never depends on parsing.
  for (const citation of list) numberOf(citation.sourceId);
  const groups = new Map<number | "end", string[]>();
  for (const citation of list) {
    const where = citation.end ?? "end";
    const ids = groups.get(where) ?? [];
    if (!ids.includes(citation.sourceId)) ids.push(citation.sourceId);
    groups.set(where, ids);
  }
  const node = (ids: string[]): Omit<CitationNode, "key"> => ({
    type: "citation",
    sourceIds: ids,
    numbers: ids.map(numberOf),
  });
  const nodes: Omit<CitationNode, "key">[] = [];
  const at = new Map<number, number>();
  for (const [where, ids] of [...groups].sort(([a], [b]) =>
    a === "end" ? 1 : b === "end" ? -1 : a - b,
  )) {
    if (where === "end") continue;
    at.set(where, nodes.length);
    nodes.push(node(ids));
  }
  const endIds = groups.get("end");
  const key = list.map((citation) => `${citation.sourceId}@${citation.end ?? ""}`).join("|");
  const numbersKey = numbers === undefined ? "" : [...numbers].join(",");
  return {
    nodes,
    at,
    atEnd: endIds === undefined ? undefined : node(endIds),
    key: `${key}#${numbersKey}`,
  };
}

/** `source[from, from + delta.length)` sanitized, with the markers that fall in it. */
function marked(delta: string, from: number, plan: CitationPlan): string {
  const clean = sanitizeSource(delta);
  if (plan.at.size === 0) return clean;
  let out = "";
  for (let index = 0; index <= clean.length; index += 1) {
    const offset = from + index;
    const marker = plan.at.get(offset);
    // A marker at an offset goes after the character before it: once, with the delta that ends there.
    if (marker !== undefined && (index > 0 || offset === 0))
      out += String.fromCharCode(CITATION_MARK + marker);
    if (index < clean.length) out += clean[index];
  }
  return out;
}

/** `blocks` with `node` after the last block's text (or in a paragraph of its own). */
function withEndCitation(
  blocks: readonly Block[],
  citation: Omit<CitationNode, "key">,
): readonly Block[] {
  const last = blocks[blocks.length - 1];
  // Keyed as the parser keys inlines: its place after the block's own.
  if (last !== undefined && (last.kind === "paragraph" || last.kind === "heading")) {
    const node: CitationNode = { ...citation, key: `n${last.inlines.length}` };
    return [...blocks.slice(0, -1), { ...last, inlines: [...last.inlines, node] }];
  }
  const node: CitationNode = { ...citation, key: "n0" };
  return [
    ...blocks,
    { key: `b${blocks.length}`, stable: last?.stable ?? true, kind: "paragraph", inlines: [node] },
  ];
}

export function createStreamingTextController(
  options: StreamingTextOptions,
): StreamingTextController {
  const ids = createIds("streaming-text", options.id);
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const interval = options.announceInterval ?? 1500;
  const pause = options.announcePause ?? 1000;
  const frame =
    options.frame ??
    ((callback: () => void) => {
      const request = (globalThis as { requestAnimationFrame?: (callback: () => void) => number })
        .requestAnimationFrame;
      if (typeof request !== "function") return schedule(callback, 16);
      const handle = request(callback);
      return () =>
        (globalThis as { cancelAnimationFrame?: (handle: number) => void }).cancelAnimationFrame?.(
          handle,
        );
    });

  if (options.allowImage !== undefined) {
    let admitsAnything = false;
    try {
      admitsAnything = options.allowImage(new URL("https://unknown-host.invalid/probe.png"));
    } catch {
      admitsAnything = false;
    }
    if (admitsAnything)
      warnOnce(
        "WUI206",
        describeDiagnostic(
          "StreamingText's allowImage admits an image from any host, so injected model output can load images (and leak data in their URLs)",
          "return true only for the hosts you trust",
        ),
      );
  }

  let source = options.initialText ?? "";
  let streaming = live(options.streaming ?? false);
  let markdown = live(options.markdown ?? true);
  let plan = planCitations(live(options.citations), live(options.sourceNumbers));

  const makeStream = (): MarkdownStream =>
    createMarkdownStream(
      {
        markdown,
        headingOffset: options.headingOffset,
        allowedProtocols: options.allowedProtocols,
        linkTarget: options.linkTarget,
        linkHost: options.linkHost,
        allowImage: options.allowImage,
        citation: (index) => plan.nodes[index],
      },
      !streaming,
    );
  let stream = makeStream();
  stream.append(marked(source, 0, plan));

  let lastBlocks: readonly Block[] | undefined;
  let lastEndCitation: { blocks: readonly Block[]; result: readonly Block[] } | undefined;
  /** The blocks now: parses what is pending, and checks the options that re-parse everything. */
  const current = (): readonly Block[] => {
    const nextMarkdown = live(options.markdown ?? true);
    const nextPlan = planCitations(live(options.citations), live(options.sourceNumbers));
    if (nextMarkdown !== markdown || nextPlan.key !== plan.key) {
      markdown = nextMarkdown;
      plan = nextPlan;
      stream = makeStream();
      stream.append(marked(source, 0, plan));
    }
    const blocks = stream.blocks();
    if (plan.atEnd === undefined) return blocks;
    if (lastEndCitation?.blocks === blocks) return lastEndCitation.result;
    const result = withEndCitation(blocks, plan.atEnd);
    lastEndCitation = { blocks, result };
    return result;
  };

  const store = createStore<StreamingTextState>({ blocks: current(), streaming });

  /* ── Plain text and announcing ───────────────────────────────────────────────────────── */

  const plainCache = new WeakMap<Block, string>();
  let stringsKey = "";
  /**
   * The plain text of `blocks`. `ended`: a line break after the last line when its block is
   * closed, so the sentence it ends counts as complete while the stream goes on.
   */
  const plainText = (blocks: readonly Block[], ended = false) => {
    const key = `${live(options.locale ?? "en")}\u0000${JSON.stringify(live(options.strings) ?? {})}`;
    const fresh = key !== stringsKey;
    stringsKey = key;
    const lines: string[] = [];
    let lastStable = false;
    for (const block of blocks) {
      let line = block.stable && !fresh ? plainCache.get(block) : undefined;
      if (line === undefined) {
        line = blockPlainText(block, text);
        if (block.stable) plainCache.set(block, line);
      }
      if (line !== "") {
        lines.push(line);
        lastStable = block.stable;
      }
    }
    const joined = lines.join("\n");
    return ended && lastStable && joined !== "" ? `${joined}\n` : joined;
  };

  const mode = () => live(options.announce ?? "status");
  /** How much of the plain text has been spoken, or was there before anything could be. */
  let spoken = plainText(store.getState().blocks, true).length;
  /** Whether this text was seen streaming, or arrived live: only then is it spoken. */
  let speaks = streaming;
  /** Running after a flush: no other flush before it ends (§4.3 rule 4). */
  let cooling: (() => void) | undefined;
  /** Running from the first delta after the start or a flush: its end allows a flush (rule 3a). */
  let batch: (() => void) | undefined;
  let intervalDue = false;
  let pauseDue = false;
  let pauseTimer: (() => void) | undefined;

  const say = (words: string) => {
    if (words.trim() !== "")
      announceThrough(options.announcer, "StreamingText", words.trim(), { kind: "content" });
  };

  /** The complete sentences not yet spoken, and where they end. */
  const pendingSentences = (): { words: string; end: number } | undefined => {
    const plain = plainText(current(), true);
    if (plain.length <= spoken) return undefined;
    const sentences = sentencesOf(plain.slice(spoken), live(options.locale ?? "en"));
    // The last one is still being written, unless a closed block ended it.
    if (!sentences.at(-1)?.endsWith("\n")) sentences.pop();
    const words = sentences.join("");
    return words.trim() === "" ? undefined : { words, end: spoken + words.length };
  };

  const tryFlush = () => {
    if (mode() !== "sentences" || !streaming || !speaks) return;
    if (cooling !== undefined || !(intervalDue || pauseDue)) return;
    const pending = pendingSentences();
    if (pending === undefined) return;
    say(pending.words);
    spoken = pending.end;
    intervalDue = false;
    pauseDue = false;
    batch?.();
    batch = undefined;
    cooling = schedule(() => {
      cooling = undefined;
      intervalDue = true;
      tryFlush();
    }, interval);
  };

  const onDelta = () => {
    if (mode() !== "sentences" || !streaming || !speaks) return;
    pauseDue = false;
    pauseTimer?.();
    pauseTimer = schedule(() => {
      pauseTimer = undefined;
      pauseDue = true;
      tryFlush();
    }, pause);
    if (cooling === undefined && batch === undefined && !intervalDue)
      batch = schedule(() => {
        batch = undefined;
        intervalDue = true;
        tryFlush();
      }, interval);
  };

  const stopTimers = () => {
    for (const cancel of [cooling, batch, pauseTimer]) cancel?.();
    cooling = undefined;
    batch = undefined;
    pauseTimer = undefined;
    intervalDue = false;
    pauseDue = false;
  };

  /** The end of a live text: the rest (`"sentences"`) or all of it (`"complete"`) is spoken. */
  const speakEnd = () => {
    stopTimers();
    if (!speaks) return;
    const plain = plainText(current(), true);
    if (mode() === "sentences" && plain.length > spoken) say(plain.slice(spoken));
    if (mode() === "complete") say(plain);
    spoken = plain.length;
  };

  /* ── Updates ──────────────────────────────────────────────────────────────────────────── */

  let cancelFrame: (() => void) | undefined;
  const notify = () => {
    cancelFrame?.();
    cancelFrame = undefined;
    updateStore(store, { blocks: current(), streaming });
    if (lastBlocks !== store.getState().blocks) {
      lastBlocks = store.getState().blocks;
      tryFlush();
    }
  };
  const later = () => {
    if (cancelFrame === undefined) cancelFrame = frame(notify);
  };

  const add = (delta: string) => {
    if (delta === "") return;
    stream.append(marked(delta, source.length, plan));
    source += delta;
    onDelta();
    later();
  };

  const reset = (next = "") => {
    source = next;
    stream = makeStream();
    stream.append(marked(source, 0, plan));
    spoken = 0;
    notify();
  };

  const linkAttributes = (node: LinkNode): Record<string, WeiAttributeValue> =>
    node.href === null
      ? { "data-pending": "" }
      : { href: node.href, rel: LINK_REL, ...(node.newTab ? { target: "_blank" } : {}) };

  return {
    ...baseController(store),
    append(delta) {
      if (!streaming)
        warnOnce(
          "WUI203",
          describeDiagnostic(
            "Text was appended to a StreamingText that is not streaming",
            "set `streaming` before appending, or replace the text with setText",
          ),
        );
      add(delta);
    },
    setText(next) {
      if (next === source) return;
      if (next.startsWith(source)) add(next.slice(source.length));
      else reset(next);
    },
    syncStreaming(next) {
      if (next === streaming) return;
      streaming = next;
      stream.setFinal(!next);
      if (next) {
        speaks = true;
        notify();
        return;
      }
      notify();
      speakEnd();
    },
    reset,
    arrived() {
      speaks = true;
      spoken = 0;
      if (!streaming) speakEnd();
    },
    getBlocks: current,
    getCaretBlock() {
      if (!store.getState().streaming) return undefined;
      const blocks = current();
      const last = blocks[blocks.length - 1];
      return last?.kind === "paragraph" || last?.kind === "heading" ? last : undefined;
    },
    getSource: () => source,
    getPlainText: () => plainText(current()),
    getImageText: (alt) => text("streamingText.image", { alt }),
    getNewTabText: () => text("streamingText.newTab"),
    getCitationText: (node) => node.numbers.map((number) => `[${number}]`).join(""),
    dispose() {
      cancelFrame?.();
      cancelFrame = undefined;
      stopTimers();
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("streaming-text", "root", {
          state: store.getState().streaming ? "streaming" : "complete",
        }),
        id: ids.root,
      },
    }),
    getBlockProps: (block) => ({
      attributes: {
        ...semanticPart("streaming-text", "block"),
        "data-kind": block.kind,
        "data-stable": block.stable ? "" : undefined,
        ...(block.kind === "list" && block.ordered && block.start !== 1
          ? { start: block.start }
          : {}),
      },
    }),
    getLinkProps: (node) => ({
      attributes: { ...semanticPart("streaming-text", "link"), ...linkAttributes(node) },
    }),
    getNewTabProps: () => ({ attributes: semanticPart("streaming-text", "newTab") }),
    getHostProps: () => ({ attributes: semanticPart("streaming-text", "host") }),
    getImageProps: (node) => ({
      attributes: {
        ...semanticPart("streaming-text", "image"),
        src: node.src,
        alt: node.alt,
        loading: "lazy",
        referrerpolicy: "no-referrer",
      },
    }),
    getCaretProps: () => ({
      attributes: { ...semanticPart("streaming-text", "caret"), "aria-hidden": "true" },
    }),
  };
}
