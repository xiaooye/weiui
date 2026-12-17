"use client";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useCollectOptions } from "../../hooks/use-listbox-items";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { domProps } from "../../utils/dom-props";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function ComboboxContent({ children, ...props }: ComboboxContentProps) {
  const { controller, options, inputRef } = useComboboxContext();
  const ref = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  // The input's own events drive the list: a press on it is not one outside.
  useOutsidePress([ref, inputRef], controller, isOpen);
  useCollectOptions(ref, options, "combobox", controller.syncItems);

  if (!isOpen) return null;

  return (
    <div ref={ref} {...domProps(controller.getContentProps(), props)}>
      {children}
    </div>
  );
}
