/*
 * The incremental Markdown parser of StreamingText (docs/design/ai-components.md §3, §11): model
 * text in, a tree of plain objects out, which a runtime turns into elements. Nothing here makes
 * HTML: every string ends as a text node (D2). It depends on nothing, and is pure: the same text
 * gives the same blocks on the server and in the page.
 *
 * Streaming. The text is cut into lines; a block whose end was decided by a complete line is
 * closed, and a closed block is frozen: the same object for the rest of the stream (D4). Only the
 * text after the last frozen block is parsed again when a delta arrives, so a delta costs what the
 * open block costs. While the text is still streaming, its end is read with the tail rules of §3:
 * never show a character that may still become syntax, never make a link before its URL is
 * complete and checked.
 *
 * Supported: paragraphs, ATX headings, emphasis, strong, strikethrough, inline code, fenced code,
 * blockquotes, ordered and unordered lists (nested), GFM tables (header row starting with `|`),
 * thematic breaks, links, autolinks, hard breaks. Everything else (raw HTML, indented code, setext
 * headings, reference links, footnotes, math) is text as typed. No lazy continuation lines.
 */

import { type CheckedLink, checkLink } from "../links";

/* ── The tree ───────────────────────────────────────────────────────────────────────────── */

/**
 * What every inline node has: a key the parser gives it, its path in the block (`n0`, `n2.1`…).
 * A settled block keeps its nodes, keys included; a runtime keys its rendering by it.
 */
export interface InlineBase {
  readonly key: string;
}

export interface TextNode extends InlineBase {
  readonly type: "text";
  readonly text: string;
}
export interface StrongNode extends InlineBase {
  readonly type: "strong";
  readonly children: readonly InlineNode[];
}
export interface EmphasisNode extends InlineBase {
  readonly type: "emphasis";
  readonly children: readonly InlineNode[];
}
export interface StrikeNode extends InlineBase {
  readonly type: "strike";
  readonly children: readonly InlineNode[];
}
export interface CodeNode extends InlineBase {
  readonly type: "code";
  readonly text: string;
}
/** A link: `href` is `null` while its URL streams (`pending`) — then it is no link yet. */
export interface LinkNode extends InlineBase {
  readonly type: "link";
  readonly href: string | null;
  /** The host to show after the link (`linkHost`), or `null`. */
  readonly host: string | null;
  /** Whether it opens a page (http, https) rather than another application. */
  readonly external: boolean;
  /** Whether it opens in a new tab, so the runtime adds the hidden "(opens in a new tab)". */
  readonly newTab: boolean;
  /** Its URL is still streaming. */
  readonly pending: boolean;
  readonly children: readonly InlineNode[];
}
/** A citation marker: rendered by the `renderCitation` slot, else `[n]` as text. */
export interface CitationNode extends InlineBase {
  readonly type: "citation";
  readonly sourceIds: readonly string[];
  readonly numbers: readonly number[];
}
export interface BreakNode extends InlineBase {
  readonly type: "break";
}
/** An image shown as text ("Image: {alt}"): the default for every image (D16). */
export interface ImageTextNode extends InlineBase {
  readonly type: "imageText";
  readonly alt: string;
}
/** An image `allowImage` admitted. */
export interface ImageNode extends InlineBase {
  readonly type: "image";
  readonly src: string;
  readonly alt: string;
}

export type InlineNode =
  | TextNode
  | StrongNode
  | EmphasisNode
  | StrikeNode
  | CodeNode
  | LinkNode
  | CitationNode
  | BreakNode
  | ImageTextNode
  | ImageNode;

interface BlockBase {
  /** `b0`, `b1`… by position: what a runtime keys the block by. */
  readonly key: string;
  /** Frozen: this very object for the rest of the stream. */
  readonly stable: boolean;
}
export interface ParagraphBlock extends BlockBase {
  readonly kind: "paragraph";
  readonly inlines: readonly InlineNode[];
}
export interface HeadingBlock extends BlockBase {
  readonly kind: "heading";
  /** The level rendered: the Markdown level plus `headingOffset`, at most 6. */
  readonly level: number;
  readonly inlines: readonly InlineNode[];
}
export interface CodeFenceBlock extends BlockBase {
  readonly kind: "code";
  /** The info string's first word, when it is a safe language name. */
  readonly language: string | undefined;
  /** One string per line, without the fence. */
  readonly lines: readonly string[];
  /** Its closing fence came (or the stream ended). */
  readonly closed: boolean;
}
export interface BlockquoteBlock extends BlockBase {
  readonly kind: "blockquote";
  readonly blocks: readonly Block[];
}
export interface ListItem {
  readonly key: string;
  readonly blocks: readonly Block[];
}
export interface ListBlock extends BlockBase {
  readonly kind: "list";
  readonly ordered: boolean;
  /** The first number of an ordered list. */
  readonly start: number;
  /** No blank line between its items: paragraphs in it render without `p`. */
  readonly tight: boolean;
  readonly items: readonly ListItem[];
}
export type TableAlign = "start" | "center" | "end" | undefined;
/** One cell of a table: its key is its column (`c0`…). */
export interface TableCell {
  readonly key: string;
  readonly inlines: readonly InlineNode[];
}
export interface TableRow {
  readonly key: string;
  readonly cells: readonly TableCell[];
}
export interface TableBlock extends BlockBase {
  readonly kind: "table";
  readonly align: readonly TableAlign[];
  readonly head: readonly TableCell[];
  readonly rows: readonly TableRow[];
  /** No more rows can come. */
  readonly closed: boolean;
}
export interface ThematicBreakBlock extends BlockBase {
  readonly kind: "thematicBreak";
}

export type Block =
  | ParagraphBlock
  | HeadingBlock
  | CodeFenceBlock
  | BlockquoteBlock
  | ListBlock
  | TableBlock
  | ThematicBreakBlock;

export type BlockKind = Block["kind"];

/* ── Inlines as parsed, before `keyInlines` gives them keys ───────────────────────────── */

interface RawParent<Type extends string> {
  readonly type: Type;
  readonly children: readonly RawInline[];
}
interface RawLink extends Omit<LinkNode, "key" | "children"> {
  readonly children: readonly RawInline[];
}
type RawInline =
  | Omit<TextNode, "key">
  | RawParent<"strong">
  | RawParent<"emphasis">
  | RawParent<"strike">
  | Omit<CodeNode, "key">
  | RawLink
  | Omit<CitationNode, "key">
  | Omit<BreakNode, "key">
  | Omit<ImageTextNode, "key">
  | Omit<ImageNode, "key">;

