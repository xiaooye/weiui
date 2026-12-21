/*
 * Tool input and output as text (docs/design/ai-components.md §8.1, §11): untrusted values the
 * agent hands over, shown in a `pre` as plain text — never Markdown, never HTML — and cut to a
 * length a page can hold.
 */

/** How long a one-line summary of a tool's input may be before it is cut. */
export const SUMMARY_LENGTH = 80;

const ELLIPSIS = "…";

/**
 * `value` as text: a string as it is, anything else as indented JSON. A value JSON cannot write
 * (a cycle, a `bigint`, a function) still comes out as text: `[Circular]`, its digits, its kind.
 */
export function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined) return "";
  return stringify(value, 2);
}

function stringify(value: unknown, indent: number | undefined): string {
  const seen = new WeakSet<object>();
  try {
    const text = JSON.stringify(
      value,
      (_key, item: unknown) => {
        if (typeof item === "bigint") return item.toString();
        if (typeof item === "function") return `[${typeof item}]`;
        if (typeof item === "symbol") return item.toString();
        if (typeof item === "object" && item !== null) {
          if (seen.has(item)) return "[Circular]";
          seen.add(item);
        }
        return item;
      },
      indent,
    );
    return text ?? String(value);
  } catch {
    return String(value);
  }
}

/**
 * The first `max` characters of `text` (by code point, so no character is split in two) and
 * whether anything was left out.
 */
export function cutText(text: string, max: number): { text: string; truncated: boolean } {
  if (text.length <= max) return { text, truncated: false };
  const points = Array.from(text);
  if (points.length <= max) return { text, truncated: false };
  return { text: points.slice(0, Math.max(0, max)).join(""), truncated: true };
}

/**
 * A tool's input in one line: a string with its whitespace folded, anything else as compact JSON;
 * cut at `SUMMARY_LENGTH` characters with "…". Empty for no input.
 */
export function summarizeInput(input: unknown): string {
  if (input === undefined) return "";
  const line = (typeof input === "string" ? input : stringify(input, undefined))
    .replace(/\s+/g, " ")
    .trim();
  const cut = cutText(line, SUMMARY_LENGTH);
  return cut.truncated ? `${cut.text}${ELLIPSIS}` : cut.text;
}
