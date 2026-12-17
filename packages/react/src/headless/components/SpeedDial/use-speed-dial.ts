import {
  createSpeedDialController,
  type SpeedDialController,
  type SpeedDialDirection,
  type SpeedDialTriggerMode,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseSpeedDialOptions {
  /** The dial's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The accessible name of the dial and of its menu. @default "Speed dial" */
  label?: string;
  /** The side the actions fly out to. @default "up" */
  direction?: SpeedDialDirection;
  /** Whether it opens on a click of its trigger or on hover. @default "click" */
  trigger?: SpeedDialTriggerMode;
}

/**
 * Core's speed dial, bound to the calling component: the component renders again when the dial
 * changes, and the controller always reads the options of the latest render.
 */
export function useSpeedDial(options: UseSpeedDialOptions = {}): SpeedDialController {
  const generatedId = useId("speed-dial");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createSpeedDialController({
      id: options.id ?? generatedId,
      label: () => latest.current.label ?? "Speed dial",
      direction: () => latest.current.direction ?? "up",
      trigger: () => latest.current.trigger ?? "click",
    }),
  );
  // A hover close still waiting when the dial goes away would close nothing anyone sees.
  useEffect(() => () => controller.cancelPending(), [controller]);
  return controller;
}

/**
 * Reports the menu to Core each time it shows, once it is on the page, so that focus can enter
 * it when the keyboard opened the dial.
 */
export function useMenuShown(
  menuRef: RefObject<HTMLElement | null>,
  controller: SpeedDialController,
  open: boolean,
): void {
  useEffect(() => {
    if (open && menuRef.current) controller.menuShown(menuRef.current);
  }, [menuRef, controller, open]);
}
