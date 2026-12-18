/*
 * Markdown that grows while a response streams: Core parses it into blocks and inline nodes, each
 * kept the same object while it does not change, and the runtime renders the tree as deep as it
 * goes. Code renders through CodeBlock, a citation as `[1]`; slots replace either. Raw HTML is
 * text, unsafe links are text, images are their description unless allowed.
 */

import type { Expr } from "../../format";
import {
  and,
  asProp,
  blueprint,
  call,
  concat,
  context,
  core,
  defined,
  each,
  eachAt,
  el,
  eq,
  fallback,
  from,
  get,
  invoke,
  item,
  list,
  method,
  type Node,
  not,
  omit,
  prop,
  provided,
  recurse,
  slot,
  state,
  text,
  use,
  when,
} from "../../format";

const kindIs = (of: Expr, kind: string) => eq(get(of, "kind"), kind);
const typeIs = (of: Expr, type: string) => eq(get(of, "type"), type);

/** The inline nodes `of`, as deep as they go. */
const inlines = (of: Expr): Node => {
  const node = item("node");
  const children = recurse("inlines", get(node, "children"));
  const wrapped = (type: string, tag: string) =>
    when(typeIs(node, type), [el(tag, { children: [children] })]);
  return each(
    of,
    "node",
    [
      when(typeIs(node, "text"), [text(get(node, "text"))]),
      wrapped("strong", "strong"),
      wrapped("emphasis", "em"),
      wrapped("strike", "s"),
      when(typeIs(node, "code"), [el("code", { children: [text(get(node, "text"))] })]),
      when(typeIs(node, "break"), [el("br", {})]),
      when(typeIs(node, "imageText"), [text(call("getImageText", get(node, "alt")))]),
      when(typeIs(node, "image"), [
        el("img", { part: "image", args: [node], attrs: { alt: get(node, "alt") } }),
      ]),
      when(typeIs(node, "citation"), [
        slot({
          name: "citation",
          scope: { citation: node },
          fallback: [text(call("getCitationText", node))],
        }),
      ]),
      when(typeIs(node, "link"), [
        el("a", {
          part: "link",
          args: [node],
          children: [
            children,
            when(get(node, "newTab"), [
              el("span", {
                part: "newTab",
                children: [text(concat(" ", call("getNewTabText")))],
              }),
            ]),
          ],
        }),
        when(not(eq(get(node, "host"), null)), [
          " ",
          el("span", { part: "host", children: [text(concat("(", get(node, "host"), ")"))] }),
        ]),
      ]),
    ],
    get(node, "key"),
    "inlines",
  );
};

const block = item("block");
/** The caret at the end of this block, while it is the one the caret is drawn in. */
const caret = when(eq(block, call("getCaretBlock")), [el("span", { part: "caret" })]);

/** A table's row of cells, aligned as their columns are. */
const cells = (of: Expr, tag: "th" | "td") =>
  eachAt(
    of,
    "cell",
    "column",
    [
      el(tag, {
        ...(tag === "th" ? { attrs: { scope: "col" } } : {}),
        style: { "text-align": core("tableCellAlign", block, item("column")) },
        children: [inlines(get(item("cell"), "inlines"))],
      }),
    ],
    get(item("cell"), "key"),
  );

const listItems = each(
  get(block, "items"),
  "entry",
  [
    el("li", {
      children: [
        when(
          defined(core("tightItemInlines", block, item("entry"))),
          [inlines(fallback(core("tightItemInlines", block, item("entry")), list()))],
          [recurse("blocks", get(item("entry"), "blocks"))],
        ),
      ],
    }),
  ],
  get(item("entry"), "key"),
);

/** The blocks of the text, and of the quotes and lists in it, as deep as they go. */
const blocks = each(
  call("getBlocks"),
  "block",
  [
    when(kindIs(block, "paragraph"), [
      el("p", {
        part: "block",
        args: [block],
        children: [inlines(get(block, "inlines")), caret],
      }),
    ]),
    ...[1, 2, 3, 4, 5, 6].map((level) =>
      when(and(kindIs(block, "heading"), eq(get(block, "level"), level)), [
        el(`h${level}`, {
          part: "block",
          args: [block],
          children: [inlines(get(block, "inlines")), caret],
        }),
      ]),
    ),
    when(kindIs(block, "code"), [
      slot({
        name: "code",
        scope: {
          code: core("fenceCode", block),
          language: get(block, "language"),
          streaming: not(get(block, "closed")),
        },
        fallback: [
          use("CodeBlock", {
            props: {
              code: core("fenceCode", block),
              language: get(block, "language"),
              streaming: not(get(block, "closed")),
            },
          }),
        ],
      }),
    ]),
    when(kindIs(block, "blockquote"), [
      el("blockquote", {
        part: "block",
        args: [block],
        children: [recurse("blocks", get(block, "blocks"))],
      }),
    ]),
    when(kindIs(block, "list"), [
      when(
        get(block, "ordered"),
        [el("ol", { part: "block", args: [block], children: [listItems] })],
        [el("ul", { part: "block", args: [block], children: [listItems] })],
      ),
    ]),
    when(kindIs(block, "table"), [
      el("table", {
        part: "block",
        args: [block],
        children: [
          el("thead", { children: [el("tr", { children: [cells(get(block, "head"), "th")] })] }),
          el("tbody", {
            children: [
              each(
                get(block, "rows"),
                "row",
                [el("tr", { children: [cells(get(item("row"), "cells"), "td")] })],
                get(item("row"), "key"),
              ),
            ],
          }),
        ],
      }),
    ]),
    when(kindIs(block, "thematicBreak"), [el("hr", { part: "block", args: [block] })]),
  ],
  get(block, "key"),
  "blocks",
);

export const streamingText = blueprint({
  name: "StreamingText",
  controller: "StreamingText",
  entry: "ai",
  options: {
    initialText: from(fallback(prop("text"), "")),
    streaming: asProp(),
    markdown: asProp(),
    citations: asProp(),
    sourceNumbers: asProp(),
    headingOffset: asProp(),
    linkTarget: asProp(),
    allowedProtocols: asProp(),
    linkHost: asProp(),
    allowImage: asProp(),
    announce: from(fallback(prop("announce"), provided("announce"))),
    announceInterval: asProp(),
    announcePause: asProp(),
    frame: omit("The page's animation frames, the default."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    StreamingText: {
      description:
        "Give it the text so far and whether more is coming. The `code` slot replaces how a fence renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).",
      tag: "div",
      part: "root",
      props: {
        text: {
          type: "string",
          optional: true,
          description:
            "The text so far: a text that extends the last one is appended (only the open end is parsed again); any other starts over.",
        },
        announce: {
          type: { oneOf: ["status", "sentences", "complete", "off"] },
          optional: true,
          description: 'How the text is spoken; the provider\'s when absent. `"off"`: never.',
        },
      },
      syncs: {
        setText: fallback(prop("text"), ""),
        syncStreaming: fallback(prop("streaming"), false),
      },
      // A text in a message that arrived live is spoken whole in the "sentences" and "complete"
      // modes, once the message knows it arrived.
      effects: [
        {
          while: defined(context("Message")),
          run: invoke(get(context("Message"), "whenArrived"), method("arrived")),
        },
      ],
      dispose: "dispose",
      children: [
        blocks,
        // While streaming with no paragraph or heading last, the caret follows the blocks.
        when(and(state("streaming"), not(defined(call("getCaretBlock")))), [
          el("span", { part: "caret" }),
        ]),
      ],
    },
  },
});
