import {
  createToastController,
  createToasterController,
  type ToastController,
  type ToasterController,
  type ToastPosition,
} from "@weiui/core";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

/**
 * Core's toaster, bound to the calling component: it renders again when the stack spreads out or
 * gathers, and the controller always reads the position of the latest render.
 */
export function useToaster(position: ToastPosition = "bottom-right"): ToasterController {
  const latest = useLatest(position);
  const [controller] = useCoreController(() =>
    createToasterController({ position: () => latest.current }),
  );
  return controller;
}

export interface UseToastOptions {
  /** How long the toast stays once shown, in milliseconds; 0 or less stays until dismissed. */
  duration: number;
  /** The toast asks to go: its time ran out, it was swiped away, closed, or its action taken. */
  onDismiss: () => void;
  /** Whether it interrupts, as an `alert`: an error or a warning. Otherwise a polite `status`. */
  urgent?: boolean;
}

/** Whether the reader asked for less motion. Read when a swipe starts, never during render. */
function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

/**
 * Core's toast, bound to the calling component. The toast's timer runs while it is on the page:
 * it starts when the toast is shown, again with a new duration, and stops when it goes.
 */
export function useToast(options: UseToastOptions): ToastController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createToastController({
      duration: () => latest.current.duration,
      onDismiss: () => latest.current.onDismiss(),
      reducedMotion: prefersReducedMotion,
      urgent: () => latest.current.urgent ?? false,
    }),
  );
  const { duration } = options;
  useEffect(() => {
    // A new duration (a loading toast that settled, say) starts the timer afresh.
    controller.start(duration);
    return () => controller.stop();
  }, [controller, duration]);
  return controller;
}
