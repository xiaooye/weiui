import { h, type VNode } from "vue";

/** The glyphs blueprints name (`IconName` in Core's blueprint format). */
export type GlyphName =
  | "close"
  | "check"
  | "chevron-down"
  | "chevron-left"
  | "chevron-up"
  | "eye"
  | "eye-off"
  | "search"
  | "send"
  | "stop"
  | "attach"
  | "remove"
  | "retry";

/** An outline glyph of 24×24, drawn with the text color. */
const outline = (...paths: string[]) =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: 16,
      height: 16,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    paths.map((d) => h("path", { d })),
  );

/** A 20px line icon of the prompt's icon-only buttons (AI), drawn with the text color. */
const promptIcon = (...children: VNode[]) =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: 20,
      height: 20,
      "aria-hidden": "true",
      focusable: "false",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    children,
  );
const path = (d: string) => h("path", { d });

/**
 * The glyphs blueprints name, as Vue renders them: the characters the components have always
 * shown, and outline icons where a character would not do.
 */
export function glyph(name: GlyphName): string | VNode {
  switch (name) {
    case "close":
      return "×";
    case "check":
      return "✓";
    case "chevron-down":
      return "▾";
    case "chevron-left":
      return promptIcon(path("m15 18-6-6 6-6"));
    case "chevron-up":
      return promptIcon(path("m18 15-6-6-6 6"));
    case "eye":
      return outline(
        "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z",
        "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
      );
    case "search":
      return outline("M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z", "M21 21l-4.35-4.35");
    case "eye-off":
      return outline(
        "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24",
        "M1 1l22 22",
      );
    case "send":
      return promptIcon(path("M12 19V5"), path("m5 12 7-7 7 7"));
    case "stop":
      return promptIcon(
        h("rect", { x: 7, y: 7, width: 10, height: 10, rx: 1.5, fill: "currentColor" }),
      );
    case "attach":
      return promptIcon(
        path(
          "m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8",
        ),
      );
    case "remove":
      return promptIcon(path("M18 6 6 18"), path("m6 6 12 12"));
    case "retry":
      return promptIcon(
        path("M3 12a9 9 0 0 1 15.5-6.2L21 8"),
        path("M21 3v5h-5"),
        path("M21 12a9 9 0 0 1-15.5 6.2L3 16"),
        path("M3 21v-5h5"),
      );
  }
}
