"use client";
import type { ResponseErrorController } from "@weiui/core/ai";
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseResponseErrorOptions, useResponseError } from "./use-response-error";

const ResponseErrorContext = createContext<{ controller: ResponseErrorController } | null>(null);

function useResponseErrorContext(part: string): ResponseErrorController {
  return requireRoot(useContext(ResponseErrorContext), "ResponseError", part).controller;
}

export interface ResponseErrorProps
  extends UseResponseErrorOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** The heading's level. @default 3 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** @default the details disclosure, then Retry */
  children?: ReactNode;
}

/** A failed response: what went wrong, its details behind a disclosure, and Retry. */
export function ResponseError({
  id,
  title,
  message,
  details,
  retryable,
  retrying,
  onRetry,
  announce,
  open,
  defaultOpen,
  onOpenChange,
  headingLevel = 3,
  children,
  ...props
}: ResponseErrorProps) {
  const controller = useResponseError({
    id,
    title,
    message,
    details,
    retryable,
    retrying,
    onRetry,
    announce,
    open,
    defaultOpen,
    onOpenChange,
  });
  const Heading = `h${headingLevel}` as const;
  return (
    <ResponseErrorContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), props)}>
        <Heading {...domProps(controller.getTitleProps())}>{controller.getTitle()}</Heading>
        {message === undefined ? null : (
          <p {...domProps(controller.getMessageProps())}>{message}</p>
        )}
        {children ?? (
          <>
            {details === undefined ? null : <ResponseErrorDetails>{details}</ResponseErrorDetails>}
            <ResponseErrorRetry />
          </>
        )}
      </div>
    </ResponseErrorContext.Provider>
  );
}

export interface ResponseErrorRetryProps extends HTMLAttributes<HTMLButtonElement> {}

/**
 * Retry: `aria-disabled` and "Retrying" while under way. When it goes while focused (the retry
 * worked), focus moves to the closest message `article`.
 */
export function ResponseErrorRetry(props: ResponseErrorRetryProps) {
  const controller = useResponseErrorContext("ResponseErrorRetry");
  const canRetry = controller.canRetry();
  if (!canRetry) return null;
  return <RetryButton controller={controller} {...props} />;
}

function RetryButton({
  controller,
  ...props
}: ResponseErrorRetryProps & { controller: ResponseErrorController }) {
  const button = useRef<HTMLButtonElement | null>(null);
  /** The message the button sits in, and whether focus was on the button: read before it goes. */
  const held = useRef<{ article: HTMLElement | null; focused: boolean }>({
    article: null,
    focused: false,
  });
  useEffect(() => {
    const where = held.current;
    where.article = button.current?.closest("article") ?? null;
    return () => {
      const document = where.article?.ownerDocument;
      const lost = document?.activeElement == null || document.activeElement === document.body;
      if (where.focused && lost && where.article?.isConnected) where.article.focus();
    };
  }, []);
  return (
    <button
      ref={button}
      {...domProps(controller.getRetryProps(), {
        ...props,
        onFocus: (event: React.FocusEvent<HTMLButtonElement>) => {
          held.current.focused = true;
          props.onFocus?.(event);
        },
        onBlur: (event: React.FocusEvent<HTMLButtonElement>) => {
          // Focus that leaves for nowhere — the button is going — still counts as on it.
          if (event.relatedTarget !== null) held.current.focused = false;
          props.onBlur?.(event);
        },
      })}
    >
      {controller.getRetryLabel()}
    </button>
  );
}

export interface ResponseErrorDetailsProps extends HTMLAttributes<HTMLPreElement> {
  /** The details, as text. */
  children?: ReactNode;
}

/** A "Details" disclosure over the technical details, shown as text. */
export function ResponseErrorDetails({ children, ...props }: ResponseErrorDetailsProps) {
  const controller = useResponseErrorContext("ResponseErrorDetails");
  return (
    <>
      <button {...domProps(controller.getDetailsTriggerProps())}>
        {controller.getDetailsLabel()}
      </button>
      {controller.isOpen() ? (
        <pre {...domProps(controller.getDetailsProps(), props)}>{children}</pre>
      ) : null}
    </>
  );
}
