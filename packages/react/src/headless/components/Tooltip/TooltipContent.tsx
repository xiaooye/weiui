"use client";
import { type HTMLAttributes, type ReactNode, useMemo, useRef } from "react";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { domProps } from "../../utils/dom-props";
import { mergeRefs } from "../../utils/merge-refs";
import { useTooltipContext } from "./TooltipContext";

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function TooltipContent({ children, ...props }: TooltipContentProps) {
  const { controller, refs, floatingStyles } = useTooltipContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDivElement | null>(null);
  // In the top layer, anchored above the trigger, where the browser can; placed by Floating UI
  // where it cannot.
  const { anchored } = useOverlayLayer(contentRef, isOpen, {
    anchor: () => refs.reference.current as Element | null,
    side: "top",
    align: "center",
  });
  const setRefs = useMemo(
    () => mergeRefs<HTMLDivElement>(contentRef, anchored ? undefined : refs.setFloating),
    [refs.setFloating, anchored],
  );

  if (!isOpen) return null;

  return (
    <div
      ref={setRefs}
      {...domProps(controller.getContentProps(), {
        style: anchored ? undefined : floatingStyles,
        ...props,
      })}
    >
      {children}
    </div>
  );
}
