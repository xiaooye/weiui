// Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated a30c13fe7e884b7e
"use client";
import type { CodeBlockController, HighlightToken } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useCodeBlock } from "../../../ai/headless/conversation/CodeBlock/use-code-block";
import { useAiConfig } from "../../../ai/headless/shared/ai-provider";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { useMeasure } from "../../../headless/hooks/use-page";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";
import { Slot } from "../../../headless/utils/slot";

/** What CodeBlock gives its parts: a new object each render, so that each reads the controller afresh. */
const CodeBlockContext = /* @__PURE__ */ createContext<{
  readonly controller: CodeBlockController;
  readonly attrAriaDescribedby: string | undefined;
  readonly attrAriaLabel: string | undefined;
  readonly attrAriaLabelledby: string | undefined;
} | null>(null);

/**
 * Without content it renders the whole block: a header with the language, Copy and Wrap, then the
 * code.
 */
export interface CodeBlockProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "code"
    | "copiedDuration"
    | "copyText"
    | "defaultWrap"
    | "highlight"
    | "language"
    | "onCopy"
    | "onWrapChange"
    | "streaming"
    | "wrap"
  > {
  code: string;
  /** Kept only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
  language?: string;
  /** Whether more code is coming. */
  streaming?: boolean;
  /**
   * The owner's wrap, while it holds one: shown as given, and changes are only reported. With
   * `onWrapChange`, the owner holds it.
   */
  wrap?: boolean;
  /** The wrap at first, while it holds its own state. */
  defaultWrap?: boolean;
  /**
   * An outside highlighter: one token array per line. Called once streaming has ended, and again
   * when the code changes after that; synchronous, so the server renders highlighted code.
   */
  highlight?: (
    code: string,
    language: string | undefined,
  ) => readonly (readonly HighlightToken[])[];
  /** Writes the code to the clipboard; one that returns nothing has finished. */
  copyText?: (text: string) => Promise<void> | void;
  /** How long Copy says "Copied", in milliseconds. */
  copiedDuration?: number;
  /** Called with the wrap an interaction asks for. */
  onWrapChange?: (wrap: boolean) => void;
  /** Handles the copy event. */
  onCopy?: (text: string) => void;
  /** Custom code block composition replacing the default header and code display. */
  children?: ReactNode;
}

/**
 * Without content it renders the whole block: a header with the language, Copy and Wrap, then the
 * code.
 */
export const CodeBlock = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CodeBlockProps>(function CodeBlock(
    {
      code,
      language,
      streaming = false,
      wrap,
      defaultWrap = false,
      highlight,
      copyText,
      copiedDuration = 2000,
      onWrapChange,
      onCopy,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useCodeBlock({
      id: rest.id,
      code,
      language,
      streaming,
      wrap,
      defaultWrap,
      onWrapChange,
      highlight,
      copyText,
      copiedDuration,
      onCopy: onCopy !== undefined ? (text: string) => onCopy?.(text) : undefined,
    });
    return (
      <CodeBlockContext.Provider
        value={{ controller, attrAriaDescribedby, attrAriaLabel, attrAriaLabelledby }}
      >
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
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
  }),
  { displayName: "CodeBlock" },
);

export interface CodeBlockHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Code block controls and language label. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const CodeBlockHeader = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CodeBlockHeaderProps>(function CodeBlockHeader(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CodeBlockContext), "CodeBlock", "CodeBlockHeader");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getHeaderProps(), rest),
      className,
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "CodeBlockHeader" },
);

/** The language's name; nothing when the block has none. */
export interface CodeBlockLanguageProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Custom language label; defaults to the detected or supplied language. */
  children?: ReactNode;
}

/** The language's name; nothing when the block has none. */
export const CodeBlockLanguage = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, CodeBlockLanguageProps>(function CodeBlockLanguage(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CodeBlockContext), "CodeBlock", "CodeBlockLanguage");
    const controller = root.controller;
    if (!(children != null || controller.getLanguage() != null)) return null;
    return (
      <span
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLanguageProps(), rest)}
        className={className}
      >
        {children ?? controller.getLanguage()}
      </span>
    );
  }),
  { displayName: "CodeBlockLanguage" },
);

/** Named by what it shows: "Copy code", and "Copied" for a moment after copying. */
export interface CodeBlockCopyProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom copy-button label; defaults to the controller's localized copy label. */
  children?: ReactNode;
}

/** Named by what it shows: "Copy code", and "Copied" for a moment after copying. */
export const CodeBlockCopy = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, CodeBlockCopyProps>(function CodeBlockCopy(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CodeBlockContext), "CodeBlock", "CodeBlockCopy");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("CodeBlockCopy", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getCopyProps(), rest)}
        className={className}
      >
        {children ?? controller.getCopyLabel()}
      </button>
    );
  }),
  { displayName: "CodeBlockCopy" },
);

/** A toggle button: wrap long lines, or scroll them. */
export interface CodeBlockWrapProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom line-wrapping control label; defaults to the localized wrap label. */
  children?: ReactNode;
}

/** A toggle button: wrap long lines, or scroll them. */
export const CodeBlockWrap = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, CodeBlockWrapProps>(function CodeBlockWrap(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(CodeBlockContext), "CodeBlock", "CodeBlockWrap");
    const controller = root.controller;
    const { strings: aiStrings } = useAiConfig();
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("CodeBlockWrap", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getWrapProps(), rest)}
        className={className}
      >
        {children ?? aiStrings?.["codeBlock.wrap"]}
      </button>
    );
  }),
  { displayName: "CodeBlockWrap" },
);

/** The code, one line per `span`; a focusable, named region while it overflows without wrapping. */
export interface CodeBlockCodeProps extends Omit<ComponentPropsWithoutRef<"pre">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The code, one line per `span`; a focusable, named region while it overflows without wrapping. */
export const CodeBlockCode = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, CodeBlockCodeProps>(function CodeBlockCode(
    {
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(CodeBlockContext), "CodeBlock", "CodeBlockCode");
    const controller = root.controller;
    const codeRef = useRef<HTMLElement>(null);
    useMeasure(codeRef, "overflow", {
      into: (reading) => controller.measured(reading),
      resize: true,
    });
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, codeRef), [ref]);
    return (
      <pre
        ref={setRef}
        {...domProps<ComponentPropsWithoutRef<"pre">>(
          controller.getCodeProps(
            (attrAriaLabel ?? root.attrAriaLabel) != null ||
              (attrAriaLabelledby ??
                (attrAriaLabel != null ? undefined : root.attrAriaLabelledby)) != null,
          ),
          {
            "aria-label": attrAriaLabel ?? root.attrAriaLabel,
            "aria-labelledby":
              attrAriaLabelledby ?? (attrAriaLabel != null ? undefined : root.attrAriaLabelledby),
            "aria-describedby": attrAriaDescribedby ?? root.attrAriaDescribedby,
            ...rest,
          },
        )}
        className={className}
      >
        <code>
          {controller.getLines().map((line, at) => (
            <Fragment key={line.key}>
              <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLineProps(at))}>
                {line.tokens != null
                  ? line.tokens.map((token) => (
                      <Fragment key={token.key}>
                        <span
                          {...domProps<ComponentPropsWithoutRef<"span">>(
                            controller.getTokenProps(token),
                          )}
                        >
                          {token.text}
                        </span>
                      </Fragment>
                    ))
                  : line.text}
              </span>
              {at < controller.getLines()?.length - 1 ? "\n" : null}
            </Fragment>
          ))}
        </code>
      </pre>
    );
  }),
  { displayName: "CodeBlockCode" },
);
