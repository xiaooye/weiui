import { createToasterController, type ToasterController, type ToastPosition } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseToasterOptions {
  /** The corner of the viewport the toasts stack in. @default "bottom-right" */
  position?: ToastPosition;
}

/**
 * Core's toaster over the page's queue (`toast()` writes to it), bound to the calling component:
 * it renders again when the queue changes or the stack spreads out or gathers, and the controller
 * always reads the position of the latest render.
 */
export function useToaster(options: UseToasterOptions = {}): ToasterController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("toast");
  const [controller] = useCoreController(() =>
    createToasterController({ ...text, position: () => latest.current.position ?? "bottom-right" }),
  );
  return controller;
}
