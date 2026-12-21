import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useDialogContext } from "./DialogContext";

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
}

export function DialogTitle({ children, ...props }: DialogTitleProps) {
  const { controller } = useDialogContext();
  return <h2 {...domProps(controller.getTitleProps(), props)}>{children}</h2>;
}