/** Gives each node its key: its path among `nodes` (`n0`, `n1`), then its children's (`n1.0`). */
function keyInlines(nodes: readonly RawInline[], prefix = "n"): InlineNode[] {
  return nodes.map((node, index) => {
    const key = `${prefix}${index}`;
    if ("children" in node)
      return { ...node, key, children: keyInlines(node.children, `${key}.`) } as InlineNode;
    return { ...node, key } as InlineNode;
  });
}

const keyCells = (cells: readonly (readonly RawInline[])[]): TableCell[] =>
  cells.map((inlines, index) => ({ key: `c${index}`, inlines: keyInlines(inlines) }));

/* ── What parsing needs to know ─────────────────────────────────────────────────────────── */

export interface MarkdownSettings {
  /** `false`: literal text in paragraphs (a user's message). @default true */
  markdown?: boolean;
  /** Added to a heading's level: `#` is `h3` with 2. @default 2 */
  headingOffset?: number;
  /** @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
  /** @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @default "mismatch" */
  linkHost?: "mismatch" | "always" | "never";
  /** @default () => false */
  allowImage?: (url: URL) => boolean;
  /** The citation for a marker of the text (§ citations in `createMarkdownStream`); keyed here. */
  citation?: (index: number) => Omit<CitationNode, "key"> | undefined;
}

interface Context {
  readonly markdown: boolean;
  readonly headingOffset: number;
  readonly link: (raw: string) => CheckedLink | undefined;
  readonly linkTarget: "_blank" | "_self";
  readonly linkHost: "mismatch" | "always" | "never";
  readonly allowImage: (url: URL) => boolean;
  readonly citation: (index: number) => Omit<CitationNode, "key"> | undefined;
}

function contextOf(settings: MarkdownSettings): Context {
  const policy = { allowedProtocols: settings.allowedProtocols };
  return {
    markdown: settings.markdown ?? true,
    headingOffset: settings.headingOffset ?? 2,
    link: (raw) => checkLink(raw, policy),
    linkTarget: settings.linkTarget ?? "_blank",
    linkHost: settings.linkHost ?? "mismatch",
    allowImage: settings.allowImage ?? (() => false),
    citation: settings.citation ?? (() => undefined),
  };
}

/** The first code point of the private-use area: a citation marker in the text being parsed. */
export const CITATION_MARK = 0xe000;
const MARK_RANGE = /[\uE000-\uF8FF]/g;

/** Model text with every private-use character replaced, so none can pose as a citation marker. */
export function sanitizeSource(text: string): string {
  return text.replace(MARK_RANGE, "\uFFFD");
}

/** A language name as a code block may show it: `[A-Za-z0-9+#._-]{1,32}`, else nothing. */
export function safeLanguage(language: string | undefined): string | undefined {
  return language !== undefined && /^[A-Za-z0-9+#._-]{1,32}$/.test(language) ? language : undefined;
}

/* ── Lines ──────────────────────────────────────────────────────────────────────────────── */

interface Line {
  readonly text: string;
  /** Ended by a line break (or the stream is over): its kind can no longer change. */
  readonly complete: boolean;
  /** Its offset in the text being parsed. */
  readonly start: number;
}

function toLines(text: string, final: boolean): Line[] {
  const lines: Line[] = [];
  let start = 0;
  for (;;) {
    const end = text.indexOf("\n", start);
    if (end < 0) {
      if (start < text.length) lines.push({ text: text.slice(start), complete: final, start });
      return lines;
    }
    lines.push({ text: text.slice(start, end).replace(/\r$/, ""), complete: true, start });
    start = end + 1;
  }
}

const isBlank = (text: string) => /^[ \t]*$/.test(text);

/** Leading tabs as four columns, so indentation can be counted. */
function expandTabs(text: string): string {
  const lead = /^[ \t]*/.exec(text)?.[0] ?? "";
  if (!lead.includes("\t")) return text;
  let columns = 0;
  for (const character of lead)
    columns = character === "\t" ? columns + 4 - (columns % 4) : columns + 1;
  return " ".repeat(columns) + text.slice(lead.length);
}

const indentOf = (text: string) => /^ */.exec(text)?.[0].length ?? 0;

/** `text` without up to `columns` leading spaces. */
function dedent(text: string, columns: number): string {
  const expanded = expandTabs(text);
  return expanded.slice(Math.min(columns, indentOf(expanded)));
}

/* ── Block starts ───────────────────────────────────────────────────────────────────────── */

const FENCE = /^( {0,3})(`{3,}|~{3,})(.*)$/;
const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;
const THEMATIC = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const QUOTE = /^ {0,3}> ?/;
const LIST_ITEM = /^( {0,3})([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*))?$/;
const DELIMITER_ROW = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

function fenceOf(text: string) {
  const match = FENCE.exec(text);
  if (match === null) return undefined;
  const [, indent = "", fence = "", info = ""] = match;
  if (fence.startsWith("`") && info.includes("`")) return undefined;
  return { indent: indent.length, fence, info: info.trim() };
}

function listItemOf(text: string) {
  const match = LIST_ITEM.exec(expandTabs(text));
  if (match === null) return undefined;
  const [, indent = "", marker = "", spacing, content = ""] = match;
  const ordered = /\d/.test(marker);
  const gap = spacing === undefined ? 1 : spacing.length > 4 ? 1 : spacing.length;
  const extra = spacing !== undefined && spacing.length > 4 ? " ".repeat(spacing.length - 1) : "";
  return {
    ordered,
    /** `-`, `+`, `*`, or the ordered list's delimiter `.` / `)`. */
    type: ordered ? marker.slice(-1) : marker,
    start: ordered ? Number.parseInt(marker, 10) : 1,
    width: indent.length + marker.length + gap,
    content: extra + content,
    empty: content.trim() === "",
  };
}

/** Whether a line still being typed could turn into the start of a block. */
function couldStartBlock(text: string): boolean {
  const t = expandTabs(text);
  if (/^ *$/.test(t)) return true;
  if (/^ {0,3}#{1,6}(?:[ \t]|$)/.test(t)) return true;
  if (/^ {0,3}(?:`{1,}|~{1,})$/.test(t) || /^ {0,3}(?:`{3,}|~{3,})/.test(t)) return true;
  if (/^ {0,3}>/.test(t)) return true;
  if (/^ {0,3}([-*_])[ \t]*(?:\1[ \t]*)*$/.test(t)) return true;
  if (/^ {0,3}[-*+](?:[ \t]|$)/.test(t)) return true;
  if (/^ {0,3}1(?:[.)](?:[ \t]|$))?$/.test(t) || /^ {0,3}1[.)][ \t]/.test(t)) return true;
  if (/^ {0,3}\|/.test(t)) return true;
  return false;
}

/** A line still being typed that is, so far, only a block's marker: nothing is shown for it. */
function isBareMarker(text: string): boolean {
  const t = expandTabs(text);
  return (
    /^ *$/.test(t) ||
    /^ {0,3}#{1,6}[ \t]*$/.test(t) ||
    /^ {0,3}>[ \t]*$/.test(t) ||
    /^ {0,3}[-*_+][-*_+ \t]*$/.test(t) ||
    /^ {0,3}\d{1,9}[.)]?[ \t]*$/.test(t) ||
    /^ {0,3}(?:`+|~+)$/.test(t)
  );
}

