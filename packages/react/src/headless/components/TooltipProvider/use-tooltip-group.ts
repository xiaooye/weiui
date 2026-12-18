import { createTooltipGroupController, type TooltipGroupController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseTooltipGroupOptions {
  /** Milliseconds a tooltip of the group waits before it opens, where it gives none. @default 700 */
  openDelay?: number;
  /** Milliseconds after the last tooltip closed in which the next opens at once. @default 300 */
  skipDelayDuration?: number;
}

/**
 * Core's tooltip group, bound to the calling component (a tooltip provider): every tooltip given
 * it shares its open delay and its warm-up, and the controller reads the latest render's options.
 */
export function useTooltipGroup(options: UseTooltipGroupOptions = {}): TooltipGroupController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createTooltipGroupController({
      openDelay: () => latest.current.openDelay ?? 700,
      skipDelayDuration: () => latest.current.skipDelayDuration ?? 300,
    }),
  );
  return controller;
}
