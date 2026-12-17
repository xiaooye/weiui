"use client";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { domProps } from "../../utils/dom-props";
import { useOutsidePress } from "../Dialog/use-dialog";
import { useCollectOptions } from "../Select/use-listbox-items";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function ComboboxContent({ children, ...props }: ComboboxContentProps) {
  const { controller, options } = useComboboxContext();
  const ref = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  useOutsidePress(ref, controller, isOpen);
  useCollectOptions(ref, options, "combobox", controller.syncItems);

  if (!isOpen) return null;

  return (
    <div ref={ref} {...domProps(controller.getContentProps(), props)}>
      {children}
    </div>
  );
}
