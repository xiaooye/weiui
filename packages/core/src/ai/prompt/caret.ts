/*
 * Where the caret is in a textarea, on the page: the one measurement the trigger listbox needs to
 * sit at the caret. A textarea tells nothing of where its caret is drawn, so a hidden copy of it —
 * same box, same font, same wrapping — holds the text up to the caret and a marker after it; the
 * marker's place is the caret's. The DOM is read only when this is called, never at import.
 */

import type { Rect } from "../../controllers/shared";

/** Measures where the caret of `textarea` is: injectable, so the positioning logic is testable. */
export type CaretMeasure = (textarea: unknown) => Rect | undefined;

/** What the mirror copies: everything that decides where a line wraps and how tall it is. */
const MIRRORED = [
  "direction",
  "boxSizing",
  "width",
  "height",
  "overflowX",
  "overflowY",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderStyle",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontSizeAdjust",
  "lineHeight",
  "fontFamily",
  "fontFeatureSettings",
  "fontKerning",
  "textAlign",
  "textTransform",
  "textIndent",
  "textDecoration",
  "letterSpacing",
  "wordSpacing",
  "tabSize",
  "writingMode",
] as const;

/* What the measurement reads of the page, structurally: Core names no DOM type. */
interface StyleLike {
  [property: string]: unknown;
  lineHeight: string;
  fontSize: string;
  borderLeftWidth: string;
  borderTopWidth: string;
}
interface NodeLike {
  style: Record<string, string>;
  textContent: string | null;
  offsetLeft: number;
  offsetTop: number;
  offsetHeight: number;
  append(child: NodeLike): void;
  remove(): void;
}
interface DocumentLike {
  body: { append(child: NodeLike): void } | null;
  defaultView: { getComputedStyle(element: unknown): StyleLike } | null;
  createElement(tag: string): NodeLike;
}
interface TextareaLike {
  value: string;
  selectionStart: number | null;
  scrollTop: number;
  scrollLeft: number;
  ownerDocument: DocumentLike;
  getBoundingClientRect(): Rect;
}

function isTextareaLike(value: unknown): value is TextareaLike {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as TextareaLike).value === "string" &&
    typeof (value as TextareaLike).getBoundingClientRect === "function" &&
    typeof (value as TextareaLike).ownerDocument === "object"
  );
}

/**
 * The caret of `textarea` (at `position`, its selection's start by default) as a box in client
 * coordinates, one line tall. `undefined` where nothing is laid out (a test DOM, a hidden
 * textarea): the popup then keeps its stylesheet's place.
 */
export function caretRect(textarea: unknown, position?: number): Rect | undefined {
  if (!isTextareaLike(textarea)) return undefined;
  const document = textarea.ownerDocument;
  const view = document?.defaultView;
  if (view == null || document.body == null) return undefined;
  const box = textarea.getBoundingClientRect();
  if (box.width === 0 && box.height === 0) return undefined;
  const styles = view.getComputedStyle(textarea);
  const at = Math.max(0, Math.min(position ?? textarea.selectionStart ?? 0, textarea.value.length));

  const mirror = document.createElement("div");
  const style = mirror.style;
  for (const property of MIRRORED) {
    const value = styles[property];
    style[property] = typeof value === "string" ? value : "";
  }
  style.position = "absolute";
  style.visibility = "hidden";
  style.top = "0";
  style.left = "-9999px";
  style.whiteSpace = "pre-wrap";
  style.overflowWrap = "break-word";
  style.overflow = "hidden";
  mirror.textContent = textarea.value.slice(0, at);
  const marker = document.createElement("span");
  // Something to measure even at the end of the text; a line break would sit on the next line.
  marker.textContent = textarea.value.slice(at) || ".";
  mirror.append(marker);
  document.body.append(mirror);
  try {
    const lineHeight = Number.parseFloat(styles.lineHeight);
    const height = Number.isFinite(lineHeight)
      ? lineHeight
      : Number.parseFloat(styles.fontSize) * 1.2 || marker.offsetHeight;
    return {
      left:
        box.left +
        marker.offsetLeft +
        (Number.parseFloat(styles.borderLeftWidth) || 0) -
        textarea.scrollLeft,
      top:
        box.top +
        marker.offsetTop +
        (Number.parseFloat(styles.borderTopWidth) || 0) -
        textarea.scrollTop,
      width: 1,
      height,
    };
  } finally {
    mirror.remove();
  }
}
