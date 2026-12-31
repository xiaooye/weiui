// Generated from packages/core/src/blueprint/components/reader-progress.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 8d42cfef289f5964
"use client";
import type { ReaderProgressController } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useReaderProgress } from "../../headless/components/ReaderProgress/use-reader-progress";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What ReaderProgress gives its parts: a new object each render, so that each reads the controller afresh. */
const ReaderProgressContext = /* @__PURE__ */ createContext<{
  readonly controller: ReaderProgressController;
} | null>(null);

/**
 * The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book
 * as a thread to pull.
 */
export interface ReaderProgressProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "chapter"
    | "children"
    | "formatValue"
    | "onPull"
    | "onSeek"
    | "quiet"
    | "remaining"
    | "step"
    | "value"
  > {
  /** How far of all the reader is, 0 to 1. */
  value: number;
  /** What stands at a share of all: the name of its chapter. */
  formatValue?: (value: number) => string;
  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  onSeek?: (value: number) => void;
  /** Called with where it is pulled to, and with nothing once it is let go. */
  onPull?: (value: number | undefined) => void;
  /** The least it is moved by, as a share of all: a chapter of two thousand is 0.0005. */
  step?: number;
  /** Which chapter it is. */
  chapter?: string;
  /** What is left, in words ("12 minutes left in this chapter"). */
  remaining?: string;
  /** Only the thread is left: while the reader reads undisturbed. */
  quiet?: boolean;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book
 * as a thread to pull.
 */
export const ReaderProgress = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ReaderProgressProps>(function ReaderProgress(
    {
      value,
      formatValue,
      onSeek,
      onPull,
      step = 0.001,
      chapter,
      remaining,
      quiet = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useReaderProgress({ value, formatValue, onSeek, onPull, step });
    return (
      <ReaderProgressContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-reader-progress", quiet && "wui-reader-progress--quiet", className)}
        >
          {!quiet ? (
            <div className="wui-reader-progress__words">
              <span className="wui-reader-progress__chapter">
                {controller.getPulledText() != null ? controller.getPulledText() : chapter}
              </span>
              {remaining != null ? (
                <span className="wui-reader-progress__remaining">{remaining}</span>
              ) : null}
              <span className="wui-reader-progress__share">{controller.getText()}</span>
            </div>
          ) : null}
          {controller.canSeek() ? (
            <input
              {...domProps<ComponentPropsWithoutRef<"input">>(controller.getLineProps())}
              className="wui-reader-progress__line"
            />
          ) : (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLineProps())}
              className="wui-reader-progress__line"
            />
          )}
        </div>
      </ReaderProgressContext.Provider>
    );
  }),
  { displayName: "ReaderProgress" },
);
