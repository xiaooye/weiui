import { type AlertController, type AlertVariant, createAlertController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseAlertOptions {
  /** The intent: how severe the message is. @default "info" */
  color?: AlertVariant;
  /** Called when the reader closes the alert. */
  onDismiss?: () => void;
}

/**
 * Core's alert, bound to the calling component: it renders again when the alert is dismissed, and
 * the controller always reads the options of the latest render.
 */
export function useAlert(options: UseAlertOptions): AlertController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("alert");
  const [controller] = useCoreController(() =>
    createAlertController({
      ...text,
      color: () => latest.current.color ?? "info",
      onDismiss: () => latest.current.onDismiss?.(),
    }),
  );
  return controller;
}
