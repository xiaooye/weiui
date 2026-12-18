import {
  createSpeedDialController,
  type SpeedDialController,
  type SpeedDialDirection,
  type SpeedDialTriggerMode,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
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
  /** Whether it is open at first, when it holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Milliseconds it stays open after the pointer leaves it, when it opens on hover. @default 200 */
  closeDelay?: number;
}

/**
 * Core's speed dial, bound to the calling component: the component renders again when the dial
 * changes, and the controller always reads the options of the latest render.
 */
export function useSpeedDial(options: UseSpeedDialOptions = {}): SpeedDialController {
  const generatedId = useId("speed-dial");
  const latest = useLatest(options);
  const text = useLocalizedOptions("speedDial");
  const [controller] = useCoreController(() =>
    createSpeedDialController({
      ...text,
      id: options.id ?? generatedId,
      label: () => latest.current.label,
      direction: () => latest.current.direction ?? "up",
      trigger: () => latest.current.trigger ?? "click",
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      closeDelay: () => latest.current.closeDelay ?? 200,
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
