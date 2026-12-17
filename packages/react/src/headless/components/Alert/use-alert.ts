import { type AlertController, type AlertVariant, createAlertController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseAlertOptions {
  variant?: AlertVariant;
  /** Called when the reader closes the alert. */
  onDismiss?: () => void;
}

/**
 * Core's alert, bound to the calling component: it renders again when the alert is dismissed, and
 * the controller always reads the options of the latest render.
 */
export function useAlert(options: UseAlertOptions): AlertController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createAlertController({
      variant: () => latest.current.variant ?? "info",
      onDismiss: () => latest.current.onDismiss?.(),
    }),
  );
  return controller;
}
