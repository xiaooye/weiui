"use client";
import type { ReactNode } from "react";
import type { UseDisclosureProps } from "../../hooks/use-disclosure";
import { DialogContext } from "./DialogContext";
import { useDialog } from "./use-dialog";

export interface DialogProps extends UseDisclosureProps {
  children: ReactNode;
}

export function Dialog({ children, ...disclosureProps }: DialogProps) {
  const controller = useDialog(disclosureProps);
  return <DialogContext.Provider value={{ controller }}>{children}</DialogContext.Provider>;
}
