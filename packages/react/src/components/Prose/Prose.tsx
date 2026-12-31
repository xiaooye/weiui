// Generated from packages/core/src/blueprint/components/prose.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 1570cf0606f2e4b8
"use client";
import {
  cssLength,
  type ProseController,
  type ProsePhrase,
  type ProseSize,
  proseFontSize,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useProse } from "../../headless/components/Prose/use-prose";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";

/** What Prose gives its parts: a new object each render, so that each reads the controller afresh. */
const ProseContext = /* @__PURE__ */ createContext<{ readonly controller: ProseController } | null>(
  null,
);

export interface ProseProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "fontFamily"
    | "indent"
    | "leading"
    | "mark"
    | "measure"
    | "onPhrase"
    | "phrases"
    | "selection"
    | "size"
    | "wrap"
  > {
  /**
   * The words to mark, as the sentence being read aloud: `from` one character up to another,
   * counted through the article's text, where a paragraph follows another with nothing between.
   */
  mark?: ProsePhrase;
  /**
   * Its phrases, counted as `mark` is, for one that comes with them: `onPhrase` then tells the
   * place in this list. Without them, each sentence of a block is one.
   */
  phrases?: readonly ProsePhrase[];
  /**
   * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a link
   * or a control in it, nor for one that selects words or lets go of them. The keyboard has no part
   * in it: give those who use one a button that does the same.
   */
  onPhrase?: (index: number, phrase: ProsePhrase) => void;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file
   * name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** Font family for the article. Unset: inherit the surrounding typeface. */
  fontFamily?: "sans" | "serif" | "mono" | "display";
  /** Line height from the type scale. Unset: follow size and indent. */
  leading?: "tight" | "snug" | "normal" | "relaxed" | "loose";
  /**
   * How big its words are, and what goes with that: `base` for a post, `lg` for an article, `xl`
   * for a book, or a number of pixels its reader picked, which grows with the browser's own text
   * size.
   */
  size?: ProseSize;
  /**
   * The widest its lines may be, as a CSS length (`36em` is 36 Chinese characters) or a number of
   * pixels; it then stands in the middle. Unset: as wide as what it is in.
   */
  measure?: string | number;
  /**
   * Set as a book: each paragraph begins two characters in and follows the last with no room
   * between, its lines even at both edges.
   */
  indent?: boolean;
  /** The content of its `selection` slot, or a function of what it gives that content. */
  selection?:
    | ReactNode
    | ((scope: { text: ReturnType<ProseController["getSelectedText"]> }) => ReactNode);
  /**
   * The article, as plain HTML: paragraphs, headings, lists, quotes, links, pictures, tables and
   * code.
   */
  children?: ReactNode;
}

export const Prose = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ProseProps>(function Prose(
    {
      mark,
      phrases,
      onPhrase,
      wrap,
      fontFamily,
      leading,
      size = "base",
      measure,
      indent = false,
      selection,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useProse({ mark, phrases, onPhrase });
    const effect0 = controller.getMark();
    useFollowing(effect0, () => controller.drawMark(elementRef.current));
    const effect1 = selection != null;
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = controller.watchSelection(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const wuiProseSizeStyle = proseFontSize(size);
    const wuiProseMeasureStyle = cssLength(measure);
    return (
      <ProseContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(wuiProseSizeStyle === undefined ? {} : { "--wui-prose-size": wuiProseSizeStyle }),
              ...(wuiProseMeasureStyle === undefined
                ? {}
                : { "--wui-prose-measure": wuiProseMeasureStyle }),
            },
          })}
          className={cn(
            "wui-prose",
            size === "base" && "wui-prose--base",
            size === "xl" && "wui-prose--xl",
            indent && "wui-prose--indent",
            wrap === "anywhere" && "wui-wrap-anywhere",
            wrap === "pre-wrap" && "wui-wrap-pre",
            measure != null && "wui-prose--measure",
            fontFamily != null && fontFamily !== undefined && `wui-prose--font-${fontFamily}`,
            leading != null && leading !== undefined && `wui-prose--leading-${leading}`,
            className,
          )}
        >
          {children}
          {selection != null && controller.isSelectionShown() ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSelectionProps())}
              className="wui-prose__selection"
            >
              {typeof selection === "function"
                ? selection({ text: controller.getSelectedText() })
                : selection}
            </div>
          ) : null}
        </div>
      </ProseContext.Provider>
    );
  }),
  { displayName: "Prose" },
);
