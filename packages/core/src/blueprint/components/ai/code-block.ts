/*
 * A block of code with its language, Copy and a wrap toggle; lines from an outside highlighter as
 * tokens, never HTML. Code wider than its box, not wrapped, is a focusable region named by its
 * language: the page measures it, after each render and as its box changes.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  defined,
  each,
  eachAt,
  el,
  emit,
  from,
  get,
  ifElse,
  item,
  listens,
  math,
  none,
  omit,
  or,
  provided,
  slot,
  slotted,
  text,
  use,
  when,
} from "../../format";
import { partNaming } from "../shared";

const lines = call("getLines");

export const codeBlock = blueprint({
  name: "CodeBlock",
  controller: "CodeBlock",
  entry: "ai",
  options: {
    code: asProp({ required: true }),
    language: asProp(),
    streaming: asProp(),
    wrap: asModel(),
    highlight: asProp(),
    copyText: asProp(),
    copiedDuration: asProp(),
    onCopy: from(ifElse(listens("copy"), emit("copy"), none)),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    CodeBlock: {
      childrenDescription:
        "Custom code block composition replacing the default header and code display.",
      description:
        "Without content it renders the whole block: a header with the language, Copy and Wrap, then the code.",
      tag: "div",
      part: "root",
      events: ["copy"],
      dispose: "dispose",
      children: [
        slot({
          fallback: [
            use("CodeBlockHeader", {
              children: [use("CodeBlockLanguage"), use("CodeBlockCopy"), use("CodeBlockWrap")],
            }),
            use("CodeBlockCode"),
          ],
        }),
      ],
    },
    CodeBlockHeader: {
      childrenDescription: "Code block controls and language label.",
      tag: "div",
      part: "header",
    },
    CodeBlockLanguage: {
      childrenDescription: "Custom language label; defaults to the detected or supplied language.",
      description: "The language's name; nothing when the block has none.",
      tag: "span",
      part: "language",
      when: or(slotted(), defined(call("getLanguage"))),
      children: [slot({ fallback: [text(call("getLanguage"))] })],
    },
    CodeBlockCopy: {
      childrenDescription:
        "Custom copy-button label; defaults to the controller's localized copy label.",
      description: 'Named by what it shows: "Copy code", and "Copied" for a moment after copying.',
      tag: "button",
      part: "copy",
      children: [slot({ fallback: [text(call("getCopyLabel"))] })],
    },
    CodeBlockWrap: {
      childrenDescription:
        "Custom line-wrapping control label; defaults to the localized wrap label.",
      description: "A toggle button: wrap long lines, or scroll them.",
      tag: "button",
      part: "wrap",
      children: [slot({ fallback: [text(get(provided("strings", "ai"), "codeBlock.wrap"))] })],
    },
    CodeBlockCode: {
      description:
        "The code, one line per `span`; a focusable, named region while it overflows without wrapping.",
      tag: "pre",
      part: "code",
      ref: "code",
      // A name written on the block is the code's: a region then (`getCodeProps(named)`).
      args: [or(defined(partNaming["aria-label"]), defined(partNaming["aria-labelledby"]))],
      defaults: partNaming,
      measure: { read: "overflow", into: "measured", resize: true },
      children: [
        el("code", {
          children: [
            eachAt(
              lines,
              "line",
              "at",
              [
                el("span", {
                  part: "line",
                  args: [item("at")],
                  children: [
                    when(
                      defined(get(item("line"), "tokens")),
                      [
                        each(
                          get(item("line"), "tokens"),
                          "token",
                          [
                            el("span", {
                              part: "token",
                              args: [item("token")],
                              children: [text(get(item("token"), "text"))],
                            }),
                          ],
                          get(item("token"), "key"),
                        ),
                      ],
                      [text(get(item("line"), "text"))],
                    ),
                  ],
                }),
                when(math("<", item("at"), math("-", get(lines, "length"), 1)), ["\n"]),
              ],
              get(item("line"), "key"),
            ),
          ],
        }),
      ],
    },
  },
});
