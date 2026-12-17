import { createTooltipController, type TooltipController, type TooltipGroup } from "@weiui/core";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseTooltipOptions {
  /** The tooltip's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Milliseconds between hover or focus and the opening. @default 0 */
  openDelay?: number;
  /** Milliseconds between leave or blur and the closing. @default 0 */
  closeDelay?: number;
  /** Tooltips that share a group open without delay just after one of them closed. */
  group?: TooltipGroup;
}

/**
 * Core's tooltip, bound to the calling component: the component renders again when the tooltip
 * changes, and the controller always reads the options of the latest render.
 */
export function useTooltip(options: UseTooltipOptions = {}): TooltipController {
  const generatedId = useId("tooltip");
  const latest = useLatest(options);
  const [controller, state] = useCoreController(() =>
    createTooltipController({
      id: options.id ?? generatedId,
      openDelay: () => latest.current.openDelay ?? 0,
      closeDelay: () => latest.current.closeDelay ?? 0,
      group: options.group,
    }),
  );

  // A delay still running when the tooltip goes away would open or close nothing anyone sees.
  useEffect(() => () => controller.cancelPending(), [controller]);

  // While it shows, every key pressed on the page is reported: Escape hides it wherever focus is.
  useEffect(() => {
    if (!state.open) return;
    const pressed = (event: KeyboardEvent) => controller.documentKeyDown(event);
    window.addEventListener("keydown", pressed);
    return () => window.removeEventListener("keydown", pressed);
  }, [controller, state.open]);

  return controller;
}
