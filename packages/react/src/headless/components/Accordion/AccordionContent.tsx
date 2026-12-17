import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useAccordionContext, useAccordionItemContext } from "./AccordionContext";

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** Rendered only while its item is open: this layer has no stylesheet to collapse a closed panel. */
export function AccordionContent({ children, ...props }: AccordionContentProps) {
  const { controller } = useAccordionContext();
  const item = useAccordionItemContext();

  if (!controller.isExpanded(item.value)) return null;

  return (
    <div {...domProps(controller.getContentProps(item.value), props)}>
      <div>{children}</div>
    </div>
  );
}
