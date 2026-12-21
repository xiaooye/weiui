"use client";
import type { TooltipController } from "@weiui/core";
import {
  cloneElement,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
  useMemo,
} from "react";
import { useTooltipTriggerRef } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { mergeRefs } from "../../utils/merge-refs";

/** What a trigger child is given and keeps: its own props and its own ref. */
type TriggerChildProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

export interface TooltipTriggerElementProps {
  /** The tooltip whose trigger this is. */
  controller: TooltipController;
  /** Where the positioning layer is told which element the tooltip points at. */
  setReference: (node: HTMLElement | null) => void;
  /** A single element to take on the trigger's props, or content to wrap in a span. */
  children: ReactNode;
}

/**
 * The tooltip's trigger: the single element given, which takes on the tooltip's props on top of
 * its own, or else a span around what was given.
 */
export function TooltipTriggerElement({
  controller,
  setReference,
  children,
}: TooltipTriggerElementProps) {
  const child = isValidElement<TriggerChildProps>(children) ? children : null;
  // The child's own ref keeps working: the positioning layer gets the element as well.
  const childRef = child?.props.ref;
  const setRef = useMemo(
    () => mergeRefs<HTMLElement>(setReference, childRef),
    [setReference, childRef],
  );
  const checkedRef = useTooltipTriggerRef<HTMLElement>(setRef);

  if (child) {
    // The child's own describing IDs are kept: Core adds the tooltip's to them while it shows.
    const { "aria-describedby": describedBy, ...own } = child.props;
    return cloneElement(child, {
      ...domProps(controller.getTriggerProps({ describedBy }), own),
      ref: checkedRef,
    });
  }

  // The span hears what happens to its content: the pointer entering it, focus within it.
  return (
    <span ref={checkedRef} {...domProps(controller.getTriggerProps())}>
      {children}
    </span>
  );
}
