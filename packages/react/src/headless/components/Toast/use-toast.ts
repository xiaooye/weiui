import { createToastController, type ToastController } from "@weiui/core";
import { readEnvironment } from "@weiui/core/environment";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseToastOptions {
  /** How long the toast stays once shown, in milliseconds; 0 or less stays until dismissed. */
  duration: number;
  /** The toast asks to go: its time ran out, it was swiped away, closed, or its action taken. */
  onDismiss: () => void;
  /** Whether it interrupts, as an `alert`: an error or a warning. Otherwise a polite `status`. */
  urgent?: boolean;
}

/** Whether the reader asked for less motion. Read when a swipe starts, never during render. */
const prefersReducedMotion = () => readEnvironment("reducedMotion");

/**
 * Core's toast, bound to the calling component. The toast's timer runs while it is on the page:
 * it starts when the toast is shown, again with a new duration, and stops when it goes.
 */
export function useToast(options: UseToastOptions): ToastController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("toast");
  const [controller] = useCoreController(() =>
    createToastController({
      ...text,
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
