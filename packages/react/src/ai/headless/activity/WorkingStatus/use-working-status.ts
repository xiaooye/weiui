import { createWorkingStatusController, type WorkingStatusController } from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useAiControllerOptions } from "../shared";

export interface UseWorkingStatusOptions {
  /** What it is doing. @default "Working" */
  label?: string;
  /** @default true */
  active?: boolean;
  /** When the work started, in epoch milliseconds. */
  startedAt?: number;
  /** Whether the elapsed seconds show. @default false */
  showElapsed?: boolean;
  /** Milliseconds of silence after which "Still working" is said; `0`: never. @default 10000 */
  remindEvery?: number;
  /** The least time, in milliseconds, between two labels shown. @default 2000 */
  minLabelInterval?: number;
}

/**
 * Core's working status, bound to the calling component: its clock and reminders run in the page
 * while it is active, and each new label is told to Core (which spaces them out).
 */
export function useWorkingStatus(options: UseWorkingStatusOptions): WorkingStatusController {
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const [controller] = useCoreController(() =>
    createWorkingStatusController({
      ...ai,
      label: options.label,
      active: () => latest.current.active ?? true,
      startedAt: () => latest.current.startedAt,
      showElapsed: () => latest.current.showElapsed ?? false,
      remindEvery: () => latest.current.remindEvery ?? 10000,
      minLabelInterval: options.minLabelInterval,
    }),
  );
  const active = options.active ?? true;
  useEffect(() => {
    if (!active) return;
    controller.start();
    return () => controller.stop();
  }, [controller, active]);
  useEffect(() => controller.syncLabel(options.label), [controller, options.label]);
  return controller;
}
