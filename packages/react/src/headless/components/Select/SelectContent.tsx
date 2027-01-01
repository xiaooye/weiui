"use client";
import { labelOf } from "@weiui/core";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useCollectOptions } from "../../hooks/use-listbox-items";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { useReturnFocus } from "../../hooks/use-return-focus";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {
  /** SelectItem choices and other content displayed within the open popup. */
  children: ReactNode;
  /** A press outside the list and its trigger. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
}

export function SelectContent({ children, onInteractOutside, ...props }: SelectContentProps) {
  const { controller, options, triggerRef } = useSelectContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  // The trigger's own click toggles the list: a press on it is not one outside.
  useOutsidePress([contentRef, triggerRef], controller, isOpen, onInteractOutside, "release");
  // In the top layer, anchored below the trigger and at least as wide, where the browser can do
  // both; in the page's flow otherwise.
  useOverlayLayer(contentRef, isOpen, {
    anchor: triggerRef,
    requireAnchor: true,
    offset: 4,
    matchWidth: true,
    onDismiss: () => controller.close(),
  });
  useReturnFocus(isOpen, contentRef, triggerRef);
  useCollectOptions(contentRef, options, "select", controller.syncItems);

  // Focus stays on the trigger as the list opens (the APG combobox pattern): the trigger takes the
  // keys and points at the highlighted option with `aria-activedescendant`.

  if (!isOpen) return null;

  return (
    <div
      ref={contentRef}
      tabIndex={-1}
      // Named as the trigger is named, never by the trigger's value.
      {...domProps(controller.getContentProps(labelOf(triggerRef.current)), props)}
    >
      {children}
    </div>
  );
}
