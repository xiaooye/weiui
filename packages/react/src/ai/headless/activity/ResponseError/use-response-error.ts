import { createResponseErrorController, type ResponseErrorController } from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseResponseErrorOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** @default "Something went wrong" */
  title?: string;
  message?: string;
  /** Technical details, shown as text behind a disclosure. */
  details?: string;
  /** Whether Retry is offered. @default true */
  retryable?: boolean;
  /** Whether a retry is under way. @default false */
  retrying?: boolean;
  onRetry?: () => void;
  /** Whether it announces itself, assertively, when it appears. @default false */
  announce?: boolean;
  /** Whether the details show, when the owner holds it. */
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Core's response error, bound to the calling component; it announces once mounted, when asked. */
export function useResponseError(options: UseResponseErrorOptions): ResponseErrorController {
  const generatedId = useId("response-error");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  useOwnerHeldDiagnostics("ResponseError", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createResponseErrorController({
      ...ai,
      id: options.id ?? generatedId,
      title: () => latest.current.title,
      message: () => latest.current.message,
      details: () => latest.current.details,
      retryable: () => latest.current.retryable ?? true,
      retrying: () => latest.current.retrying ?? false,
      onRetry: options.onRetry === undefined ? undefined : () => latest.current.onRetry?.(),
      announce: () => latest.current.announce ?? false,
      open: () => latest.current.open,
      defaultOpen: options.defaultOpen,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      closedContent: "unmounted",
    }),
  );
  useEffect(() => controller.appear(), [controller]);
  const retrying = options.retrying ?? false;
  useEffect(() => controller.syncRetrying(retrying), [controller, retrying]);
  return controller;
}
