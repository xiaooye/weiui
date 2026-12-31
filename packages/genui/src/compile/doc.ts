/*
 * Text laid out to a width: what fits stays on one line, what does not breaks at its lines. A small
 * form of Wadler's printer, for the code `compileView` writes.
 */

export type Doc =
  | string
  | readonly Doc[]
  | { readonly type: "group"; readonly doc: Doc }
  | { readonly type: "indent"; readonly doc: Doc }
  /** A space or, broken, a new line; `soft`: nothing or a new line; `hard`: always a new line. */
  /** Written only where the group around it is broken. */
  | { readonly type: "broken"; readonly text: string }
  | { readonly type: "line"; readonly mode: "line" | "soft" | "hard" };

export const whenBroken = (text: string): Doc => ({ type: "broken", text });
export const line: Doc = { type: "line", mode: "line" };
export const softline: Doc = { type: "line", mode: "soft" };
export const hardline: Doc = { type: "line", mode: "hard" };
export const group = (...doc: readonly Doc[]): Doc => ({ type: "group", doc });
export const indent = (...doc: readonly Doc[]): Doc => ({ type: "indent", doc });

export function joinDocs(docs: readonly Doc[], separator: Doc): Doc {
  return docs.flatMap((doc, index) => (index === 0 ? [doc] : [separator, doc]));
}

/** `open`, the items between commas, `close`: on one line, or one item to a line. */
export function bracket(open: string, items: readonly Doc[], close: string, space: Doc): Doc {
  if (items.length === 0) return `${open}${close}`;
  return group(open, indent(space, joinDocs(items, [",", line])), space, close);
}

/** `doc` with every text in it changed: what an attribute's quotes ask to be escaped. */
export function mapText(doc: Doc, change: (text: string) => string): Doc {
  if (typeof doc === "string") return change(doc);
  if (isList(doc)) return doc.map((each) => mapText(each, change));
  if (doc.type === "line") return doc;
  if (doc.type === "broken") return { ...doc, text: change(doc.text) };
  return { ...doc, doc: mapText(doc.doc, change) };
}

type Frame = readonly [indentation: number, broken: boolean, doc: Doc];

const isList = (doc: Doc): doc is readonly Doc[] => Array.isArray(doc);

/** Whether `doc` holds a line that always breaks. */
const forced = new WeakMap<object, boolean>();
function breaks(doc: Doc): boolean {
  if (typeof doc === "string") return false;
  const known = forced.get(doc);
  if (known !== undefined) return known;
  const found = isList(doc)
    ? doc.some(breaks)
    : doc.type === "line"
      ? doc.mode === "hard"
      : doc.type === "broken"
        ? false
        : breaks(doc.doc);
  forced.set(doc, found);
  return found;
}

/** Whether `doc`, on one line, and what follows it up to a new line fit in `room`. */
function fits(room: number, doc: Doc, rest: readonly Frame[]): boolean {
  let left = room;
  const stack: Frame[] = [[0, false, doc]];
  let next = rest.length;
  while (left >= 0) {
    const frame = stack.pop() ?? rest[--next];
    if (frame === undefined) return true;
    const [, broken, item] = frame;
    if (typeof item === "string") left -= item.length;
    else if (isList(item)) {
      for (let index = item.length - 1; index >= 0; index--)
        stack.push([0, broken, item[index] as Doc]);
    } else if (item.type === "line") {
      if (broken || item.mode === "hard") return true;
      if (item.mode === "line") left--;
    } else if (item.type === "broken") left -= broken ? item.text.length : 0;
    else stack.push([0, item.type === "group" ? breaks(item) : broken, item.doc]);
  }
  return false;
}

export function print(doc: Doc, width = 100): string {
  const out: string[] = [];
  let column = 0;
  const stack: Frame[] = [[0, true, doc]];
  for (let frame = stack.pop(); frame !== undefined; frame = stack.pop()) {
    const [indentation, broken, item] = frame;
    if (typeof item === "string") {
      out.push(item);
      column += item.length;
    } else if (isList(item)) {
      for (let index = item.length - 1; index >= 0; index--)
        stack.push([indentation, broken, item[index] as Doc]);
    } else if (item.type === "broken") {
      if (broken) {
        out.push(item.text);
        column += item.text.length;
      }
    } else if (item.type === "indent") stack.push([indentation + 2, broken, item.doc]);
    else if (item.type === "group") {
      stack.push([indentation, breaks(item) || !fits(width - column, item.doc, stack), item.doc]);
    } else if (broken || item.mode === "hard") {
      out.push(`\n${" ".repeat(indentation)}`);
      column = indentation;
    } else if (item.mode === "line") {
      out.push(" ");
      column++;
    }
  }
  return out.join("").replace(/[ \t]+$/gm, "");
}
