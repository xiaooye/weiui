import {
  createUsageMeterController,
  type UsageMeterController,
  type UsageThresholds,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseUsageMeterOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  used: number;
  max: number;
  /** @default "Context used" */
  label?: string;
  /** @default { warn: 0.8, critical: 0.95 } */
  thresholds?: UsageThresholds;
  /** What assistive technology reads for the value. @default "{used} of {max} tokens used, {percent}" */
  valueText?: string;
  /** Whether the visible value is short ("12K / 200K"). @default true */
  compact?: boolean;
}

/** Core's usage meter, bound to the calling component: new numbers are told to Core. */
export function useUsageMeter(options: UseUsageMeterOptions): UsageMeterController {
  const generatedId = useId("usage-meter");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const [controller] = useCoreController(() =>
    createUsageMeterController({
      ...ai,
      id: options.id ?? generatedId,
      used: () => latest.current.used,
      max: () => latest.current.max,
      label: () => latest.current.label,
      thresholds: () => latest.current.thresholds ?? { warn: 0.8, critical: 0.95 },
      valueText: () => latest.current.valueText,
      compact: () => latest.current.compact ?? true,
    }),
  );
  useEffect(
    () => controller.syncUsage(options.used, options.max),
    [controller, options.used, options.max],
  );
  return controller;
}
