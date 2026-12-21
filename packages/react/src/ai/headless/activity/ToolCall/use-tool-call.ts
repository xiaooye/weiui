import {
  createToolCallController,
  formatValue as defaultFormat,
  type ToolCallController,
  type ToolCallStatus,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseToolCallOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The tool's machine name. */
  name: string;
  /** Its human name, shown instead of `name`. */
  title?: string;
  status: ToolCallStatus;
  /** The arguments: untrusted, shown as text. */
  input?: unknown;
  /** A one-line summary of `input`; derived from it when absent. */
  inputSummary?: string;
  /** The result: untrusted, shown as text. */
  output?: unknown;
  /** What went wrong, for a failed call. */
  error?: string;
  /** Whether input and output show, when the owner holds it. */
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Characters of input or output shown before "Show all". @default 20000 */
  maxChars?: number;
  /** How a value becomes text. @default strings as they are, anything else as indented JSON */
  formatValue?: (value: unknown) => string;
}

/**
 * Core's tool call, bound to the calling component: it renders again when the call changes, reads
 * the latest props, and tells Core each new status (a failure is announced once).
 */
export function useToolCall(options: UseToolCallOptions): ToolCallController {
  const generatedId = useId("tool-call");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  useOwnerHeldDiagnostics("ToolCall", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createToolCallController({
      ...ai,
      id: options.id ?? generatedId,
      name: () => latest.current.name,
      title: () => latest.current.title,
      status: () => latest.current.status,
      input: () => latest.current.input,
      inputSummary: () => latest.current.inputSummary,
      output: () => latest.current.output,
      error: () => latest.current.error,
      open: () => latest.current.open,
      defaultOpen: options.defaultOpen,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      maxChars: () => latest.current.maxChars ?? 20000,
      formatValue: (value) => (latest.current.formatValue ?? defaultFormat)(value),
      // React renders closed content not at all.
      closedContent: "unmounted",
    }),
  );
  useEffect(() => controller.syncStatus(options.status), [controller, options.status]);
  return controller;
}
