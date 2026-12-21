/*
 * What a response says, as a screen reader is told it (docs/design/ai-components.md §4.3 step 1):
 * the blocks as plain text, Markdown syntax gone. A closed code block is "Code, {language},
 * {lines} lines", a closed table "Table, {columns} columns, {rows} rows"; an open one says
 * nothing yet. Blocks are joined with a line break, which also ends a sentence.
 */

import type { AiTextKey, AiTextValues } from "../strings";
import type { Block, InlineNode } from "./markdown";

type Text = (key: AiTextKey, values?: AiTextValues) => string;

/** The plain text of inline nodes: their words, a break as a space, a citation as nothing. */
export function inlinePlainText(nodes: readonly InlineNode[], text: Text): string {
  let out = "";
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        out += node.text.replace(/\n/g, " ");
        break;
      case "code":
        out += node.text;
        break;
      case "break":
        out += " ";
        break;
      case "imageText":
        out += text("streamingText.image", { alt: node.alt });
        break;
      case "image":
        out += node.alt;
        break;
      case "citation":
        break;
      default:
        out += inlinePlainText(node.children, text);
    }
  }
  return out;
}

/** The plain text of one block; `""` for one that says nothing (yet). */
export function blockPlainText(block: Block, text: Text): string {
  switch (block.kind) {
    case "paragraph":
    case "heading":
      return inlinePlainText(block.inlines, text).trim();
    case "code":
      if (!block.closed) return "";
      return block.language === undefined
        ? text("streamingText.codeSummaryPlain", { count: block.lines.length })
        : text("streamingText.codeSummary", {
            language: block.language,
            count: block.lines.length,
          });
    case "table":
      if (!block.closed) return "";
      return text("streamingText.tableSummary", {
        columns: block.head.length,
        rows: block.rows.length,
      });
    case "blockquote":
      return blocksPlainText(block.blocks, text);
    case "list":
      return block.items
        .map((item) => blocksPlainText(item.blocks, text))
        .filter((line) => line !== "")
        .join("\n");
    case "thematicBreak":
      return "";
  }
}

/** The plain text of blocks, one line each. */
export function blocksPlainText(blocks: readonly Block[], text: Text): string {
  return blocks
    .map((block) => blockPlainText(block, text))
    .filter((line) => line !== "")
    .join("\n");
}

/**
 * `text` cut into sentences: `Intl.Segmenter` where the platform has one, else after `.`, `!`,
 * `?`, `。`, `！`, `？` followed by a space or the end, and after every line break. Each sentence
 * keeps its trailing space.
 */
export function sentencesOf(text: string, locale: string): string[] {
  const Segmenter = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: "sentence" },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;
  if (typeof Segmenter === "function") {
    const sentences: string[] = [];
    for (const { segment } of new Segmenter(locale, { granularity: "sentence" }).segment(text))
      sentences.push(segment);
    return sentences;
  }
  const sentences: string[] = [];
  const terminal = /[.!?\u3002\uFF01\uFF1F]/;
  let start = 0;
  const cut = (end: number) => {
    sentences.push(text.slice(start, end));
    start = end;
  };
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index] as string;
    if (character === "\n") {
      cut(index + 1);
      continue;
    }
    if (!terminal.test(character)) continue;
    let end = index + 1;
    while (end < text.length && terminal.test(text[end] as string)) end += 1;
    if (end < text.length && !/\s/.test(text[end] as string)) {
      index = end - 1;
      continue;
    }
    while (end < text.length && /[ \t]/.test(text[end] as string)) end += 1;
    cut(end);
    index = end - 1;
  }
  if (start < text.length) sentences.push(text.slice(start));
  return sentences;
}