type Decision = "yes" | "no" | "unknown";

/** Whether a complete line breaks off a paragraph. `next` is the line after it, for a table. */
function interrupts(line: Line, next: Line | undefined, final: boolean): Decision {
  const text = expandTabs(line.text);
  if (isBlank(text)) return "yes";
  if (ATX.test(text) || fenceOf(text) !== undefined || QUOTE.test(text) || THEMATIC.test(text))
    return "yes";
  const item = listItemOf(text);
  if (item !== undefined && !item.empty && (!item.ordered || item.start === 1)) return "yes";
  if (/^ {0,3}\|/.test(text)) {
    if (next === undefined) return final ? "no" : "unknown";
    if (isDelimiterRow(next.text, cellsOf(text).length)) return next.complete ? "yes" : "unknown";
    if (!next.complete && /^[ \t|:-]*$/.test(next.text)) return "unknown";
  }
  return "no";
}

/* ── Tables ─────────────────────────────────────────────────────────────────────────────── */

/** A table row's cells, split on the pipes that are neither escaped nor inside code. */
function cellsOf(row: string): string[] {
  let text = row.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|") && !text.endsWith("\\|")) text = text.slice(0, -1);
  const cells: string[] = [];
  let cell = "";
  let ticks = 0;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index] ?? "";
    if (character === "\\" && text[index + 1] === "|") {
      cell += "|";
      index += 1;
    } else if (character === "`") {
      ticks = ticks === 0 ? 1 : 0;
      cell += character;
    } else if (character === "|" && ticks === 0) {
      cells.push(cell.trim());
      cell = "";
    } else cell += character;
  }
  cells.push(cell.trim());
  return cells;
}

function isDelimiterRow(text: string, columns: number): boolean {
  return DELIMITER_ROW.test(text) && cellsOf(text).length === columns;
}

function alignOf(cell: string): TableAlign {
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  return left && right ? "center" : right ? "end" : left ? "start" : undefined;
}

/* ── Block parsing ──────────────────────────────────────────────────────────────────────── */

/** A block as parsed, before it gets its key. */
type Draft =
  | { kind: "paragraph"; inlines: RawInline[] }
  | { kind: "heading"; level: number; inlines: RawInline[] }
  | { kind: "code"; language: string | undefined; lines: string[]; closed: boolean }
  | { kind: "blockquote"; blocks: Parsed[] }
  | {
      kind: "list";
      ordered: boolean;
      start: number;
      tight: boolean;
      items: { raw: string; tail: boolean; blocks: Parsed[] }[];
    }
  | {
      kind: "table";
      align: TableAlign[];
      head: RawInline[][];
      rows: { raw: string; cells: RawInline[][] }[];
      closed: boolean;
    }
  | { kind: "thematicBreak" };

interface Parsed {
  readonly draft: Draft;
  /** The index of the line after its last. */
  readonly next: number;
  /** Its end was decided by a complete line: it can no longer change. */
  readonly closed: boolean;
  /** Its source, for reusing an earlier parse of the same text. */
  readonly raw: string;
  /** It ends where the streaming text ends. */
  readonly tail: boolean;
}

/** Parses `lines`; `tail` says their text ends where the stream does, and is still streaming. */
function parseLines(lines: readonly Line[], context: Context, tail: boolean): Parsed[] {
  const parsed: Parsed[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] as Line;
    if (isBlank(line.text)) {
      index += 1;
      continue;
    }
    const block = context.markdown
      ? parseBlock(lines, index, context, tail)
      : parsePlain(lines, index, context, tail);
    if (block === undefined) break;
    parsed.push(block);
    index = block.next;
  }
  return parsed;
}

function rawOf(lines: readonly Line[], from: number, to: number): string {
  return lines
    .slice(from, to)
    .map((line) => line.text)
    .join("\n");
}

/** Whether the line at `index` decides a block's end for good. */
const decides = (lines: readonly Line[], index: number, tail: boolean) =>
  !tail || (lines[index]?.complete ?? false);

function made(
  lines: readonly Line[],
  from: number,
  next: number,
  draft: Draft,
  closed: boolean,
  tail: boolean,
): Parsed {
  return { draft, next, closed, raw: rawOf(lines, from, next), tail: tail && !closed };
}

