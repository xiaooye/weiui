"use client";
import { type HTMLAttributes, type ReactNode, useMemo, useRef } from "react";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { domProps } from "../../utils/dom-props";
import { mergeRefs } from "../../utils/merge-refs";
import { usePopoverContext } from "./PopoverContext";
import { usePopoverFocus } from "./use-popover";

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function PopoverContent({ children, ...props }: PopoverContentProps) {
  const { controller, refs, floatingStyles } = usePopoverContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDivElement>(null);
  const setRefs = useMemo(
    () => mergeRefs<HTMLDivElement>(contentRef, refs.setFloating),
    [refs.setFloating],
  );

  useFocusTrap(contentRef, isOpen && controller.isModal());
  // Core decides what a press outside does; only the page can tell what is outside.
  useOutsidePress(contentRef, controller, isOpen);
  usePopoverFocus(contentRef, isOpen);

  if (!isOpen) return null;

  return (
    <div
      ref={setRefs}
      {...domProps(controller.getContentProps(), { style: floatingStyles, ...props })}
    >
      {children}
    </div>
  );
}
