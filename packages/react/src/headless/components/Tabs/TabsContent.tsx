import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useTabsContext } from "./TabsContext";

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

/** Rendered only while its tab is selected: this layer has no stylesheet to hide a panel. */
export function TabsContent({ value, children, ...props }: TabsContentProps) {
  const { controller } = useTabsContext();
  if (!controller.isSelected(value)) return null;
  return <div {...domProps(controller.getContentProps(value), props)}>{children}</div>;
}
