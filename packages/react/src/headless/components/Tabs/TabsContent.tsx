import type { HTMLAttributes, ReactNode } from "react";
import { useTabsContext } from "./TabsContext";

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

export function TabsContent({ value, children, ...props }: TabsContentProps) {
  const { activeValue, baseId } = useTabsContext();
  const isActive = activeValue === value;
  if (!isActive) return null;
  return (
    <div
      role="tabpanel"
      id={`${baseId}-content-${value}`}
      aria-labelledby={`${baseId}-trigger-${value}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
      tabIndex={0}
      {...props}
      data-wui-component="tabs"
      data-part="content"
      data-state="active"
      data-selected=""
    >
      {children}
    </div>
  );
}
