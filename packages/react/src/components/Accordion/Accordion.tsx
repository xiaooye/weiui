"use client";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import {
  AccordionContext,
  AccordionItemContext,
  useAccordionContext,
  useAccordionItemContext,
} from "../../headless/components/Accordion/AccordionContext";
import { useAccordion } from "../../headless/components/Accordion/use-accordion";
import { useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface AccordionProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Expansion mode — only one item at a time or many. @default "single" */
  type?: "single" | "multiple";
  /** Initial expanded item values for uncontrolled mode. @default [] */
  defaultExpanded?: string[];
  /** Controlled expanded values. When provided, `defaultExpanded` is ignored. */
  value?: string[];
  /** Called with the new expanded-values array whenever an item toggles. */
  onValueChange?: (value: string[]) => void;
}

export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(
  (
    { type = "single", defaultExpanded = [], value, onValueChange, className, children, ...props },
    ref,
  ) => {
    // The panels stay rendered and `inert` while closed: the stylesheet collapses them, animated.
    const controller = useAccordion({
      id: props.id,
      type,
      defaultValue: defaultExpanded,
      value,
      onValueChange,
      closedContent: "inert",
    });

    return (
      <AccordionContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps(controller.getRootProps(), props)}
          className={cn("wui-accordion", className)}
        >
          {children}
        </div>
      </AccordionContext.Provider>
    );
  },
);
Accordion.displayName = "Accordion";

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Unique value identifying this item — reported to Accordion onValueChange. */
  value: string;
  /** Item content — typically AccordionTrigger and AccordionContent. */
  children: ReactNode;
  /** When true, disables the item — trigger is disabled and keyboard nav skips it. */
  disabled?: boolean;
}

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ value, disabled = false, className, children, ...props }, ref) => {
    const { controller } = useAccordionContext();
    useUniqueValue(controller, "Accordion", "AccordionItem", value);
    return (
      <AccordionItemContext.Provider value={{ value, disabled }}>
        <div
          ref={ref}
          {...domProps(controller.getItemProps(value, disabled), props)}
          className={cn("wui-accordion__item", className)}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  },
);
AccordionItem.displayName = "AccordionItem";

export interface AccordionTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  /** Optional override of item-level `disabled`. */
  disabled?: boolean;
  /** The level of the heading that wraps the trigger, as the accordion pattern asks. @default 3 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

export const AccordionTrigger = forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  ({ className, children, disabled: disabledProp, headingLevel = 3, ...props }, ref) => {
    const { controller } = useAccordionContext();
    const item = useAccordionItemContext();
    const disabled = disabledProp ?? item.disabled;
    const Heading = `h${headingLevel}` as const;

    return (
      <Heading>
        <button
          ref={ref}
          {...domProps(controller.getTriggerProps(item.value, disabled), props)}
          className={cn("wui-accordion__trigger", className)}
        >
          {children}
          <span className="wui-accordion__icon" aria-hidden="true">
            {"▾"}
          </span>
        </button>
      </Heading>
    );
  },
);
AccordionTrigger.displayName = "AccordionTrigger";

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {}

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ className, children, ...props }, ref) => {
    const { controller } = useAccordionContext();
    const item = useAccordionItemContext();

    return (
      <div
        ref={ref}
        {...domProps(controller.getContentProps(item.value), props)}
        className={cn("wui-accordion__content", className)}
      >
        <div className="wui-accordion__content-inner">{children}</div>
      </div>
    );
  },
);
AccordionContent.displayName = "AccordionContent";
