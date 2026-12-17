"use client";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { useTooltipContext } from "./TooltipContext";

export interface TooltipTriggerProps {
  children: ReactNode;
}

export function TooltipTrigger({ children }: TooltipTriggerProps) {
  const { open, close, isOpen, tooltipId, refs } = useTooltipContext();
  const semantic = {
    "data-wui-component": "tooltip",
    "data-part": "trigger",
    "data-state": isOpen ? "open" : "closed",
  } as const;

  if (isValidElement(children)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // biome-ignore lint/suspicious/noExplicitAny: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    return cloneElement(children as React.ReactElement<any>, {
      ref: refs.setReference,
      onMouseEnter: open,
      onMouseLeave: close,
      onFocus: open,
      onBlur: close,
      "aria-describedby": isOpen ? tooltipId : undefined,
      ...semantic,
    });
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    <span
      ref={refs.setReference as React.Ref<HTMLSpanElement>}
      onMouseEnter={open}
      onMouseLeave={close}
      onFocus={open}
      onBlur={close}
      aria-describedby={isOpen ? tooltipId : undefined}
      {...semantic}
    >
      {children}
    </span>
  );
}
