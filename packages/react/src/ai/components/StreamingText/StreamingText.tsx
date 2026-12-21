// Generated from packages/core/src/blueprint/components/ai/streaming-text.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b22fae00af39e70a
"use client";
import {
  type CitationRef,
  fenceCode,
  type StreamingTextController,
  tableCellAlign,
  tightItemInlines,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
} from "react";
import { useStreamingText } from "../../../ai/headless/conversation/StreamingText/use-streaming-text";
import { usePartChecksRef } from "../../../headless/hooks/use-diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { useProvided } from "../../../provider/config";
import { CodeBlock } from "../CodeBlock/CodeBlock";
import { MessageContext } from "../Message/Message";

/** What StreamingText gives its parts: a new object each render, so that each reads the controller afresh. */
const StreamingTextContext = /* @__PURE__ */ createContext<{
  readonly controller: StreamingTextController;
} | null>(null);

/**
 * Give it the text so far and whether more is coming. The `code` slot replaces how a fence
 * renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).
 */
export interface StreamingTextProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "allowImage"
    | "allowedProtocols"
    | "announce"
    | "announceInterval"
    | "announcePause"
    | "children"
    | "citation"
    | "citations"
    | "code"
    | "headingOffset"
    | "linkHost"
    | "linkTarget"
    | "markdown"
    | "sourceNumbers"
    | "streaming"
    | "text"
  > {
  /** Whether more text is coming. */
  streaming?: boolean;
  /** `false` renders literal text in paragraphs (a user's message). */
  markdown?: boolean;
  /** Where the text cites its sources (`TextPart.citations`). */
  citations?: readonly CitationRef[];
  /**
   * The number of each source (`numberSources(message)`). Without it, sources are numbered in the
   * order this text first cites them.
   */
  sourceNumbers?: ReadonlyMap<string, number>;
  /** Added to a Markdown heading's level: `#` renders `h3`, capped at `h6`. */
  headingOffset?: number;
  linkTarget?: "_blank" | "_self";
  /** Protocols a link may use. */
  allowedProtocols?: readonly string[];
  /** When a link's host is shown after it. */
  linkHost?: "mismatch" | "always" | "never";
  /** Which image URLs render as images; every other image is text. */
  allowImage?: (url: URL) => boolean;
  /** The least time between two batches of sentences, in milliseconds. */
  announceInterval?: number;
  /** A pause in the stream this long flushes the complete sentences, in milliseconds. */
  announcePause?: number;
  /**
   * The text so far: a text that extends the last one is appended (only the open end is parsed
   * again); any other starts over.
   */
  text?: string;
  /** How the text is spoken; the provider's when absent. `"off"`: never. */
  announce?: "status" | "sentences" | "complete" | "off";
  /** The content of its `citation` slot, or a function of what it gives that content. */
  citation?:
    | ReactNode
    | ((scope: {
        citation: NonNullable<
          NonNullable<
            NonNullable<
              ReturnType<StreamingTextController["getBlocks"]>
            > extends readonly (infer Each)[]
              ? Each
              : unknown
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
      }) => ReactNode);
  /** The content of its `code` slot, or a function of what it gives that content. */
  code?:
    | ReactNode
    | ((scope: {
        code: ReturnType<typeof fenceCode>;
        language: NonNullable<
          NonNullable<
            ReturnType<StreamingTextController["getBlocks"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "language" extends keyof Each
              ? Each["language"]
              : undefined
            : never
          : never;
        streaming: boolean;
      }) => ReactNode);
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * Give it the text so far and whether more is coming. The `code` slot replaces how a fence
 * renders (`{ code, language, streaming }`), the `citation` slot a citation (`{ citation }`).
 */
export const StreamingText = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StreamingTextProps>(function StreamingText(
    {
      streaming = false,
      markdown = true,
      citations,
      sourceNumbers,
      headingOffset = 2,
      linkTarget = "_blank",
      allowedProtocols,
      linkHost = "mismatch",
      allowImage,
      announceInterval = 1500,
      announcePause = 1000,
      text,
      announce,
      citation,
      code,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const message = useContext(MessageContext);
    const controller = useStreamingText({
      id: rest.id,
      streaming,
      markdown,
      citations,
      sourceNumbers,
      headingOffset,
      linkTarget,
      allowedProtocols,
      linkHost,
      allowImage,
      announce: announce ?? weiui.announce,
      announceInterval,
      announcePause,
      text,
    });
    const effect0 = message?.controller != null;
    const effect0Arg0 = message?.controller?.whenArrived;
    const effect0Arg1 = controller.arrived;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = effect0Arg0?.(effect0Arg1);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0, effect0Arg0, effect0Arg1]);
    const partRef = usePartChecksRef<HTMLDivElement>({ image: "StreamingText" }, ref);
    return (
      <StreamingTextContext.Provider value={{ controller }}>
        <div
          ref={partRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          {(function renderBlocks(list: ReturnType<typeof controller.getBlocks>): ReactNode {
            return list.map((block) => (
              <Fragment key={block.key}>
                {block.kind === "paragraph" ? (
                  <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getBlockProps(block))}>
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </p>
                ) : null}
                {block.kind === "heading" && block.level === 1 ? (
                  <h1
                    {...domProps<ComponentPropsWithoutRef<"h1">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h1>
                ) : null}
                {block.kind === "heading" && block.level === 2 ? (
                  <h2
                    {...domProps<ComponentPropsWithoutRef<"h2">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h2>
                ) : null}
                {block.kind === "heading" && block.level === 3 ? (
                  <h3
                    {...domProps<ComponentPropsWithoutRef<"h3">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h3>
                ) : null}
                {block.kind === "heading" && block.level === 4 ? (
                  <h4
                    {...domProps<ComponentPropsWithoutRef<"h4">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h4>
                ) : null}
                {block.kind === "heading" && block.level === 5 ? (
                  <h5
                    {...domProps<ComponentPropsWithoutRef<"h5">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h5>
                ) : null}
                {block.kind === "heading" && block.level === 6 ? (
                  <h6
                    {...domProps<ComponentPropsWithoutRef<"h6">>(controller.getBlockProps(block))}
                  >
                    {(function renderInlines(
                      list: NonNullable<
                        NonNullable<
                          ReturnType<StreamingTextController["getBlocks"]>
                        > extends readonly (infer Each)[]
                          ? Each
                          : unknown
                      > extends infer Each
                        ? Each extends unknown
                          ? "inlines" extends keyof Each
                            ? Each["inlines"]
                            : undefined
                          : never
                        : never,
                    ): ReactNode {
                      return (list ?? []).map((node) => (
                        <Fragment key={node.key}>
                          {node.type === "text" ? node.text : null}
                          {node.type === "strong" ? (
                            <strong>{renderInlines(node.children)}</strong>
                          ) : null}
                          {node.type === "emphasis" ? (
                            <em>{renderInlines(node.children)}</em>
                          ) : null}
                          {node.type === "strike" ? <s>{renderInlines(node.children)}</s> : null}
                          {node.type === "code" ? <code>{node.text}</code> : null}
                          {node.type === "break" ? <br /> : null}
                          {node.type === "imageText" ? controller.getImageText(node.alt) : null}
                          {node.type === "image" ? (
                            <img
                              alt=""
                              {...domProps<ComponentPropsWithoutRef<"img">>(
                                controller.getImageProps(node),
                                { alt: node.alt },
                              )}
                            />
                          ) : null}
                          {node.type === "citation"
                            ? ((typeof citation === "function"
                                ? citation({ citation: node })
                                : citation) ?? controller.getCitationText(node))
                            : null}
                          {node.type === "link" ? (
                            <>
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getLinkProps(node),
                                )}
                              >
                                {renderInlines(node.children)}
                                {node.newTab ? (
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getNewTabProps(),
                                    )}
                                  >
                                    {controller.getNewTabText() === undefined
                                      ? undefined
                                      : ` ${controller.getNewTabText()}`}
                                  </span>
                                ) : null}
                              </a>
                              {!(node.host === null) ? (
                                <>
                                  {" "}
                                  <span
                                    {...domProps<ComponentPropsWithoutRef<"span">>(
                                      controller.getHostProps(),
                                    )}
                                  >
                                    {node.host === undefined ? undefined : `(${node.host})`}
                                  </span>
                                </>
                              ) : null}
                            </>
                          ) : null}
                        </Fragment>
                      ));
                    })(block.inlines)}
                    {block === controller.getCaretBlock() ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())}
                      />
                    ) : null}
                  </h6>
                ) : null}
                {block.kind === "code"
                  ? ((typeof code === "function"
                      ? code({
                          code: fenceCode(block),
                          language: block.language,
                          streaming: !block.closed,
                        })
                      : code) ?? (
                      <CodeBlock
                        code={fenceCode(block)}
                        language={block.language}
                        streaming={!block.closed}
                      />
                    ))
                  : null}
                {block.kind === "blockquote" ? (
                  <blockquote
                    {...domProps<ComponentPropsWithoutRef<"blockquote">>(
                      controller.getBlockProps(block),
                    )}
                  >
                    {renderBlocks(block.blocks)}
                  </blockquote>
                ) : null}
                {block.kind === "list" ? (
                  block.ordered ? (
                    <ol
                      {...domProps<ComponentPropsWithoutRef<"ol">>(controller.getBlockProps(block))}
                    >
                      {block.items.map((entry) => (
                        <Fragment key={entry.key}>
                          <li>
                            {tightItemInlines(block, entry) != null
                              ? (function renderInlines(
                                  list: NonNullable<ReturnType<typeof tightItemInlines>> | never[],
                                ): ReactNode {
                                  return list.map((node) => (
                                    <Fragment key={node.key}>
                                      {node.type === "text" ? node.text : null}
                                      {node.type === "strong" ? (
                                        <strong>{renderInlines(node.children)}</strong>
                                      ) : null}
                                      {node.type === "emphasis" ? (
                                        <em>{renderInlines(node.children)}</em>
                                      ) : null}
                                      {node.type === "strike" ? (
                                        <s>{renderInlines(node.children)}</s>
                                      ) : null}
                                      {node.type === "code" ? <code>{node.text}</code> : null}
                                      {node.type === "break" ? <br /> : null}
                                      {node.type === "imageText"
                                        ? controller.getImageText(node.alt)
                                        : null}
                                      {node.type === "image" ? (
                                        <img
                                          alt=""
                                          {...domProps<ComponentPropsWithoutRef<"img">>(
                                            controller.getImageProps(node),
                                            { alt: node.alt },
                                          )}
                                        />
                                      ) : null}
                                      {node.type === "citation"
                                        ? ((typeof citation === "function"
                                            ? citation({ citation: node })
                                            : citation) ?? controller.getCitationText(node))
                                        : null}
                                      {node.type === "link" ? (
                                        <>
                                          <a
                                            {...domProps<ComponentPropsWithoutRef<"a">>(
                                              controller.getLinkProps(node),
                                            )}
                                          >
                                            {renderInlines(node.children)}
                                            {node.newTab ? (
                                              <span
                                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                                  controller.getNewTabProps(),
                                                )}
                                              >
                                                {controller.getNewTabText() === undefined
                                                  ? undefined
                                                  : ` ${controller.getNewTabText()}`}
                                              </span>
                                            ) : null}
                                          </a>
                                          {!(node.host === null) ? (
                                            <>
                                              {" "}
                                              <span
                                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                                  controller.getHostProps(),
                                                )}
                                              >
                                                {node.host === undefined
                                                  ? undefined
                                                  : `(${node.host})`}
                                              </span>
                                            </>
                                          ) : null}
                                        </>
                                      ) : null}
                                    </Fragment>
                                  ));
                                })(tightItemInlines(block, entry) ?? [])
                              : renderBlocks(entry.blocks)}
                          </li>
                        </Fragment>
                      ))}
                    </ol>
                  ) : (
                    <ul
                      {...domProps<ComponentPropsWithoutRef<"ul">>(controller.getBlockProps(block))}
                    >
                      {block.items.map((entry) => (
                        <Fragment key={entry.key}>
                          <li>
                            {tightItemInlines(block, entry) != null
                              ? (function renderInlines(
                                  list: NonNullable<ReturnType<typeof tightItemInlines>> | never[],
                                ): ReactNode {
                                  return list.map((node) => (
                                    <Fragment key={node.key}>
                                      {node.type === "text" ? node.text : null}
                                      {node.type === "strong" ? (
                                        <strong>{renderInlines(node.children)}</strong>
                                      ) : null}
                                      {node.type === "emphasis" ? (
                                        <em>{renderInlines(node.children)}</em>
                                      ) : null}
                                      {node.type === "strike" ? (
                                        <s>{renderInlines(node.children)}</s>
                                      ) : null}
                                      {node.type === "code" ? <code>{node.text}</code> : null}
                                      {node.type === "break" ? <br /> : null}
                                      {node.type === "imageText"
                                        ? controller.getImageText(node.alt)
                                        : null}
                                      {node.type === "image" ? (
                                        <img
                                          alt=""
                                          {...domProps<ComponentPropsWithoutRef<"img">>(
                                            controller.getImageProps(node),
                                            { alt: node.alt },
                                          )}
                                        />
                                      ) : null}
                                      {node.type === "citation"
                                        ? ((typeof citation === "function"
                                            ? citation({ citation: node })
                                            : citation) ?? controller.getCitationText(node))
                                        : null}
                                      {node.type === "link" ? (
                                        <>
                                          <a
                                            {...domProps<ComponentPropsWithoutRef<"a">>(
                                              controller.getLinkProps(node),
                                            )}
                                          >
                                            {renderInlines(node.children)}
                                            {node.newTab ? (
                                              <span
                                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                                  controller.getNewTabProps(),
                                                )}
                                              >
                                                {controller.getNewTabText() === undefined
                                                  ? undefined
                                                  : ` ${controller.getNewTabText()}`}
                                              </span>
                                            ) : null}
                                          </a>
                                          {!(node.host === null) ? (
                                            <>
                                              {" "}
                                              <span
                                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                                  controller.getHostProps(),
                                                )}
                                              >
                                                {node.host === undefined
                                                  ? undefined
                                                  : `(${node.host})`}
                                              </span>
                                            </>
                                          ) : null}
                                        </>
                                      ) : null}
                                    </Fragment>
                                  ));
                                })(tightItemInlines(block, entry) ?? [])
                              : renderBlocks(entry.blocks)}
                          </li>
                        </Fragment>
                      ))}
                    </ul>
                  )
                ) : null}
                {block.kind === "table" ? (
                  <table
                    {...domProps<ComponentPropsWithoutRef<"table">>(
                      controller.getBlockProps(block),
                    )}
                  >
                    <thead>
                      <tr>
                        {block.head.map((cell, column) => (
                          <Fragment key={cell.key}>
                            <th
                              scope="col"
                              style={{
                                ...(tableCellAlign(block, column) === undefined
                                  ? {}
                                  : { textAlign: tableCellAlign(block, column) }),
                              }}
                            >
                              {(function renderInlines(
                                list:
                                  | (NonNullable<
                                      NonNullable<
                                        NonNullable<
                                          NonNullable<
                                            ReturnType<StreamingTextController["getBlocks"]>
                                          > extends readonly (infer Each)[]
                                            ? Each
                                            : unknown
                                        > extends infer Each
                                          ? Each extends unknown
                                            ? "head" extends keyof Each
                                              ? Each["head"]
                                              : undefined
                                            : never
                                          : never
                                      > extends readonly (infer Each)[]
                                        ? Each
                                        : unknown
                                    > extends infer Each
                                      ? Each extends unknown
                                        ? "inlines" extends keyof Each
                                          ? Each["inlines"]
                                          : undefined
                                        : never
                                      : never)
                                  | undefined,
                              ): ReactNode {
                                return (list ?? []).map((node) => (
                                  <Fragment key={node.key}>
                                    {node.type === "text" ? node.text : null}
                                    {node.type === "strong" ? (
                                      <strong>{renderInlines(node.children)}</strong>
                                    ) : null}
                                    {node.type === "emphasis" ? (
                                      <em>{renderInlines(node.children)}</em>
                                    ) : null}
                                    {node.type === "strike" ? (
                                      <s>{renderInlines(node.children)}</s>
                                    ) : null}
                                    {node.type === "code" ? <code>{node.text}</code> : null}
                                    {node.type === "break" ? <br /> : null}
                                    {node.type === "imageText"
                                      ? controller.getImageText(node.alt)
                                      : null}
                                    {node.type === "image" ? (
                                      <img
                                        alt=""
                                        {...domProps<ComponentPropsWithoutRef<"img">>(
                                          controller.getImageProps(node),
                                          { alt: node.alt },
                                        )}
                                      />
                                    ) : null}
                                    {node.type === "citation"
                                      ? ((typeof citation === "function"
                                          ? citation({ citation: node })
                                          : citation) ?? controller.getCitationText(node))
                                      : null}
                                    {node.type === "link" ? (
                                      <>
                                        <a
                                          {...domProps<ComponentPropsWithoutRef<"a">>(
                                            controller.getLinkProps(node),
                                          )}
                                        >
                                          {renderInlines(node.children)}
                                          {node.newTab ? (
                                            <span
                                              {...domProps<ComponentPropsWithoutRef<"span">>(
                                                controller.getNewTabProps(),
                                              )}
                                            >
                                              {controller.getNewTabText() === undefined
                                                ? undefined
                                                : ` ${controller.getNewTabText()}`}
                                            </span>
                                          ) : null}
                                        </a>
                                        {!(node.host === null) ? (
                                          <>
                                            {" "}
                                            <span
                                              {...domProps<ComponentPropsWithoutRef<"span">>(
                                                controller.getHostProps(),
                                              )}
                                            >
                                              {node.host === undefined
                                                ? undefined
                                                : `(${node.host})`}
                                            </span>
                                          </>
                                        ) : null}
                                      </>
                                    ) : null}
                                  </Fragment>
                                ));
                              })(cell.inlines)}
                            </th>
                          </Fragment>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row) => (
                        <Fragment key={row.key}>
                          <tr>
                            {row.cells.map((cell, column) => (
                              <Fragment key={cell.key}>
                                <td
                                  style={{
                                    ...(tableCellAlign(block, column) === undefined
                                      ? {}
                                      : { textAlign: tableCellAlign(block, column) }),
                                  }}
                                >
                                  {(function renderInlines(
                                    list:
                                      | (NonNullable<
                                          NonNullable<
                                            NonNullable<
                                              NonNullable<
                                                ReturnType<StreamingTextController["getBlocks"]>
                                              > extends readonly (infer Each)[]
                                                ? Each
                                                : unknown
                                            > extends infer Each
                                              ? Each extends unknown
                                                ? "head" extends keyof Each
                                                  ? Each["head"]
                                                  : undefined
                                                : never
                                              : never
                                          > extends readonly (infer Each)[]
                                            ? Each
                                            : unknown
                                        > extends infer Each
                                          ? Each extends unknown
                                            ? "inlines" extends keyof Each
                                              ? Each["inlines"]
                                              : undefined
                                            : never
                                          : never)
                                      | undefined,
                                  ): ReactNode {
                                    return (list ?? []).map((node) => (
                                      <Fragment key={node.key}>
                                        {node.type === "text" ? node.text : null}
                                        {node.type === "strong" ? (
                                          <strong>{renderInlines(node.children)}</strong>
                                        ) : null}
                                        {node.type === "emphasis" ? (
                                          <em>{renderInlines(node.children)}</em>
                                        ) : null}
                                        {node.type === "strike" ? (
                                          <s>{renderInlines(node.children)}</s>
                                        ) : null}
                                        {node.type === "code" ? <code>{node.text}</code> : null}
                                        {node.type === "break" ? <br /> : null}
                                        {node.type === "imageText"
                                          ? controller.getImageText(node.alt)
                                          : null}
                                        {node.type === "image" ? (
                                          <img
                                            alt=""
                                            {...domProps<ComponentPropsWithoutRef<"img">>(
                                              controller.getImageProps(node),
                                              { alt: node.alt },
                                            )}
                                          />
                                        ) : null}
                                        {node.type === "citation"
                                          ? ((typeof citation === "function"
                                              ? citation({ citation: node })
                                              : citation) ?? controller.getCitationText(node))
                                          : null}
                                        {node.type === "link" ? (
                                          <>
                                            <a
                                              {...domProps<ComponentPropsWithoutRef<"a">>(
                                                controller.getLinkProps(node),
                                              )}
                                            >
                                              {renderInlines(node.children)}
                                              {node.newTab ? (
                                                <span
                                                  {...domProps<ComponentPropsWithoutRef<"span">>(
                                                    controller.getNewTabProps(),
                                                  )}
                                                >
                                                  {controller.getNewTabText() === undefined
                                                    ? undefined
                                                    : ` ${controller.getNewTabText()}`}
                                                </span>
                                              ) : null}
                                            </a>
                                            {!(node.host === null) ? (
                                              <>
                                                {" "}
                                                <span
                                                  {...domProps<ComponentPropsWithoutRef<"span">>(
                                                    controller.getHostProps(),
                                                  )}
                                                >
                                                  {node.host === undefined
                                                    ? undefined
                                                    : `(${node.host})`}
                                                </span>
                                              </>
                                            ) : null}
                                          </>
                                        ) : null}
                                      </Fragment>
                                    ));
                                  })(cell.inlines)}
                                </td>
                              </Fragment>
                            ))}
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                {block.kind === "thematicBreak" ? (
                  <hr
                    {...domProps<ComponentPropsWithoutRef<"hr">>(controller.getBlockProps(block))}
                  />
                ) : null}
              </Fragment>
            ));
          })(controller.getBlocks())}
          {controller.getState().streaming && !(controller.getCaretBlock() != null) ? (
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCaretProps())} />
          ) : null}
        </div>
      </StreamingTextContext.Provider>
    );
  }),
  { displayName: "StreamingText" },
);
