// Generated from packages/core/src/blueprint/components/tabs.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 4accb47f88440cb9
"use client";
import type { TabsActivationMode, TabsController, TabsOrientation } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useTabs } from "../../headless/components/Tabs/use-tabs";
import { useAccessibleNameRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Tabs gives its parts: a new object each render, so that each reads the controller afresh. */
const TabsContext = /* @__PURE__ */ createContext<{
  readonly controller: TabsController;
  readonly attrAriaDescribedby: string | undefined;
  readonly attrAriaLabel: string | undefined;
  readonly attrAriaLabelledby: string | undefined;
} | null>(null);

export interface TabsProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "activationMode"
    | "asChild"
    | "children"
    | "defaultValue"
    | "loop"
    | "onValueChange"
    | "orientation"
    | "value"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  orientation?: TabsOrientation;
  /** Whether the arrow keys wrap from the last tab to the first and back. */
  loop?: boolean;
  activationMode?: TabsActivationMode;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Its content, or a function of what it gives its content. */
  children?: ReactNode | ((scope: { value: string }) => ReactNode);
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Tabs = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TabsProps>(function Tabs(
    {
      value,
      defaultValue,
      orientation = "horizontal",
      loop = true,
      activationMode = "automatic",
      onValueChange,
      asChild = false,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useTabs({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      orientation,
      loop,
      activationMode,
    });
    const content =
      typeof children === "function"
        ? children({ value: value ?? controller.getState().value })
        : children;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className: cn("wui-tabs", className),
    } as const;
    return (
      <TabsContext.Provider
        value={{ controller, attrAriaDescribedby, attrAriaLabel, attrAriaLabelledby }}
      >
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {content}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {content}
          </div>
        )}
      </TabsContext.Provider>
    );
  }),
  { displayName: "Tabs" },
);

/** The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs. */
export interface TabsListProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** TabsTrigger parts forming the tab list. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs. */
export const TabsList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
    {
      asChild = false,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(TabsContext), "Tabs", "TabsList");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps(), {
        "aria-label": attrAriaLabel ?? root.attrAriaLabel,
        "aria-labelledby":
          attrAriaLabelledby ?? (attrAriaLabel != null ? undefined : root.attrAriaLabelledby),
        "aria-describedby": attrAriaDescribedby ?? root.attrAriaDescribedby,
        ...rest,
      }),
      className: cn("wui-tabs__list", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "TabsList" },
);

export interface TabsTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children" | "disabled" | "value"> {
  /** The value of the tab, unique in its tabs. */
  value: string;
  /** @remarks Prevents the tab from receiving focus or being activated. */
  disabled?: boolean;
  /** Visible label of this tab. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const TabsTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
    { value, disabled = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TabsContext), "Tabs", "TabsTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("TabsTrigger", asChild, ref);
    useUniqueValue(controller, "Tabs", "TabsTrigger", value);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getTriggerProps(value, disabled),
        rest,
      ),
      className: cn("wui-tabs__trigger", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {children}
      </button>
    );
  }),
  { displayName: "TabsTrigger" },
);

export interface TabsContentProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "value"> {
  /** The value of the tab whose panel it is. */
  value: string;
  /** Panel content associated with the tab. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const TabsContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
    { value, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TabsContext), "Tabs", "TabsContent");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(value), rest),
      className: cn("wui-tabs__content", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "TabsContent" },
);
