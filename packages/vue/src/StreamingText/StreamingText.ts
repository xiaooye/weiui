// Generated from packages/core/src/blueprint/components/ai/streaming-text.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 29ef44d8e7c58e40
import {
  type Block,
  type CitationRef,
  createStreamingTextController,
  fenceCode,
  type StreamingTextController,
  tableCellAlign,
  tightItemInlines,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { useSync } from "../binding/page";
import { addStyle, partProps } from "../binding/part-props";
import { eachTree } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { CodeBlock } from "../CodeBlock/CodeBlock";
import { MessageContext } from "../Message/Message";

export const StreamingTextContext =
  /* @__PURE__ */ createContext<BindingOf<StreamingTextController>>("StreamingText");

/**
 * Give it the text so far and whether more is coming. The `code` slot replaces how a fence
 * renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).
 */
export const StreamingText = /* @__PURE__ */ defineComponent({
  name: "WuiStreamingText",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** Whether more text is coming. */
    streaming: { type: Boolean, default: false },
    /** `false` renders literal text in paragraphs (a user's message). */
    markdown: { type: Boolean, default: true },
    /** Where the text cites its sources (`TextPart.citations`). */
    citations: { type: Array as PropType<readonly CitationRef[]> },
    /**
     * The number of each source (`numberSources(message)`). Without it, sources are numbered in
     * the order this text first cites them.
     */
    sourceNumbers: { type: Object as PropType<ReadonlyMap<string, number>> },
    /** Added to a Markdown heading's level: `#` renders `h3`, capped at `h6`. */
    headingOffset: { type: Number, default: 2 },
    linkTarget: { type: String as PropType<"_blank" | "_self">, default: "_blank" },
    /** Protocols a link may use. */
    allowedProtocols: { type: Array as PropType<readonly string[]> },
    /** When a link's host is shown after it. */
    linkHost: { type: String as PropType<"mismatch" | "always" | "never">, default: "mismatch" },
    /** Which image URLs render as images; every other image is text. */
    allowImage: { type: Function as PropType<(url: URL) => boolean> },
    /** The least time between two batches of sentences, in milliseconds. */
    announceInterval: { type: Number, default: 1500 },
    /** A pause in the stream this long flushes the complete sentences, in milliseconds. */
    announcePause: { type: Number, default: 1000 },
    /**
     * The text so far: a text that extends the last one is appended (only the open end is parsed
     * again); any other starts over.
     */
    text: String,
    /** How the text is spoken; the provider's when absent. `"off"`: never. */
    announce: { type: String as PropType<"status" | "sentences" | "complete" | "off"> },
  },
  slots: Object as SlotsType<{
    citation?: (scope: {
      citation: NonNullable<
        NonNullable<
          NonNullable<readonly Block[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "inlines" extends keyof Each
              ? Each["inlines"]
              : undefined
            : never
          : never
      > extends readonly (infer Each)[]
        ? Each
        : unknown;
    }) => VNode[];
    code?: (scope: {
      code: ReturnType<typeof fenceCode>;
      language: NonNullable<
        NonNullable<readonly Block[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "language" extends keyof Each
            ? Each["language"]
            : undefined
          : never
        : never;
      streaming: boolean;
    }) => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const message = MessageContext.optional();
    const binding = bindController(
      () =>
        createStreamingTextController({
          id: props.id ?? generatedId,
          initialText: props.text ?? "",
          streaming: () => props.streaming,
          markdown: () => props.markdown,
          citations: () => props.citations,
          sourceNumbers: () => props.sourceNumbers,
          headingOffset: props.headingOffset,
          linkTarget: props.linkTarget,
          allowedProtocols: props.allowedProtocols,
          linkHost: props.linkHost,
          get allowImage() {
            return props.allowImage;
          },
          announce: () => props.announce ?? env().announce,
          announceInterval: props.announceInterval,
          announcePause: props.announcePause,
          strings: () => env().strings?.ai,
          locale: () => env().locale,
          announcer: env().announcer,
          reducedMotion: () => readReducedMotion(),
        }),
      (controller) => controller.dispose(),
    );
    StreamingTextContext.provide(binding);
    useSync(
      () => props.text ?? "",
      (value) => binding.controller.setText(value),
    );
    useSync(
      () => props.streaming ?? false,
      (value) => binding.controller.syncStreaming(value),
    );
    whileOn(
      () => message?.read() !== undefined,
      () => message?.read()?.whenArrived(binding.read().arrived),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ...diagnosed({ image: "StreamingText" }),
          class: [attrs.class],
        },
        [
          eachTree(controller.getBlocks(), (block, blocks) =>
            h(Fragment, { key: block?.key }, [
              block?.kind === "paragraph"
                ? h("p", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 1
                ? h("h1", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 2
                ? h("h2", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 3
                ? h("h3", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 4
                ? h("h4", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 5
                ? h("h5", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "heading" && block?.level === 6
                ? h("h6", { ...partProps(controller.getBlockProps(block)) }, [
                    eachTree(block?.inlines, (node, inlines) =>
                      h(Fragment, { key: node?.key }, [
                        node?.type === "text" ? node?.text : null,
                        node?.type === "strong" ? h("strong", null, inlines(node?.children)) : null,
                        node?.type === "emphasis" ? h("em", null, inlines(node?.children)) : null,
                        node?.type === "strike" ? h("s", null, inlines(node?.children)) : null,
                        node?.type === "code" ? h("code", null, node?.text) : null,
                        node?.type === "break" ? h("br", null) : null,
                        node?.type === "imageText" ? controller.getImageText(node?.alt) : null,
                        node?.type === "image"
                          ? h("img", {
                              ...partProps(controller.getImageProps(node), { alt: node?.alt }),
                            })
                          : null,
                        node?.type === "citation"
                          ? (slots.citation?.({ citation: node }) ??
                            controller.getCitationText(node))
                          : null,
                        node?.type === "link"
                          ? [
                              h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                inlines(node?.children),
                                node?.newTab
                                  ? h(
                                      "span",
                                      { ...partProps(controller.getNewTabProps()) },
                                      controller.getNewTabText() === undefined
                                        ? undefined
                                        : ` ${controller.getNewTabText()}`,
                                    )
                                  : null,
                              ]),
                              !(node?.host === null)
                                ? [
                                    " ",
                                    h(
                                      "span",
                                      { ...partProps(controller.getHostProps()) },
                                      node?.host === undefined ? undefined : `(${node?.host})`,
                                    ),
                                  ]
                                : null,
                            ]
                          : null,
                      ]),
                    ),
                    block === controller.getCaretBlock()
                      ? h("span", { ...partProps(controller.getCaretProps()) })
                      : null,
                  ])
                : null,
              block?.kind === "code"
                ? (slots.code?.({
                    code: fenceCode(block),
                    language: block?.language,
                    streaming: !block?.closed,
                  }) ??
                  h(CodeBlock, {
                    code: fenceCode(block),
                    language: block?.language,
                    streaming: !block?.closed,
                  }))
                : null,
              block?.kind === "blockquote"
                ? h(
                    "blockquote",
                    { ...partProps(controller.getBlockProps(block)) },
                    blocks(block?.blocks),
                  )
                : null,
              block?.kind === "list"
                ? [
                    block?.ordered
                      ? h(
                          "ol",
                          { ...partProps(controller.getBlockProps(block)) },
                          (block?.items ?? []).map((entry) =>
                            h(Fragment, { key: entry?.key }, [
                              h("li", null, [
                                tightItemInlines(block, entry) !== undefined
                                  ? eachTree(
                                      tightItemInlines(block, entry) ?? [],
                                      (node, inlines) =>
                                        h(Fragment, { key: node?.key }, [
                                          node?.type === "text" ? node?.text : null,
                                          node?.type === "strong"
                                            ? h("strong", null, inlines(node?.children))
                                            : null,
                                          node?.type === "emphasis"
                                            ? h("em", null, inlines(node?.children))
                                            : null,
                                          node?.type === "strike"
                                            ? h("s", null, inlines(node?.children))
                                            : null,
                                          node?.type === "code"
                                            ? h("code", null, node?.text)
                                            : null,
                                          node?.type === "break" ? h("br", null) : null,
                                          node?.type === "imageText"
                                            ? controller.getImageText(node?.alt)
                                            : null,
                                          node?.type === "image"
                                            ? h("img", {
                                                ...partProps(controller.getImageProps(node), {
                                                  alt: node?.alt,
                                                }),
                                              })
                                            : null,
                                          node?.type === "citation"
                                            ? (slots.citation?.({ citation: node }) ??
                                              controller.getCitationText(node))
                                            : null,
                                          node?.type === "link"
                                            ? [
                                                h(
                                                  "a",
                                                  { ...partProps(controller.getLinkProps(node)) },
                                                  [
                                                    inlines(node?.children),
                                                    node?.newTab
                                                      ? h(
                                                          "span",
                                                          {
                                                            ...partProps(
                                                              controller.getNewTabProps(),
                                                            ),
                                                          },
                                                          controller.getNewTabText() === undefined
                                                            ? undefined
                                                            : ` ${controller.getNewTabText()}`,
                                                        )
                                                      : null,
                                                  ],
                                                ),
                                                !(node?.host === null)
                                                  ? [
                                                      " ",
                                                      h(
                                                        "span",
                                                        { ...partProps(controller.getHostProps()) },
                                                        node?.host === undefined
                                                          ? undefined
                                                          : `(${node?.host})`,
                                                      ),
                                                    ]
                                                  : null,
                                              ]
                                            : null,
                                        ]),
                                    )
                                  : blocks(entry?.blocks),
                              ]),
                            ]),
                          ),
                        )
                      : h(
                          "ul",
                          { ...partProps(controller.getBlockProps(block)) },
                          (block?.items ?? []).map((entry) =>
                            h(Fragment, { key: entry?.key }, [
                              h("li", null, [
                                tightItemInlines(block, entry) !== undefined
                                  ? eachTree(
                                      tightItemInlines(block, entry) ?? [],
                                      (node, inlines) =>
                                        h(Fragment, { key: node?.key }, [
                                          node?.type === "text" ? node?.text : null,
                                          node?.type === "strong"
                                            ? h("strong", null, inlines(node?.children))
                                            : null,
                                          node?.type === "emphasis"
                                            ? h("em", null, inlines(node?.children))
                                            : null,
                                          node?.type === "strike"
                                            ? h("s", null, inlines(node?.children))
                                            : null,
                                          node?.type === "code"
                                            ? h("code", null, node?.text)
                                            : null,
                                          node?.type === "break" ? h("br", null) : null,
                                          node?.type === "imageText"
                                            ? controller.getImageText(node?.alt)
                                            : null,
                                          node?.type === "image"
                                            ? h("img", {
                                                ...partProps(controller.getImageProps(node), {
                                                  alt: node?.alt,
                                                }),
                                              })
                                            : null,
                                          node?.type === "citation"
                                            ? (slots.citation?.({ citation: node }) ??
                                              controller.getCitationText(node))
                                            : null,
                                          node?.type === "link"
                                            ? [
                                                h(
                                                  "a",
                                                  { ...partProps(controller.getLinkProps(node)) },
                                                  [
                                                    inlines(node?.children),
                                                    node?.newTab
                                                      ? h(
                                                          "span",
                                                          {
                                                            ...partProps(
                                                              controller.getNewTabProps(),
                                                            ),
                                                          },
                                                          controller.getNewTabText() === undefined
                                                            ? undefined
                                                            : ` ${controller.getNewTabText()}`,
                                                        )
                                                      : null,
                                                  ],
                                                ),
                                                !(node?.host === null)
                                                  ? [
                                                      " ",
                                                      h(
                                                        "span",
                                                        { ...partProps(controller.getHostProps()) },
                                                        node?.host === undefined
                                                          ? undefined
                                                          : `(${node?.host})`,
                                                      ),
                                                    ]
                                                  : null,
                                              ]
                                            : null,
                                        ]),
                                    )
                                  : blocks(entry?.blocks),
                              ]),
                            ]),
                          ),
                        ),
                  ]
                : null,
              block?.kind === "table"
                ? h("table", { ...partProps(controller.getBlockProps(block)) }, [
                    h(
                      "thead",
                      null,
                      h(
                        "tr",
                        null,
                        (block?.head ?? []).map((cell, column) =>
                          h(Fragment, { key: cell?.key }, [
                            h(
                              "th",
                              addStyle(
                                { scope: "col" },
                                { "text-align": tableCellAlign(block, column) },
                              ),
                              eachTree(cell?.inlines, (node, inlines) =>
                                h(Fragment, { key: node?.key }, [
                                  node?.type === "text" ? node?.text : null,
                                  node?.type === "strong"
                                    ? h("strong", null, inlines(node?.children))
                                    : null,
                                  node?.type === "emphasis"
                                    ? h("em", null, inlines(node?.children))
                                    : null,
                                  node?.type === "strike"
                                    ? h("s", null, inlines(node?.children))
                                    : null,
                                  node?.type === "code" ? h("code", null, node?.text) : null,
                                  node?.type === "break" ? h("br", null) : null,
                                  node?.type === "imageText"
                                    ? controller.getImageText(node?.alt)
                                    : null,
                                  node?.type === "image"
                                    ? h("img", {
                                        ...partProps(controller.getImageProps(node), {
                                          alt: node?.alt,
                                        }),
                                      })
                                    : null,
                                  node?.type === "citation"
                                    ? (slots.citation?.({ citation: node }) ??
                                      controller.getCitationText(node))
                                    : null,
                                  node?.type === "link"
                                    ? [
                                        h("a", { ...partProps(controller.getLinkProps(node)) }, [
                                          inlines(node?.children),
                                          node?.newTab
                                            ? h(
                                                "span",
                                                { ...partProps(controller.getNewTabProps()) },
                                                controller.getNewTabText() === undefined
                                                  ? undefined
                                                  : ` ${controller.getNewTabText()}`,
                                              )
                                            : null,
                                        ]),
                                        !(node?.host === null)
                                          ? [
                                              " ",
                                              h(
                                                "span",
                                                { ...partProps(controller.getHostProps()) },
                                                node?.host === undefined
                                                  ? undefined
                                                  : `(${node?.host})`,
                                              ),
                                            ]
                                          : null,
                                      ]
                                    : null,
                                ]),
                              ),
                            ),
                          ]),
                        ),
                      ),
                    ),
                    h(
                      "tbody",
                      null,
                      (block?.rows ?? []).map((row) =>
                        h(Fragment, { key: row?.key }, [
                          h(
                            "tr",
                            null,
                            (row?.cells ?? []).map((cell, column) =>
                              h(Fragment, { key: cell?.key }, [
                                h(
                                  "td",
                                  addStyle({}, { "text-align": tableCellAlign(block, column) }),
                                  eachTree(cell?.inlines, (node, inlines) =>
                                    h(Fragment, { key: node?.key }, [
                                      node?.type === "text" ? node?.text : null,
                                      node?.type === "strong"
                                        ? h("strong", null, inlines(node?.children))
                                        : null,
                                      node?.type === "emphasis"
                                        ? h("em", null, inlines(node?.children))
                                        : null,
                                      node?.type === "strike"
                                        ? h("s", null, inlines(node?.children))
                                        : null,
                                      node?.type === "code" ? h("code", null, node?.text) : null,
                                      node?.type === "break" ? h("br", null) : null,
                                      node?.type === "imageText"
                                        ? controller.getImageText(node?.alt)
                                        : null,
                                      node?.type === "image"
                                        ? h("img", {
                                            ...partProps(controller.getImageProps(node), {
                                              alt: node?.alt,
                                            }),
                                          })
                                        : null,
                                      node?.type === "citation"
                                        ? (slots.citation?.({ citation: node }) ??
                                          controller.getCitationText(node))
                                        : null,
                                      node?.type === "link"
                                        ? [
                                            h(
                                              "a",
                                              { ...partProps(controller.getLinkProps(node)) },
                                              [
                                                inlines(node?.children),
                                                node?.newTab
                                                  ? h(
                                                      "span",
                                                      { ...partProps(controller.getNewTabProps()) },
                                                      controller.getNewTabText() === undefined
                                                        ? undefined
                                                        : ` ${controller.getNewTabText()}`,
                                                    )
                                                  : null,
                                              ],
                                            ),
                                            !(node?.host === null)
                                              ? [
                                                  " ",
                                                  h(
                                                    "span",
                                                    { ...partProps(controller.getHostProps()) },
                                                    node?.host === undefined
                                                      ? undefined
                                                      : `(${node?.host})`,
                                                  ),
                                                ]
                                              : null,
                                          ]
                                        : null,
                                    ]),
                                  ),
                                ),
                              ]),
                            ),
                          ),
                        ]),
                      ),
                    ),
                  ])
                : null,
              block?.kind === "thematicBreak"
                ? h("hr", { ...partProps(controller.getBlockProps(block)) })
                : null,
            ]),
          ),
          binding.state.value.streaming && !(controller.getCaretBlock() !== undefined)
            ? h("span", { ...partProps(controller.getCaretProps()) })
            : null,
        ],
      );
    };
  },
});
