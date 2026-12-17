import type { HTMLAttributes, ReactNode } from "react";
import { useAccordionItemContext } from "./AccordionContext";

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function AccordionContent({ children, ...props }: AccordionContentProps) {
  const { isExpanded, contentId, triggerId } = useAccordionItemContext();

  if (!isExpanded) return null;

  return (
    // biome-ignore lint/a11y/useSemanticElements: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    <div
      id={contentId}
      role="region"
      aria-labelledby={triggerId}
      {...props}
      data-wui-component="accordion"
      data-part="content"
      data-state="open"
    >
      <div>{children}</div>
    </div>
  );
}
