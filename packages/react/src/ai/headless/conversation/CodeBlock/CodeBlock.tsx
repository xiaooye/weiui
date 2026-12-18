"use client";
/*
 * CodeBlock (docs/design/ai-components.md §6.4), unstyled: a block of code with its language,
 * Copy, a wrap toggle, and lines from an outside highlighter as tokens. Without children it
 * renders the whole block: header (language, Copy, Wrap) and the code.
 */
import type { CodeBlockController, CodeLine } from "@weiui/core/ai";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  memo,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { mergeRefs } from "../../../../headless/utils/merge-refs";
import { useAiConfig } from "../../shared/ai-provider";
import { type UseCodeBlockOptions, useCodeBlock } from "./use-code-block";

/** A new object on every render of the block, so every part renders again with it. */
export interface CodeBlockContextValue {
  controller: CodeBlockController;
}

export const CodeBlockContext = createContext<CodeBlockContextValue | null>(null);

export function useCodeBlockContext(part: string): CodeBlockContextValue {
  return requireRoot(useContext(CodeBlockContext), "CodeBlock", part);
}

export interface CodeBlockProps
  extends UseCodeBlockOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "onCopy" | "id"> {
  /** The parts; without them, header (language, Copy, Wrap) and code. */
  children?: ReactNode;
}

export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(
  (
    {
      id,
      code,
      language,
      streaming,
      wrap,
      defaultWrap,
      onWrapChange,
      highlight,
      copyText,
      copiedDuration,
      onCopy,
      children,
      ...props
    },
    ref,
  ) => {
    const controller = useCodeBlock({
      id,
      code,
      language,
      streaming,
      wrap,
      defaultWrap,
      onWrapChange,
      highlight,
      copyText,
      copiedDuration,
      onCopy,
    });
    // Subscribed through the hook's store: a new context value whenever the block renders.
    return (
      <CodeBlockContext.Provider value={{ controller }}>
        <div ref={ref} {...domProps(controller.getRootProps(), props)}>
          {children ?? (
            <>
              <CodeBlockHeader>
                <CodeBlockLanguage />
                <CodeBlockCopy />
                <CodeBlockWrap />
              </CodeBlockHeader>
              <CodeBlockCode />
            </>
          )}
        </div>
      </CodeBlockContext.Provider>
    );
  },
);
CodeBlock.displayName = "CodeBlock";

export interface CodeBlockHeaderProps extends HTMLAttributes<HTMLDivElement> {}

export const CodeBlockHeader = forwardRef<HTMLDivElement, CodeBlockHeaderProps>((props, ref) => {
  const { controller } = useCodeBlockContext("CodeBlockHeader");
  return <div ref={ref} {...domProps(controller.getHeaderProps(), props)} />;
});
CodeBlockHeader.displayName = "CodeBlockHeader";

export interface CodeBlockLanguageProps extends HTMLAttributes<HTMLSpanElement> {}

/** The language's name; nothing when the block has none. */
export const CodeBlockLanguage = forwardRef<HTMLSpanElement, CodeBlockLanguageProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useCodeBlockContext("CodeBlockLanguage");
    const language = controller.getLanguage();
    if (language === undefined && children === undefined) return null;
    return (
      <span ref={ref} {...domProps(controller.getLanguageProps(), props)}>
        {children ?? language}
      </span>
    );
  },
);
CodeBlockLanguage.displayName = "CodeBlockLanguage";

export interface CodeBlockCopyProps extends ButtonHTMLAttributes<HTMLButtonElement> {}

/** Copy: named by what it shows, "Copy code", and "Copied" for a moment after copying. */
export const CodeBlockCopy = forwardRef<HTMLButtonElement, CodeBlockCopyProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useCodeBlockContext("CodeBlockCopy");
    return (
      <button ref={ref} {...domProps(controller.getCopyProps(), props)}>
        {children ?? controller.getCopyLabel()}
      </button>
    );
  },
);
CodeBlockCopy.displayName = "CodeBlockCopy";

export interface CodeBlockWrapProps extends ButtonHTMLAttributes<HTMLButtonElement> {}

/** A toggle button: wrap long lines, or scroll them. */
export const CodeBlockWrap = forwardRef<HTMLButtonElement, CodeBlockWrapProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useCodeBlockContext("CodeBlockWrap");
    const { text } = useAiConfig();
    return (
      <button ref={ref} {...domProps(controller.getWrapProps(), props)}>
        {children ?? text("codeBlock.wrap")}
      </button>
    );
  },
);
CodeBlockWrap.displayName = "CodeBlockWrap";

interface LineProps {
  controller: CodeBlockController;
  line: CodeLine;
  index: number;
  last: boolean;
}

/** One line: rendered again only when its own text or tokens change. */
const Line = memo(function Line({ controller, line, index, last }: LineProps) {
  return (
    <>
      <span {...domProps(controller.getLineProps(index))}>
        {line.tokens === undefined
          ? line.text
          : line.tokens.map((token) => (
              <span key={token.key} {...domProps(controller.getTokenProps(token))}>
                {token.text}
              </span>
            ))}
      </span>
      {last ? null : "\n"}
    </>
  );
});

export interface CodeBlockCodeProps extends HTMLAttributes<HTMLPreElement> {}

function measureCode(controller: CodeBlockController, pre: HTMLPreElement): void {
  controller.measured({ scrollWidth: pre.scrollWidth, clientWidth: pre.clientWidth });
}

/** The code, one `span` per line; a focusable, named region when it overflows without wrapping. */
export const CodeBlockCode = forwardRef<HTMLPreElement, CodeBlockCodeProps>((props, ref) => {
  const { controller } = useCodeBlockContext("CodeBlockCode");
  const element = useRef<HTMLPreElement | null>(null);
  const merged = useMemo(() => mergeRefs(ref, element), [ref]);
  const lines = controller.getLines();

  // After every render: new lines and wrapping change the code's width. Core tells its
  // subscribers only when overflowing changes, so measuring again renders nothing more.
  useEffect(() => {
    if (element.current !== null) measureCode(controller, element.current);
  });
  // A box that changes size (the page, a container) changes what overflows too.
  useEffect(() => {
    const pre = element.current;
    if (pre === null || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => measureCode(controller, pre));
    observer.observe(pre);
    return () => observer.disconnect();
  }, [controller]);

  return (
    <pre ref={merged} {...domProps(controller.getCodeProps(), props)}>
      <code>
        {lines.map((line, index) => (
          <Line
            key={line.key}
            controller={controller}
            line={line}
            index={index}
            last={index === lines.length - 1}
          />
        ))}
      </code>
    </pre>
  );
});
CodeBlockCode.displayName = "CodeBlockCode";
