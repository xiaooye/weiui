import { type AppShellNoticeController, createAppShellNoticeController } from "@weiui/core";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseAppShellNoticeOptions {
  /** Whether it says something. @default false */
  open?: boolean;
  /** What it says. */
  label?: string;
  /** What can be done about it, as a button after the words: "Undo". */
  action?: string;
  /** Has a screen reader say it at once, over what it is reading: something was not saved. @default false */
  urgent?: boolean;
  /**
   * What floats over the page at that edge, such as a small window that goes on playing: the line
   * stands above one it would cover.
   */
  above?: readonly Element[];
  /** Called when its button is pressed. */
  onAction?: () => void;
  /**
   * Called with `true` as a pointer or focus comes onto it, and with `false` once neither is on it,
   * or it has closed: the time it is given stands still in between.
   */
  onHold?: (held: boolean) => void;
}

/**
 * Core's notice of an application shell, bound to the calling component: it lets go of the shell,
 * and of who holds it, as that one unmounts. Call its `update` after each render, with its elements
 * and the shell around it.
 */
export function useAppShellNotice(
  options: UseAppShellNoticeOptions = {},
): AppShellNoticeController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createAppShellNoticeController({
      open: () => latest.current.open ?? false,
      label: () => latest.current.label,
      action: () => latest.current.action,
      urgent: () => latest.current.urgent ?? false,
      above: () => latest.current.above,
      onAction: () => latest.current.onAction?.(),
      onHold: (held) => latest.current.onHold?.(held),
    }),
  );
  useEffect(() => () => controller.release(), [controller]);
  return controller;
}
