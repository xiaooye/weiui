"use client";
/*
 * StreamingText (docs/design/ai-components.md §6.3), unstyled: Markdown that grows while it
 * streams. Each block renders once it is settled: a block's object stays the same while it does
 * not change, and a memoised component per block skips it, so a delta re-renders only the open
 * end. Code renders through CodeBlock; a citation through the `renderCitation` slot.
 */
import type {
  Block,
  CitationNode,
  CodeFenceBlock,
  InlineNode,
  StreamingTextController,
  TableBlock,
  TableCell,
} from "@weiui/core/ai";
import {
  createContext,
  forwardRef,
  type HTMLAttributes,
  memo,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { useLatest } from "../../../../headless/hooks/use-core-controller";
import { domProps } from "../../../../headless/utils/dom-props";
import { CodeBlock } from "../CodeBlock/CodeBlock";
import { type UseStreamingTextOptions, useStreamingText } from "./use-streaming-text";

export interface StreamingTextSlots {
  /**
   * Renders a citation (group C's `CitationMarker`). Without it a citation reads as `[n]`. Read
   * when a block renders: a block that has settled keeps what it rendered.
   */
  renderCitation?: (citation: CitationNode) => ReactNode;
  /** Renders a fenced code block; CodeBlock when absent. */
  renderCode?: (code: {
    code: string;
    language: string | undefined;
    streaming: boolean;
  }) => ReactNode;
}

interface View {
  controller: StreamingTextController;
  slots: { readonly current: StreamingTextSlots };
}

const ViewContext = createContext<View | null>(null);

function useView(): View {
  const view = useContext(ViewContext);
  if (view === null) throw new Error("A StreamingText block rendered outside StreamingText");
  return view;
}

/** Elements React writes with camelCased attributes Core names in HTML. */
function htmlProps(props: Record<string, unknown>): Record<string, unknown> {
  const { referrerpolicy, ...rest } = props;
  return referrerpolicy === undefined ? rest : { ...rest, referrerPolicy: referrerpolicy };
}

function Inlines({ nodes }: { nodes: readonly InlineNode[] }) {
  return (
    <>
      {nodes.map((node) => (
        <Inline key={node.key} node={node} />
      ))}
    </>
  );
}

function Inline({ node }: { node: InlineNode }): ReactNode {
  const { controller, slots } = useView();
  switch (node.type) {
    case "text":
      return node.text;
    case "strong":
      return (
        <strong>
          <Inlines nodes={node.children} />
        </strong>
      );
    case "emphasis":
      return (
        <em>
          <Inlines nodes={node.children} />
        </em>
      );
    case "strike":
      return (
        <s>
          <Inlines nodes={node.children} />
        </s>
      );
    case "code":
      return <code>{node.text}</code>;
    case "break":
      return <br />;
    case "imageText":
      return controller.getImageText(node.alt);
    case "image":
      return (
        <img {...(htmlProps(domProps(controller.getImageProps(node))) as object)} alt={node.alt} />
      );
    case "citation":
      return slots.current.renderCitation?.(node) ?? controller.getCitationText(node);
    case "link":
      return (
        <>
          <a {...domProps(controller.getLinkProps(node))}>
            <Inlines nodes={node.children} />
            {node.newTab ? (
              <span {...domProps(controller.getNewTabProps())}>
                {` ${controller.getNewTabText()}`}
              </span>
            ) : null}
          </a>
          {node.host === null ? null : (
            <>
              {" "}
              <span {...domProps(controller.getHostProps())}>({node.host})</span>
            </>
          )}
        </>
      );
  }
}

function Code({ block }: { block: CodeFenceBlock }) {
  const { slots } = useView();
  const code = { code: block.lines.join("\n"), language: block.language, streaming: !block.closed };
  const render = slots.current.renderCode;
  if (render !== undefined) return <>{render(code)}</>;
  return <CodeBlock code={code.code} language={code.language} streaming={code.streaming} />;
}

function Table({ block }: { block: TableBlock }) {
  const { controller } = useView();
  const align = (index: number) => {
    const value = block.align[index];
    return value === undefined ? undefined : { textAlign: value };
  };
  return (
    <table {...domProps(controller.getBlockProps(block))}>
      <thead>
        <tr>
          {block.head.map((cell, column) => (
            <th key={cell.key} scope="col" style={align(column)}>
              <Inlines nodes={cell.inlines} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {block.rows.map((row) => (
          <Row key={row.key} cells={row.cells} align={align} />
        ))}
      </tbody>
    </table>
  );
}

const Row = memo(
  function Row({
    cells,
    align,
  }: {
    cells: readonly TableCell[];
    align: (index: number) => { textAlign: "start" | "center" | "end" } | undefined;
  }) {
    return (
      <tr>
        {cells.map((cell, column) => (
          <td key={cell.key} style={align(column)}>
            <Inlines nodes={cell.inlines} />
          </td>
        ))}
      </tr>
    );
  },
  (before, after) => before.cells === after.cells,
);

function Blocks({ blocks }: { blocks: readonly Block[] }) {
  return (
    <>
      {blocks.map((block) => (
        <BlockView key={block.key} block={block} caret={false} />
      ))}
    </>
  );
}

function Caret() {
  const { controller } = useView();
  return <span {...domProps(controller.getCaretProps())} />;
}

/** One block: rendered again only when Core gives it a new object (or the caret moves). */
const BlockView = memo(function BlockView({ block, caret }: { block: Block; caret: boolean }) {
  const { controller } = useView();
  const props = domProps(controller.getBlockProps(block));
  switch (block.kind) {
    case "paragraph":
      return (
        <p {...props}>
          <Inlines nodes={block.inlines} />
          {caret ? <Caret /> : null}
        </p>
      );
    case "heading": {
      const Heading = `h${Math.min(6, Math.max(1, block.level))}` as "h3";
      return (
        <Heading {...props}>
          <Inlines nodes={block.inlines} />
          {caret ? <Caret /> : null}
        </Heading>
      );
    }
    case "code":
      return <Code block={block} />;
    case "blockquote":
      return (
        <blockquote {...props}>
          <Blocks blocks={block.blocks} />
        </blockquote>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List {...props}>
          {block.items.map((item) => (
            <ListItemView key={item.key} blocks={item.blocks} tight={block.tight} />
          ))}
        </List>
      );
    }
    case "table":
      return <Table block={block} />;
    case "thematicBreak":
      return <hr {...props} />;
  }
});

const ListItemView = memo(function ListItemView({
  blocks,
  tight,
}: {
  blocks: readonly Block[];
  tight: boolean;
}) {
  // A tight list's items hold their text directly, without paragraphs.
  if (tight && blocks.length === 1 && blocks[0]?.kind === "paragraph")
    return (
      <li>
        <Inlines nodes={blocks[0].inlines} />
      </li>
    );
  return (
    <li>
      <Blocks blocks={blocks} />
    </li>
  );
});

export interface StreamingTextViewProps
  extends StreamingTextSlots,
    Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The controller from `useStreamingText`. */
  controller: StreamingTextController;
}

/** Renders a `useStreamingText` controller: for a stream driven with `append`. */
export const StreamingTextView = forwardRef<HTMLDivElement, StreamingTextViewProps>(
  ({ controller, renderCitation, renderCode, ...props }, ref) => {
    const slots = useLatest<StreamingTextSlots>({ renderCitation, renderCode });
    const view = useMemo<View>(() => ({ controller, slots }), [controller, slots]);
    // Read through the controller, so a change of `markdown` or `citations` shows on this render.
    const blocks = controller.getBlocks();
    const streaming = controller.getState().streaming;
    const last = blocks[blocks.length - 1];
    const caretInside = streaming && (last?.kind === "paragraph" || last?.kind === "heading");
    return (
      <ViewContext.Provider value={view}>
        <div ref={ref} {...domProps(controller.getRootProps(), props)}>
          {blocks.map((block) => (
            <BlockView key={block.key} block={block} caret={caretInside && block === last} />
          ))}
          {streaming && !caretInside ? <Caret /> : null}
        </div>
      </ViewContext.Provider>
    );
  },
);
StreamingTextView.displayName = "StreamingTextView";

export interface StreamingTextProps
  extends UseStreamingTextOptions,
    StreamingTextSlots,
    Omit<HTMLAttributes<HTMLDivElement>, "children" | "id"> {}

/** Text that grows while it streams: give it the text so far and whether more is coming. */
export const StreamingText = forwardRef<HTMLDivElement, StreamingTextProps>(
  (
    {
      id,
      text,
      streaming,
      markdown,
      citations,
      sourceNumbers,
      headingOffset,
      linkTarget,
      allowedProtocols,
      linkHost,
      allowImage,
      announce,
      announceInterval,
      announcePause,
      ...props
    },
    ref,
  ) => {
    const controller = useStreamingText({
      id,
      text: text ?? "",
      streaming,
      markdown,
      citations,
      sourceNumbers,
      headingOffset,
      linkTarget,
      allowedProtocols,
      linkHost,
      allowImage,
      announce,
      announceInterval,
      announcePause,
    });
    return <StreamingTextView ref={ref} controller={controller} {...props} />;
  },
);
StreamingText.displayName = "StreamingText";
