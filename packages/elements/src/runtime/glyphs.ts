/*
 * The glyphs a blueprint names (`icon(...)`), as Elements writes them, one export each so that a
 * family module carries only its own: the characters the components have always shown, and
 * outline icons where a character would not do — the same glyphs as every other runtime's.
 */

const SVG = "http://www.w3.org/2000/svg";

/** An SVG element with its attributes. */
function svgOf(document: Document, tag: string, attributes: Record<string, string>): Element {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

/** A line drawing of 24×24 at a size, drawn with the text color. */
function lines(document: Document, size: string, extra: Record<string, string>): Element {
  return svgOf(document, "svg", {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    ...extra,
  });
}

/** An outline glyph of 24×24, drawn with the text color. */
function outline(document: Document, ...paths: string[]): Element {
  const svg = lines(document, "16", {});
  for (const d of paths) svg.append(svgOf(document, "path", { d }));
  return svg;
}

/** A 20px line icon of the prompt's icon-only buttons (AI), drawn with the text color. */
function promptIcon(document: Document, ...paths: string[]): Element {
  const svg = lines(document, "20", { focusable: "false" });
  for (const d of paths) svg.append(svgOf(document, "path", { d }));
  return svg;
}

/** `icon("close")`. */
export const closeIcon = (document: Document): Node => document.createTextNode("×");
/** `icon("check")`. */
export const checkIcon = (document: Document): Node => document.createTextNode("✓");
/** `icon("chevron-down")`. */
export const chevronDownIcon = (document: Document): Node => document.createTextNode("▾");
/** `icon("chevron-left")`. */
export const chevronLeftIcon = (document: Document): Node => promptIcon(document, "m15 18-6-6 6-6");
/** `icon("chevron-up")`. */
export const chevronUpIcon = (document: Document): Node => promptIcon(document, "m18 15-6-6-6 6");
/** `icon("eye")`. */
export const eyeIcon = (document: Document): Node =>
  outline(
    document,
    "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z",
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  );
/** `icon("search")`. */
export const searchIcon = (document: Document): Node =>
  outline(document, "M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z", "M21 21l-4.35-4.35");
/** `icon("eye-off")`. */
export const eyeOffIcon = (document: Document): Node =>
  outline(
    document,
    "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24",
    "M1 1l22 22",
  );
/** `icon("send")`. */
export const sendIcon = (document: Document): Node =>
  promptIcon(document, "M12 19V5", "m5 12 7-7 7 7");
/** `icon("stop")`. */
export const stopIcon = (document: Document): Node => {
  const svg = promptIcon(document);
  svg.append(
    svgOf(document, "rect", {
      x: "7",
      y: "7",
      width: "10",
      height: "10",
      rx: "1.5",
      fill: "currentColor",
    }),
  );
  return svg;
};
/** `icon("attach")`. */
export const attachIcon = (document: Document): Node =>
  promptIcon(
    document,
    "m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8",
  );
/** `icon("remove")`. */
export const removeIcon = (document: Document): Node =>
  promptIcon(document, "M18 6 6 18", "m6 6 12 12");
/** `icon("retry")`. */
export const retryIcon = (document: Document): Node =>
  promptIcon(
    document,
    "M3 12a9 9 0 0 1 15.5-6.2L21 8",
    "M21 3v5h-5",
    "M21 12a9 9 0 0 1-15.5 6.2L3 16",
    "M3 21v-5h5",
  );
