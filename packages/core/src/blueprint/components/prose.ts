/*
 * An article: plain HTML — paragraphs, headings, lists, quotes, pictures, code — set as one, by the
 * stylesheet. What the page does with its words is Core's: some of them marked, a press on a
 * sentence, and a box of the consumer's beside the ones that are selected.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  eq,
  prop,
  slot,
  slotted,
  when,
} from "../format";
import { settingProps, wrapClasses } from "./shared";

export const prose = blueprint({
  name: "Prose",
  controller: "Prose",
  options: {
    mark: asProp(),
    phrases: asProp(),
    onPhrase: asProp({ event: "phrase-press", offeredIfHeard: true }),
  },
  parts: {
    Prose: {
      childrenDescription:
        "The article, as plain HTML: paragraphs, headings, lists, quotes, links, pictures, tables and code.",
      tag: "div",
      part: "root",
      class: [
        "wui-prose",
        { class: "wui-prose--base", when: eq(prop("size"), "base") },
        { class: "wui-prose--xl", when: eq(prop("size"), "xl") },
        { class: "wui-prose--indent", when: prop("indent") },
        ...wrapClasses,
        { class: "wui-prose--measure", when: defined(prop("measure")) },
        { class: "wui-prose--font-{fontFamily}", when: defined(prop("fontFamily")) },
        { class: "wui-prose--leading-{leading}", when: defined(prop("leading")) },
      ],
      style: {
        "--wui-prose-size": core("proseFontSize", prop("size")),
        "--wui-prose-measure": core("cssLength", prop("measure")),
      },
      props: {
        wrap: settingProps.wrap,
        fontFamily: {
          type: { oneOf: ["sans", "serif", "mono", "display"] },
          description: "Font family for the article. Unset: inherit the surrounding typeface.",
        },
        leading: {
          type: { oneOf: ["tight", "snug", "normal", "relaxed", "loose"] },
          description: "Line height from the type scale. Unset: follow size and indent.",
        },
        size: {
          type: { core: "ProseSize" },
          default: "base",
          description:
            "How big its words are, and what goes with that: `base` for a post, `lg` for an article, `xl` for a book, or a number of pixels its reader picked, which grows with the browser's own text size.",
        },
        measure: {
          type: "string | number",
          description:
            "The widest its lines may be, as a CSS length (`36em` is 36 Chinese characters) or a number of pixels; it then stands in the middle. Unset: as wide as what it is in.",
        },
        indent: {
          type: "boolean",
          description:
            "Set as a book: each paragraph begins two characters in and follows the last with no room between, its lines even at both edges.",
        },
      },
      effects: [
        { follows: call("getMark"), run: call("drawMark", element("self")) },
        { while: slotted("selection"), run: call("watchSelection", element("self")) },
      ],
      dispose: "clearMark",
      children: [
        slot(),
        when(and(slotted("selection"), call("isSelectionShown")), [
          el("div", {
            part: "selection",
            class: ["wui-prose__selection"],
            children: [slot({ name: "selection", scope: { text: call("getSelectedText") } })],
          }),
        ]),
      ],
    },
  },
});
