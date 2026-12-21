import { createReasoningController, type ReasoningController } from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseReasoningOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Whether the model is still thinking. @default false */
  streaming?: boolean;
  /** When it started, in epoch milliseconds (`ReasoningPart.startedAt`). */
  startedAt?: number;
  /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
  duration?: number;
  /** Whether the provider withheld some of it. @default false */
  redacted?: boolean;
  /** Whether the reasoning shows, when the owner holds it. */
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Core's reasoning disclosure, bound to the calling component; its elapsed count ticks while it
 * streams, in the page only.
 */
export function useReasoning(options: UseReasoningOptions): ReasoningController {
  const generatedId = useId("reasoning");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  useOwnerHeldDiagnostics("Reasoning", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createReasoningController({
      ...ai,
      id: options.id ?? generatedId,
      streaming: () => latest.current.streaming ?? false,
      startedAt: () => latest.current.startedAt,
      duration: () => latest.current.duration,
      redacted: () => latest.current.redacted ?? false,
      open: () => latest.current.open,
      defaultOpen: options.defaultOpen,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      closedContent: "unmounted",
    }),
  );
  const streaming = options.streaming ?? false;
  useEffect(() => {
    if (!streaming) return;
    controller.start();
    return () => controller.stop();
  }, [controller, streaming]);
  return controller;
}
