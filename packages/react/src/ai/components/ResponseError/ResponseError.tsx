// Generated from packages/core/src/blueprint/components/ai/response-error.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 494f33c7f2561f08
"use client";
import { focusClosestOnRemoval } from "@weiui/core";
import type { ResponseErrorController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useResponseError } from "../../../ai/headless/activity/ResponseError/use-response-error";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";

/** What ResponseError gives its parts: a new object each render, so that each reads the controller afresh. */
const ResponseErrorContext = /* @__PURE__ */ createContext<{
  readonly controller: ResponseErrorController;
} | null>(null);

export interface ResponseErrorProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "announce"
    | "children"
    | "defaultOpen"
    | "details"
    | "headingLevel"
    | "message"
    | "onOpenChange"
    | "onRetry"
    | "open"
    | "retryable"
    | "retrying"
    | "title"
  > {
  title?: string;
  message?: string;
  /** Technical details, shown as text behind a disclosure. */
  details?: string;
  /** Whether Retry is offered. */
  retryable?: boolean;
  /** Whether a retry is under way (the owner's). */
  retrying?: boolean;
  /**
   * Whether it announces itself, assertively, when it appears. Off by default: the message's error
   * status has already been announced.
   */
  announce?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Handles the retry event. */
  onRetry?: () => void;
  /** Custom error display replacing the default message and retry composition. */
  children?: ReactNode;
}

export const ResponseError = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ResponseErrorProps>(function ResponseError(
    {
      title,
      message,
      details,
      retryable = true,
      retrying = false,
      announce = false,
      open,
      defaultOpen = false,
      headingLevel = 3,
      onOpenChange,
      onRetry,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useResponseError({
      id: rest.id,
      title,
      message,
      details,
      retryable,
      retrying,
      onRetry: onRetry !== undefined ? () => onRetry?.() : undefined,
      announce,
      open,
      defaultOpen,
      onOpenChange,
    });
    useEffect(() => {
      controller.appear();
    }, [controller]);
    const Tag = `h${headingLevel}` as const;
    return (
      <ResponseErrorContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <Tag {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTitleProps())}>
            {controller.getTitle()}
          </Tag>
          {message != null ? (
            <p {...domProps<ComponentPropsWithoutRef<"p">>(controller.getMessageProps())}>
              {message}
            </p>
          ) : null}
          {children ?? (
            <>
              {details != null ? <ResponseErrorDetails>{details}</ResponseErrorDetails> : null}
              <ResponseErrorRetry />
            </>
          )}
        </div>
      </ResponseErrorContext.Provider>
    );
  }),
  { displayName: "ResponseError" },
);

/**
 * Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry
 * worked), focus moves to the closest message `article`.
 */
export interface ResponseErrorRetryProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry
 * worked), focus moves to the closest message `article`.
 */
export const ResponseErrorRetry = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ResponseErrorRetryProps>(
    function ResponseErrorRetry({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(ResponseErrorContext),
        "ResponseError",
        "ResponseErrorRetry",
      );
      const controller = root.controller;
      const retryRef = useRef<HTMLButtonElement>(null);
      const effect0 = controller.canRetry();
      useEffect(() => {
        if (!effect0) return undefined;
        const release: unknown = focusClosestOnRemoval(retryRef.current, "article");
        return typeof release === "function" ? (release as () => void) : undefined;
      }, [effect0]);
      const setRef = useMemo(() => mergeRefs<HTMLButtonElement>(ref, retryRef), [ref]);
      const nameRef = useAccessibleNameRef<HTMLButtonElement>("ResponseErrorRetry", false, setRef);
      if (!controller.canRetry()) return null;
      return (
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(controller.getRetryProps(), rest)}
          className={className}
        >
          {controller.getRetryLabel()}
        </button>
      );
    },
  ),
  { displayName: "ResponseErrorRetry" },
);

/** A "Details" disclosure over the technical details (its content), shown as text. */
export interface ResponseErrorDetailsProps
  extends Omit<ComponentPropsWithoutRef<"pre">, "children"> {
  /** Additional details of the response error. */
  children?: ReactNode;
}

/** A "Details" disclosure over the technical details (its content), shown as text. */
export const ResponseErrorDetails = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, ResponseErrorDetailsProps>(function ResponseErrorDetails(
    { children, className, style, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(ResponseErrorContext),
      "ResponseError",
      "ResponseErrorDetails",
    );
    const controller = root.controller;
    const detailsRef = useRef<HTMLElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, detailsRef), [ref]);
    return (
      <>
        <button
          {...domProps<ComponentPropsWithoutRef<"button">>(controller.getDetailsTriggerProps(), {
            style: { ...style },
          })}
          className={className}
        >
          {controller.getDetailsLabel()}
        </button>
        {controller.isOpen() ? (
          <pre
            ref={setRef}
            {...domProps<ComponentPropsWithoutRef<"pre">>(controller.getDetailsProps(), {
              ...rest,
              style: { ...style },
            })}
            className={className}
          >
            {children}
          </pre>
        ) : null}
      </>
    );
  }),
  { displayName: "ResponseErrorDetails" },
);
