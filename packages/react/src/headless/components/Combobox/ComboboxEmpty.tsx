import type { ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxEmptyProps {
  children: ReactNode;
}

export function ComboboxEmpty({ children }: ComboboxEmptyProps) {
  const { controller } = useComboboxContext();
  return <div {...domProps(controller.getEmptyProps())}>{children}</div>;
}
