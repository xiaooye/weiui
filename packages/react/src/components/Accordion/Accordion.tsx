// Generated from packages/core/src/blueprint/components/accordion.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated fcd0262e8d18075a
"use client";
import type { AccordionController, AccordionType } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useAccordion } from "../../headless/components/Accordion/use-accordion";
import { useAccessibleNameRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { useSync } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Accordion gives its parts: a new object each render, so that each reads the controller afresh. */
const AccordionContext = /* @__PURE__ */ createContext<{
  readonly controller: AccordionController;
} | null>(null);

/** What AccordionItem gives the parts inside it. */
const AccordionItemContext = /* @__PURE__ */ createContext<{
  readonly value: string;
  readonly disabled: boolean;
} | null>(null);

export interface AccordionProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "defaultValue" | "onValueChange" | "type" | "value"
  > {
  /** How many items may be open at once. */
  type?: AccordionType;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: readonly string[];
  /** The value at first, while it holds its own state. */
  defaultValue?: readonly string[];
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string[]) => void;
  /** Its content, or a function of what it gives its content. */
  children?: ReactNode | ((scope: { value: readonly string[] }) => ReactNode);
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Accordion = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AccordionProps>(function Accordion(
    {
      type = "single",
      value,
      defaultValue,
      onValueChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useAccordion({
      id: rest.id,
      type,
      value,
      defaultValue,
      onValueChange,
      closedContent: "inert",
    });
    const content =
      typeof children === "function"
        ? children({ value: value ?? [...controller.getState().expanded] })
        : children;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className: cn("wui-accordion", className),
    } as const;
    return (
      <AccordionContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {content}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {content}
          </div>
        )}
      </AccordionContext.Provider>
    );
  }),
  { displayName: "Accordion" },
);

export interface AccordionItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "disabled" | "open" | "value"
  > {
  /** The item's value, unique in its accordion. */
  value: string;
  /** Out of reach: its header is disabled, and the arrow keys pass over it. */
  disabled?: boolean;
  /**
   * Opens or closes the item as it is given or changes, as a press on its header would: the
   * accordion's value follows, and its owner hears of it.
   */
  open?: boolean;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: { open: ReturnType<AccordionController["isExpanded"]> }) => ReactNode);
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const AccordionItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
    { value, disabled = false, open, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AccordionContext), "Accordion", "AccordionItem");
    const controller = root.controller;
    useSync([value, open], () => controller.setItemOpen(value, open));
    const content =
      typeof children === "function" ? children({ open: controller.isExpanded(value) }) : children;
    useUniqueValue(controller, "Accordion", "AccordionItem", value);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemProps(value, disabled), rest),
      className: cn("wui-accordion__item", className),
    } as const;
    return (
      <AccordionItemContext.Provider value={{ value, disabled }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {content}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {content}
          </div>
        )}
      </AccordionItemContext.Provider>
    );
  }),
  { displayName: "AccordionItem" },
);

export interface AccordionTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children" | "disabled" | "headingLevel"> {
  /** Overrides the item's own `disabled`. */
  disabled?: boolean;
  /** The level of the heading around the header's button. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Label of the accordion heading button, including optional decorative content. */
  children?: ReactNode;
}

export const AccordionTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, AccordionTriggerProps>(function AccordionTrigger(
    { disabled, headingLevel = 3, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AccordionContext), "Accordion", "AccordionTrigger");
    const controller = root.controller;
    const accordionItem = requireRoot(
      useContext(AccordionItemContext),
      "AccordionItem",
      "AccordionTrigger",
    );
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("AccordionTrigger", false, ref);
    const Tag = `h${headingLevel}` as const;
    return (
      <Tag>
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(
            controller.getTriggerProps(accordionItem.value, disabled ?? accordionItem.disabled),
            rest,
          )}
          className={cn("wui-accordion__trigger", className)}
        >
          {children}
          <span aria-hidden="true" className="wui-accordion__icon">
            {"▾"}
          </span>
        </button>
      </Tag>
    );
  }),
  { displayName: "AccordionTrigger" },
);

export interface AccordionContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Body of the accordion panel, shown when its item is expanded. */
  children?: ReactNode;
}

export const AccordionContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AccordionContentProps>(function AccordionContent(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AccordionContext), "Accordion", "AccordionContent");
    const controller = root.controller;
    const accordionItem = requireRoot(
      useContext(AccordionItemContext),
      "AccordionItem",
      "AccordionContent",
    );
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getContentProps(accordionItem.value),
          rest,
        )}
        className={cn("wui-accordion__content", className)}
      >
        <div className="wui-accordion__content-inner">{children}</div>
      </div>
    );
  }),
  { displayName: "AccordionContent" },
);
