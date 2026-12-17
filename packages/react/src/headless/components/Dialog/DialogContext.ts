import type { DialogController } from "@weiui/core";
import { createContext, useContext } from "react";

/**
 * A new object on every render of the dialog, so that every part under it renders again and reads
 * the controller afresh.
 */
export interface DialogContextValue {
  controller: DialogController;
}

export const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialogContext(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("Dialog compound components must be used within <Dialog>");
  return ctx;
}
