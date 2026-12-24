"use client";
import { labelOf } from "@weiui/core";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useCollectOptions } from "../../hooks/use-listbox-items";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { domProps } from "../../utils/dom-props";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** A press outside the list and its field. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
}

export function ComboboxContent({ children, onInteractOutside, ...props }: ComboboxContentProps) {
  const { controller, options, inputRef } = useComboboxContext();
  const ref = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  // The input's own events drive the list: a press on it is not one outside.
  useOutsidePress([ref, inputRef], controller, isOpen, onInteractOutside, "release");
  // In the top layer, anchored below the field and at least as wide, where the browser can do
  // both; in the page's flow otherwise.
  useOverlayLayer(ref, isOpen, {
    anchor: inputRef,
    requireAnchor: true,
    offset: 4,
    matchWidth: true,
    onDismiss: () => controller.close(),
  });
  useCollectOptions(ref, options, "combobox", controller.syncItems);

  if (!isOpen) return null;

  return (
    // Named as the field is named, never by the text in it.
    <div ref={ref} {...domProps(controller.getContentProps(labelOf(inputRef.current)), props)}>
      {children}
    </div>
  );
}
