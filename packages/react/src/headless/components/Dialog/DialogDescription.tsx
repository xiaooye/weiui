import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useDialogContext } from "./DialogContext";

export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function DialogDescription({ children, ...props }: DialogDescriptionProps) {
  const { controller } = useDialogContext();
  return <p {...domProps(controller.getDescriptionProps(), props)}>{children}</p>;
}