function parseBlock(
  lines: readonly Line[],
  from: number,
  context: Context,
  tail: boolean,
): Parsed | undefined {
  const line = lines[from] as Line;
  const text = expandTabs(line.text);
  // A line still being typed that is only a marker so far: nothing shows until it says more.
  if (!line.complete && isBareMarker(text)) return undefined;

  const fence = fenceOf(text);
  if (fence !== undefined) return parseFence(lines, from, fence, tail);

  const heading = ATX.exec(text);
  if (heading !== null) {
    let content = heading[2] ?? "";
    content = content.replace(/(?:^|[ \t]+)#+[ \t]*$/, "");
    // A trailing `#` run may yet become the closing sequence: hidden while the line is typed.
    if (!line.complete) content = content.replace(/[ \t]+#*$/, "");
    const level = Math.min(6, (heading[1] ?? "#").length + context.headingOffset);
    const inlines = parseInline(content.trim(), context, !line.complete);
    return made(lines, from, from + 1, { kind: "heading", level, inlines }, line.complete, tail);
  }

  if (THEMATIC.test(text)) {
    if (!line.complete) return undefined;
    return made(lines, from, from + 1, { kind: "thematicBreak" }, true, tail);
  }

  if (QUOTE.test(text)) return parseQuote(lines, from, context, tail);

  const item = listItemOf(text);
  if (item !== undefined) {
    if (item.empty && !line.complete) return undefined;
    return parseList(lines, from, context, tail);
  }

  if (/^ {0,3}\|/.test(text)) {
    const table = parseTable(lines, from, context, tail);
    if (table !== "paragraph") return table;
  }

  return parseParagraph(lines, from, context, tail);
}

function parseFence(
  lines: readonly Line[],
  from: number,
  fence: { indent: number; fence: string; info: string },
  tail: boolean,
): Parsed | undefined {
  // The info line not yet ended: nothing for this block, not even an empty code block.
  if (!(lines[from] as Line).complete) return undefined;
  const language = safeLanguage(fence.info.split(/[ \t]/)[0]);
  const content: string[] = [];
  let index = from + 1;
  let closed = false;
  while (index < lines.length) {
    const line = lines[index] as Line;
    const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line.text);
    const closing =
      close !== null &&
      (close[1] ?? "").startsWith(fence.fence.charAt(0)) &&
      (close[1] ?? "").length >= fence.fence.length;
    if (!line.complete) {
      // A line that may still become the closing fence shows nothing yet.
      if (closing || /^ {0,3}(?:`+|~+)$/.test(line.text)) {
        index += 1;
        break;
      }
      content.push(dedent(line.text, fence.indent).replace(MARK_RANGE, ""));
      index += 1;
      break;
    }
    index += 1;
    if (closing) {
      closed = true;
      break;
    }
    content.push(dedent(line.text, fence.indent).replace(MARK_RANGE, ""));
  }
  if (!tail) closed = true;
  return made(lines, from, index, { kind: "code", language, lines: content, closed }, closed, tail);
}

function parseQuote(lines: readonly Line[], from: number, context: Context, tail: boolean): Parsed {
  const inner: Line[] = [];
  let index = from;
  while (index < lines.length) {
    const line = lines[index] as Line;
    const text = expandTabs(line.text);
    const marker = QUOTE.exec(text);
    if (marker === null) break;
    inner.push({ text: text.slice(marker[0].length), complete: line.complete, start: line.start });
    index += 1;
  }
  const closed = index < lines.length ? decides(lines, index, tail) : !tail;
  const reachesEnd = index >= lines.length;
  const blocks = parseLines(inner, context, tail && reachesEnd);
  return made(lines, from, index, { kind: "blockquote", blocks }, closed, tail);
}

function parseList(lines: readonly Line[], from: number, context: Context, tail: boolean): Parsed {
  const first = listItemOf(lines[from]?.text ?? "");
  if (first === undefined) throw new Error("parseList at a line that starts no list item");
  const items: { raw: string; tail: boolean; blocks: Parsed[] }[] = [];
  let tight = true;
  let index = from;
  let end = from;
  let item = first;
  for (;;) {
    // One item: its first line, then every line indented to its content, blank lines between.
    const content: Line[] = [
      { text: item.content, complete: (lines[index] as Line).complete, start: 0 },
    ];
    let cursor = index + 1;
    let lastContent = index;
    let blankInside = false;
    while (cursor < lines.length) {
      const line = lines[cursor] as Line;
      const text = expandTabs(line.text);
      if (isBlank(text)) {
        cursor += 1;
        continue;
      }
      if (indentOf(text) < item.width) break;
      if (cursor > lastContent + 1) blankInside = true;
      for (let blank = lastContent + 1; blank < cursor; blank += 1)
        content.push({ text: "", complete: true, start: 0 });
      content.push({ text: dedent(text, item.width), complete: line.complete, start: 0 });
      lastContent = cursor;
      cursor += 1;
    }
    end = lastContent + 1;
    const reachesEnd = cursor >= lines.length;
    if (blankInside && content.length > 1) tight = false;
    items.push({
      raw: rawOf(lines, index, end),
      tail: tail && reachesEnd,
      blocks: parseLines(content, context, tail && reachesEnd),
    });
    if (reachesEnd) break;
    const following = lines[cursor] as Line;
    const next = listItemOf(following.text);
    if (
      next === undefined ||
      next.ordered !== first.ordered ||
      next.type !== first.type ||
      THEMATIC.test(expandTabs(following.text))
    )
      break;
    if (next.empty && !following.complete) break;
    if (cursor > end) tight = false;
    index = cursor;
    item = next;
  }
  const after = (() => {
    let cursor = end;
    while (cursor < lines.length && isBlank((lines[cursor] as Line).text)) cursor += 1;
    return cursor;
  })();
  const closed = after < lines.length ? decides(lines, after, tail) : !tail;
  return made(
    lines,
    from,
    end,
    { kind: "list", ordered: first.ordered, start: first.start, tight, items },
    closed,
    tail,
  );
}

function parseTable(
  lines: readonly Line[],
  from: number,
  context: Context,
  tail: boolean,
): Parsed | undefined | "paragraph" {
  const header = lines[from] as Line;
  // A row still being typed before the delimiter row: held.
  if (!header.complete) return undefined;
  const headCells = cellsOf(header.text);
  const delimiter = lines[from + 1];
  if (delimiter === undefined) return tail ? undefined : "paragraph";
  if (!isDelimiterRow(delimiter.text, headCells.length)) {
    if (!delimiter.complete && /^[ \t|:-]*$/.test(delimiter.text)) return undefined;
    return "paragraph";
  }
  if (!delimiter.complete) return undefined;
  const align = cellsOf(delimiter.text).map(alignOf);
  const width = headCells.length;
  const cellsFor = (row: string) => {
    const cells = cellsOf(row).slice(0, width);
    while (cells.length < width) cells.push("");
    return cells.map((cell) => parseInline(cell, context, false));
  };
  const rows: { raw: string; cells: RawInline[][] }[] = [];
  let index = from + 2;
  while (index < lines.length) {
    const line = lines[index] as Line;
    const text = expandTabs(line.text);
    if (isBlank(text)) break;
    if (
      ATX.test(text) ||
      fenceOf(text) !== undefined ||
      QUOTE.test(text) ||
      THEMATIC.test(text) ||
      (listItemOf(text) !== undefined && !text.trimStart().startsWith("|"))
    )
      break;
    // The row in progress is held.
    if (!line.complete) break;
    rows.push({ raw: line.text, cells: cellsFor(line.text) });
    index += 1;
  }
  const closed = index < lines.length ? decides(lines, index, tail) : !tail;
  return made(
    lines,
    from,
    index,
    { kind: "table", align, head: cellsFor(header.text), rows, closed },
    closed,
    tail,
  );
}

function parseParagraph(
  lines: readonly Line[],
  from: number,
  context: Context,
  tail: boolean,
): Parsed {
  let index = from + 1;
  let closed: boolean | undefined;
  while (index < lines.length) {
    const line = lines[index] as Line;
    if (line.complete) {
      const decision = interrupts(line, lines[index + 1], !tail);
      if (decision === "yes") {
        closed = true;
        break;
      }
      if (decision === "unknown") {
        closed = false;
        break;
      }
    } else if (couldStartBlock(line.text)) {
      closed = false;
      break;
    }
    index += 1;
  }
  if (closed === undefined) closed = !tail;
  const reachesEnd = index >= lines.length;
  const text = lines
    .slice(from, index)
    .map((line) => line.text.replace(/^[ \t]+/, ""))
    .join("\n");
  const inlines = parseInline(text, context, tail && reachesEnd);
  return made(lines, from, index, { kind: "paragraph", inlines }, closed, tail);
}

/** `markdown: false`: paragraphs split at blank lines, every character as typed. */
function parsePlain(lines: readonly Line[], from: number, context: Context, tail: boolean): Parsed {
  let index = from;
  while (index < lines.length && !isBlank((lines[index] as Line).text)) index += 1;
  const closed = index < lines.length ? decides(lines, index, tail) : !tail;
  const inlines: RawInline[] = [];
  lines.slice(from, index).forEach((line, position) => {
    if (position > 0) inlines.push({ type: "break" });
    inlines.push(...literalInline(line.text, context));
  });
  return made(lines, from, index, { kind: "paragraph", inlines }, closed, tail);
}

/** Literal text, with only citation markers taken out of it. */
function literalInline(text: string, context: Context): RawInline[] {
  const nodes: RawInline[] = [];
  let buffer = "";
  for (const character of text) {
    const code = character.charCodeAt(0);
    if (code >= CITATION_MARK && code <= 0xf8ff) {
      if (buffer !== "") nodes.push({ type: "text", text: buffer });
      buffer = "";
      const citation = context.citation(code - CITATION_MARK);
      if (citation !== undefined) nodes.push(citation);
    } else buffer += character;
  }
  if (buffer !== "") nodes.push({ type: "text", text: buffer });
  return nodes;
}

/* ── Inline parsing ─────────────────────────────────────────────────────────────────────── */

interface Delimiter {
  kind: "delimiter";
  character: "*" | "_" | "~";
  count: number;
  readonly original: number;
  readonly canOpen: boolean;
  readonly canClose: boolean;
}
type Piece = { kind: "node"; node: RawInline } | Delimiter;

const PUNCTUATION = /[!-/:-@[-`{-~\p{P}\p{S}]/u;
const WHITESPACE = /\s/u;

function isPunctuation(character: string | undefined): boolean {
  return character !== undefined && PUNCTUATION.test(character);
}
function isSpace(character: string | undefined): boolean {
  return character === undefined || WHITESPACE.test(character);
}

/** The index after the code span that starts with a run of `ticks` backticks at `from`, or -1. */
function closingTicks(text: string, from: number, ticks: number): number {
  let index = from;
  while (index < text.length) {
    const found = text.indexOf("`", index);
    if (found < 0) return -1;
    let end = found;
    while (text[end] === "`") end += 1;
    if (end - found === ticks) return found;
    index = end;
  }
  return -1;
}

function codeText(raw: string): string {
  const text = raw.replace(/\n/g, " ").replace(MARK_RANGE, "");
  return text.length > 1 && text.startsWith(" ") && text.endsWith(" ") && text.trim() !== ""
    ? text.slice(1, -1)
    : text;
}

/** The index of the `]` that closes the `[` at `from`, or -1. */
function closingBracket(text: string, from: number): number {
  let depth = 0;
  for (let index = from; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\") index += 1;
    else if (character === "`") {
      let end = index;
      while (text[end] === "`") end += 1;
      const close = closingTicks(text, end, end - index);
      if (close >= 0) {
        index = close + (end - index) - 1;
      } else index = end - 1;
    } else if (character === "[") depth += 1;
    else if (character === "]") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/** A link destination and title after `(` at `from`: where it ends, or `undefined` unfinished. */
function destinationAt(
  text: string,
  from: number,
): { url: string; end: number } | "unfinished" | undefined {
  let index = from;
  while (text[index] === " " || text[index] === "\t" || text[index] === "\n") index += 1;
  let url = "";
  if (text[index] === "<") {
    const close = text.indexOf(">", index);
    if (close < 0) return /[\n]/.test(text.slice(index)) ? undefined : "unfinished";
    url = text.slice(index + 1, close);
    if (/[\n<]/.test(url)) return undefined;
    index = close + 1;
  } else {
    let depth = 0;
    const start = index;
    while (index < text.length) {
      const character = text[index] as string;
      if (character === "\\" && index + 1 < text.length) {
        index += 2;
        continue;
      }
      if (/\s/.test(character)) break;
      if (character === "(") depth += 1;
      if (character === ")") {
        if (depth === 0) break;
        depth -= 1;
      }
      index += 1;
    }
    url = text.slice(start, index).replace(/\\([!-/:-@[-`{-~])/g, "$1");
  }
  while (text[index] === " " || text[index] === "\t" || text[index] === "\n") index += 1;
  const quote = text[index];
  if (quote === '"' || quote === "'" || quote === "(") {
    const close = quote === "(" ? ")" : quote;
    const end = text.indexOf(close, index + 1);
    if (end < 0) return "unfinished";
    index = end + 1;
    while (text[index] === " " || text[index] === "\t" || text[index] === "\n") index += 1;
  }
  if (index >= text.length) return "unfinished";
  if (text[index] !== ")") return undefined;
  return { url: url.replace(MARK_RANGE, ""), end: index + 1 };
}

/** The host a link's text names, punycoded, or `undefined`. */
function hostNamed(text: string): string | undefined {
  const match = /(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]/i.exec(text);
  if (match === null) return undefined;
  try {
    return new URL(`http://${match[0]}`).hostname;
  } catch {
    return undefined;
  }
}

function plainOf(nodes: readonly RawInline[]): string {
  return nodes
    .map((node) =>
      node.type === "text" || node.type === "code"
        ? node.text
        : "children" in node
          ? plainOf(node.children)
          : "",
    )
    .join("");
}

function linkNode(
  checked: CheckedLink | undefined,
  children: RawInline[],
  context: Context,
): RawInline[] {
  if (checked === undefined) return children;
  const bare = (host: string) => host.replace(/^www\./, "");
  let host: string | null = null;
  if (checked.external && checked.host !== "") {
    if (context.linkHost === "always") host = checked.host;
    else if (context.linkHost === "mismatch") {
      const named = hostNamed(plainOf(children));
      if (
        named !== undefined &&
        bare(named) !== bare(checked.host) &&
        !checked.host.endsWith(`.${bare(named)}`)
      )
        host = checked.host;
    }
  }
  return [
    {
      type: "link",
      href: checked.href,
      host,
      external: checked.external,
      newTab: checked.external && context.linkTarget === "_blank",
      pending: false,
      children,
    },
  ];
}

function pendingLink(children: RawInline[]): RawInline {
  return {
    type: "link",
    href: null,
    host: null,
    external: false,
    newTab: false,
    pending: true,
    children,
  };
}

function imageNodes(url: string, alt: string, context: Context): RawInline[] {
  const checked = context.link(url);
  if (checked?.external) {
    try {
      const parsed = new URL(checked.href);
      if (context.allowImage(parsed)) return [{ type: "image", src: checked.href, alt }];
    } catch {
      // Not a URL after all: text.
    }
  }
  return [{ type: "imageText", alt }];
}

const BARE_URL = /^(?:https?:\/\/|www\.)[^\s<\uE000-\uF8FF]*/i;

/** A bare URL's end, GFM's way: trailing punctuation and an unbalanced `)` are not part of it. */
function trimUrl(url: string): string {
  let end = url.length;
  for (;;) {
    const last = url[end - 1];
    if (last !== undefined && /[?!.,:*_~'"]/.test(last)) end -= 1;
    else if (last === ")") {
      const slice = url.slice(0, end);
      const opens = slice.split("(").length - 1;
      const closes = slice.split(")").length - 1;
      if (closes > opens) end -= 1;
      else break;
    } else break;
  }
  return url.slice(0, end);
}

/**
 * Inline Markdown into nodes. `open`: `text` ends where the stream does, and is still streaming,
 * so the §3 tail rules apply to its end.
 */
function parseInline(text: string, context: Context, open: boolean): RawInline[] {
  const pieces: Piece[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer !== "") pieces.push({ kind: "node", node: { type: "text", text: buffer } });
    buffer = "";
  };
  const push = (...nodes: RawInline[]) => {
    flush();
    for (const node of nodes) pieces.push({ kind: "node", node });
  };

  let index = 0;
  while (index < text.length) {
    const character = text[index] as string;
    const code = character.charCodeAt(0);
    const atEnd = (end: number) => end >= text.length;

    if (code >= CITATION_MARK && code <= 0xf8ff) {
      const citation = context.citation(code - CITATION_MARK);
      if (citation !== undefined) push(citation);
      index += 1;
      continue;
    }

    if (character === "\\") {
      const next = text[index + 1];
      if (next === undefined) {
        if (!open) buffer += "\\";
        index += 1;
        continue;
      }
      if (next === "\n") {
        push({ type: "break" });
        index += 2;
        continue;
      }
      if (/[!-/:-@[-`{-~]/.test(next)) {
        buffer += next;
        index += 2;
        continue;
      }
      buffer += "\\";
      index += 1;
      continue;
    }

    if (character === "\n") {
      if (/ {2,}$/.test(buffer)) {
        buffer = buffer.replace(/ +$/, "");
        push({ type: "break" });
      } else {
        buffer = buffer.replace(/ +$/, "");
        buffer += "\n";
      }
      index += 1;
      continue;
    }

    if (character === "`") {
      let end = index;
      while (text[end] === "`") end += 1;
      const ticks = end - index;
      const close = closingTicks(text, end, ticks);
      if (close >= 0) {
        push({ type: "code", text: codeText(text.slice(end, close)) });
        index = close + ticks;
        continue;
      }
      if (open) {
        // Unclosed: styled as if closed; a lone trailing run is hidden.
        if (!atEnd(end)) push({ type: "code", text: codeText(text.slice(end)) });
        else flush();
        break;
      }
      buffer += text.slice(index, end);
      index = end;
      continue;
    }

    if (character === "!" && (text[index + 1] === "[" || (open && atEnd(index + 1)))) {
      if (atEnd(index + 1)) {
        index += 1;
        continue;
      }
      const close = closingBracket(text, index + 1);
      if (close >= 0 && text[close + 1] === "(") {
        const destination = destinationAt(text, close + 2);
        const alt = plainOf(parseInline(text.slice(index + 2, close), context, false));
        if (destination !== undefined && destination !== "unfinished") {
          push(...imageNodes(destination.url, alt, context));
          index = destination.end;
          continue;
        }
        if (destination === "unfinished" && open) break;
      } else if (open && (close < 0 || atEnd(close + 1))) {
        // An image still being typed shows nothing yet.
        break;
      }
      buffer += "!";
      index += 1;
      continue;
    }

    if (character === "[") {
      const close = closingBracket(text, index);
      if (close < 0) {
        if (open) {
          // `[text` with no `]` yet: the text, the bracket hidden.
          push(...parseInline(text.slice(index + 1), context, true));
          break;
        }
        buffer += "[";
        index += 1;
        continue;
      }
      const inner = () => parseInline(text.slice(index + 1, close), context, false);
      if (text[close + 1] === "(") {
        const destination = destinationAt(text, close + 2);
        if (destination !== undefined && destination !== "unfinished") {
          push(...linkNode(context.link(destination.url), inner(), context));
          index = destination.end;
          continue;
        }
        if (destination === "unfinished" && open) {
          push(pendingLink(inner()));
          break;
        }
      } else if (open && atEnd(close + 1)) {
        // `[text]` at the very end may still get its URL: its text, no brackets.
        push(...inner());
        break;
      }
      buffer += "[";
      index += 1;
      continue;
    }

    if (character === "<") {
      const rest = text.slice(index);
      const auto = /^<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)>/.exec(rest);
      if (auto !== null) {
        const url = auto[1] as string;
        const checked = context.link(url.replace(MARK_RANGE, ""));
        if (checked !== undefined) {
          push(...linkNode(checked, [{ type: "text", text: url }], context));
          index += auto[0].length;
          continue;
        }
      }
      const email = /^<([A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)>/.exec(
        rest,
      );
      if (email !== null) {
        const address = email[1] as string;
        push(
          ...linkNode(
            context.link(`mailto:${address}`),
            [{ type: "text", text: address }],
            context,
          ),
        );
        index += email[0].length;
        continue;
      }
      if (open) {
        // An autolink still being typed: its scheme hidden, then its URL as a pending link.
        if (/^<[A-Za-z][A-Za-z0-9+.-]*$/.test(rest)) break;
        const partial = /^<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)$/.exec(rest);
        if (partial !== null) {
          push(pendingLink([{ type: "text", text: partial[1] as string }]));
          break;
        }
      }
      buffer += "<";
      index += 1;
      continue;
    }

    if (
      (character === "h" || character === "H" || character === "w" || character === "W") &&
      (index === 0 || /[\s*_~(]/.test(text[index - 1] ?? ""))
    ) {
      const bare = BARE_URL.exec(text.slice(index));
      const prefix = bare === null ? 0 : (/^(?:https?:\/\/|www\.)/i.exec(bare[0])?.[0].length ?? 0);
      if (bare !== null && bare[0].length > prefix) {
        const whole = bare[0];
        if (open && atEnd(index + whole.length)) {
          // A URL still streaming is text until it ends.
          buffer += whole;
          index += whole.length;
          continue;
        }
        const url = trimUrl(whole);
        const href = /^www\./i.test(url) ? `http://${url}` : url;
        push(...linkNode(context.link(href), [{ type: "text", text: url }], context));
        index += url.length;
        continue;
      }
    }

    if (character === "*" || character === "_" || character === "~") {
      let end = index;
      while (text[end] === character) end += 1;
      const count = end - index;
      if (open && atEnd(end)) {
        // A lone trailing run may still grow or close something: hidden.
        flush();
        break;
      }
      if (character === "~" && count !== 2) {
        buffer += text.slice(index, end);
        index = end;
        continue;
      }
      const before = index === 0 ? undefined : text[index - 1];
      const after = text[end];
      const leftFlanking =
        !isSpace(after) && (!isPunctuation(after) || isSpace(before) || isPunctuation(before));
      const rightFlanking =
        !isSpace(before) && (!isPunctuation(before) || isSpace(after) || isPunctuation(after));
      const canOpen =
        character === "_"
          ? leftFlanking && (!rightFlanking || isPunctuation(before))
          : leftFlanking;
      const canClose =
        character === "_"
          ? rightFlanking && (!leftFlanking || isPunctuation(after))
          : rightFlanking;
      flush();
      pieces.push({ kind: "delimiter", character, count, original: count, canOpen, canClose });
      index = end;
      continue;
    }

    buffer += character;
    index += 1;
  }
  flush();
  processEmphasis(pieces);
  if (open) closeAtEnd(pieces);
  return toNodes(pieces);
}

function wrapNode(
  character: Delimiter["character"],
  use: number,
  children: RawInline[],
): RawInline {
  if (character === "~") return { type: "strike", children };
  return use === 2 ? { type: "strong", children } : { type: "emphasis", children };
}

/** CommonMark's "process emphasis", over the pieces, in place. */
function processEmphasis(pieces: Piece[]): void {
  let closerIndex = 0;
  while (closerIndex < pieces.length) {
    const closer = pieces[closerIndex] as Piece;
    if (closer.kind !== "delimiter" || !closer.canClose || closer.count === 0) {
      closerIndex += 1;
      continue;
    }
    let openerIndex = -1;
    for (let index = closerIndex - 1; index >= 0; index -= 1) {
      const opener = pieces[index] as Piece;
      if (opener.kind !== "delimiter" || opener.character !== closer.character) continue;
      if (!opener.canOpen || opener.count === 0) continue;
      if (closer.character === "~" && opener.count !== closer.count) continue;
      const odd =
        (opener.canClose || closer.canOpen) &&
        (opener.original + closer.original) % 3 === 0 &&
        !(opener.original % 3 === 0 && closer.original % 3 === 0);
      if (odd) continue;
      openerIndex = index;
      break;
    }
    if (openerIndex < 0) {
      closerIndex += 1;
      continue;
    }
    const opener = pieces[openerIndex] as Delimiter;
    const use = closer.character === "~" ? 2 : opener.count >= 2 && closer.count >= 2 ? 2 : 1;
    opener.count -= use;
    closer.count -= use;
    const node = wrapNode(
      opener.character,
      use,
      toNodes(pieces.slice(openerIndex + 1, closerIndex)),
    );
    pieces.splice(openerIndex + 1, closerIndex - openerIndex - 1, { kind: "node", node });
    closerIndex = openerIndex + 2;
    if (opener.count === 0) {
      pieces.splice(openerIndex, 1);
      closerIndex -= 1;
    }
    if (closer.count === 0) pieces.splice(closerIndex, 1);
  }
}

/** While streaming: an opener nothing closed yet is styled as if closed at the end. */
function closeAtEnd(pieces: Piece[]): void {
  const index = pieces.findIndex(
    (piece) => piece.kind === "delimiter" && piece.canOpen && piece.count > 0,
  );
  if (index < 0) return;
  const opener = pieces[index] as Delimiter;
  const inner = pieces.slice(index + 1);
  closeAtEnd(inner);
  let children = toNodes(inner);
  if (children.length === 0) {
    pieces.splice(index, pieces.length - index);
    return;
  }
  if (opener.character === "~") children = [wrapNode("~", 2, children)];
  else {
    if (opener.count >= 2) children = [wrapNode(opener.character, 2, children)];
    if (opener.count === 1 || opener.count >= 3)
      children = [wrapNode(opener.character, 1, children)];
  }
  pieces.splice(
    index,
    pieces.length - index,
    ...children.map((node) => ({ kind: "node", node }) as Piece),
  );
}

function toNodes(pieces: readonly Piece[]): RawInline[] {
  const nodes: RawInline[] = [];
  for (const piece of pieces) {
    const node: RawInline | undefined =
      piece.kind === "node"
        ? piece.node
        : piece.count > 0
          ? { type: "text", text: piece.character.repeat(piece.count) }
          : undefined;
    if (node === undefined) continue;
    const last = nodes[nodes.length - 1];
    if (node.type === "text" && last?.type === "text")
      nodes[nodes.length - 1] = { type: "text", text: last.text + node.text };
    else nodes.push(node);
  }
  return nodes;
}

/* ── Streams ────────────────────────────────────────────────────────────────────────────── */

/** Turns a draft into the block runtimes see, reusing `previous` where the source is the same. */
function finish(parsed: Parsed, key: string, stable: boolean, previous: Block | undefined): Block {
  const known = previous === undefined ? undefined : sources.get(previous);
  if (
    previous !== undefined &&
    known !== undefined &&
    known.raw === parsed.raw &&
    known.tail === parsed.tail &&
    previous.stable === stable &&
    previous.key === key
  )
    return previous;
  const draft = parsed.draft;
  let block: Block;
  switch (draft.kind) {
    case "paragraph":
      block = { key, stable, kind: "paragraph", inlines: keyInlines(draft.inlines) };
      break;
    case "heading":
      block = {
        key,
        stable,
        kind: "heading",
        level: draft.level,
        inlines: keyInlines(draft.inlines),
      };
      break;
    case "code":
      block = {
        key,
        stable,
        kind: "code",
        language: draft.language,
        lines: draft.lines,
        closed: draft.closed,
      };
      break;
    case "thematicBreak":
      block = { key, stable, kind: "thematicBreak" };
      break;
    case "blockquote": {
      const before = previous?.kind === "blockquote" ? previous.blocks : [];
      block = {
        key,
        stable,
        kind: "blockquote",
        blocks: draft.blocks.map((child, index) =>
          finish(child, `b${index}`, stable, before[index]),
        ),
      };
      break;
    }
    case "list": {
      const before = previous?.kind === "list" ? previous.items : [];
      block = {
        key,
        stable,
        kind: "list",
        ordered: draft.ordered,
        start: draft.start,
        tight: draft.tight,
        items: draft.items.map((item, index) => {
          const old = before[index];
          const oldSource = old === undefined ? undefined : itemSources.get(old);
          const source = `${stable}\u0000${item.tail}\u0000${item.raw}`;
          if (old !== undefined && oldSource === source) return old;
          const made: ListItem = {
            key: `i${index}`,
            blocks: item.blocks.map((child, position) =>
              finish(child, `b${position}`, stable, undefined),
            ),
          };
          itemSources.set(made, source);
          return made;
        }),
      };
      break;
    }
    case "table": {
      const before = previous?.kind === "table" ? previous.rows : [];
      block = {
        key,
        stable,
        kind: "table",
        align: draft.align,
        head: keyCells(draft.head),
        closed: draft.closed,
        rows: draft.rows.map((row, index) => {
          const old = before[index];
          if (old !== undefined && rowSources.get(old) === row.raw) return old;
          const made: TableRow = { key: `r${index}`, cells: keyCells(row.cells) };
          rowSources.set(made, row.raw);
          return made;
        }),
      };
      break;
    }
  }
  sources.set(block, { raw: parsed.raw, tail: parsed.tail });
  return block;
}

const sources = new WeakMap<Block, { raw: string; tail: boolean }>();
const itemSources = new WeakMap<ListItem, string>();
const rowSources = new WeakMap<TableRow, string>();

/** Markdown that grows: blocks frozen as they close, the rest parsed again on each change. */
export interface MarkdownStream {
  /** Adds text (already sanitized and marked) at the end. */
  append(text: string): void;
  /** Starts over with `text`. */
  reset(text: string): void;
  /** Whether the text is complete: `true` closes every block (§3 "End"). */
  setFinal(final: boolean): void;
  /** Every block, frozen ones first: the same objects for as long as they stay the same. */
  blocks(): readonly Block[];
  /** The text parsed, markers included. */
  text(): string;
}

/**
 * A stream of Markdown. The text it is given is already sanitized (`sanitizeSource`) and may hold
 * citation markers (`CITATION_MARK + n`), which `settings.citation(n)` turns into nodes.
 */
export function createMarkdownStream(settings: MarkdownSettings, final = false): MarkdownStream {
  const context = contextOf(settings);
  let source = "";
  let isFinal = final;
  let frozen: Block[] = [];
  let tailStart = 0;
  let tail: Block[] = [];
  let dirty = true;
  let all: readonly Block[] = [];

  const update = () => {
    if (!dirty) return;
    dirty = false;
    const text = source.slice(tailStart);
    const lines = toLines(text, isFinal);
    const parsed = parseLines(lines, context, !isFinal);
    let count = 0;
    for (const block of parsed) {
      if (!block.closed) break;
      const previous = tail[count];
      frozen.push(finish(block, `b${frozen.length}`, true, previous));
      count += 1;
    }
    if (count > 0) {
      const last = parsed[count - 1] as Parsed;
      const next = lines[last.next];
      tailStart += next === undefined ? text.length : next.start;
    }
    const previousTail = tail.slice(count);
    tail = parsed
      .slice(count)
      .map((block, index) =>
        finish(block, `b${frozen.length + index}`, false, previousTail[index]),
      );
    all = tail.length === 0 ? frozen.slice() : [...frozen, ...tail];
  };

  return {
    append(text) {
      if (text === "") return;
      source += text;
      // After the end every block was closed, some only by the end: parse it all again.
      if (isFinal) {
        frozen = [];
        tail = [];
        tailStart = 0;
      }
      dirty = true;
    },
    reset(text) {
      source = text;
      frozen = [];
      tail = [];
      tailStart = 0;
      dirty = true;
    },
    setFinal(next) {
      if (next === isFinal) return;
      isFinal = next;
      if (!next) {
        // Streaming again after the end: what the end closed may continue.
        frozen = [];
        tail = [];
        tailStart = 0;
      }
      dirty = true;
    },
    blocks() {
      update();
      return all;
    },
    text: () => source,
  };
}

/** The blocks of a complete text, in one go: what a stream of it ends with. */
export function parseMarkdown(text: string, settings: MarkdownSettings = {}): readonly Block[] {
  const stream = createMarkdownStream(settings, true);
  stream.append(sanitizeSource(text));
  return stream.blocks();
}

/* ── Rendering helpers ─────────────────────────────────────────────────────────────────────── */

/** A table column's alignment, for its cells' `text-align`: `undefined` when it has none. */
export function tableCellAlign(table: TableBlock, column: number): TableAlign {
  return table.align[column];
}

/** The fence's code as one text, its lines joined: what a code block shows and copies. */
export function fenceCode(block: CodeFenceBlock): string {
  return block.lines.join("\n");
}

/**
 * The text of a tight list's item that is one paragraph, rendered in the item without a
 * paragraph around it; `undefined` for any other item, whose blocks render as they are.
 */
export function tightItemInlines(
  list: ListBlock,
  item: ListItem,
): readonly InlineNode[] | undefined {
  const [only, ...rest] = item.blocks;
  return list.tight && rest.length === 0 && only?.kind === "paragraph" ? only.inlines : undefined;
}
