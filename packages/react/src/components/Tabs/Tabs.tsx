// Generated from packages/core/src/blueprint/components/tabs.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 50a534c91639c3fd
"use client";
import {
  keepTabInView,
  type TabsActivationMode,
  type TabsController,
  type TabsOrientation,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useTabs } from "../../headless/components/Tabs/use-tabs";
import { useAccessibleNameRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Tabs gives its parts: a new object each render, so that each reads the controller afresh. */
const TabsContext = /* @__PURE__ */ createContext<{
  readonly controller: TabsController;
  readonly variant: "segmented" | "plain";
  readonly attrAriaDescribedby: string | undefined;
  readonly attrAriaLabel: string | undefined;
  readonly attrAriaLabelledby: string | undefined;
} | null>(null);

/** The classes of Tabs's variants, by prop and value. */
const tabsVariants = { variant: { segmented: "", plain: "wui-tabs--plain" } } as const;

/** The classes of TabsList's variants, by prop and value. */
const tabsListVariants = { overflow: { wrap: "", scroll: "wui-tabs__list--scroll" } } as const;

export interface TabsProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "activationMode"
    | "asChild"
    | "children"
    | "defaultValue"
    | "detached"
    | "loop"
    | "onValueChange"
    | "orientation"
    | "value"
    | "variant"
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
  /** What the tabs show is elsewhere on the page: they name no panel of their own. */
  detached?: boolean;
  /**
   * @remarks `segmented`: tabs in a tray, the selected one raised. `plain`: words alone, the
   * selected one darker and bolder, with its panel right under them, unpadded and as tall as the
   * space left.
   */
  variant?: "segmented" | "plain";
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
      detached = false,
      variant: suppliedVariant,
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
    const configured = useProvided().defaults?.Tabs;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "segmented") : suppliedVariant;
    const controller = useTabs({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      orientation,
      loop,
      activationMode,
      detached,
    });
    const content =
      typeof children === "function"
        ? children({ value: value ?? controller.getState().value })
        : children;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className: cn("wui-tabs", tabsVariants.variant[variant], className),
    } as const;
    return (
      <TabsContext.Provider
        value={{
          controller,
          variant: variant,
          attrAriaDescribedby,
          attrAriaLabel,
          attrAriaLabelledby,
        }}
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
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "overflow"> {
  /**
   * @remarks Tabs that do not fit wrap onto another row, or `scroll` sideways in one: that row
   * fades where there is more, and the selected tab comes into view by itself.
   */
  overflow?: "wrap" | "scroll";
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
      overflow: suppliedOverflow,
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
    const configured = useProvided().defaults?.TabsList;
    const overflow =
      suppliedOverflow === undefined ? (configured?.overflow ?? "wrap") : suppliedOverflow;
    const root = requireRoot(useContext(TabsContext), "Tabs", "TabsList");
    const controller = root.controller;
    const listRef = useRef<HTMLDivElement>(null);
    const effect0 = overflow === "scroll";
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = keepTabInView(listRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, listRef), [ref]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps(), {
        "aria-label": attrAriaLabel ?? root.attrAriaLabel,
        "aria-labelledby":
          attrAriaLabelledby ?? (attrAriaLabel != null ? undefined : root.attrAriaLabelledby),
        "aria-describedby": attrAriaDescribedby ?? root.attrAriaDescribedby,
        ...rest,
      }),
      className: cn(
        "wui-tabs__list",
        root.variant === "plain" && "wui-tabs__list--plain",
        tabsListVariants.overflow[overflow],
        className,
      ),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={setRef} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "TabsList" },
);

export interface TabsTriggerProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    "asChild" | "children" | "disabled" | "padding" | "value"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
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
    { padding, value, disabled = false, asChild = false, children, className, ...rest },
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
      className: cn(
        "wui-tabs__trigger",
        root.variant === "plain" && "wui-tabs__trigger--plain",
        padding === "none" && "wui-p-0",
        className,
      ),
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
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "padding" | "value"> {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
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
    { padding, value, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TabsContext), "Tabs", "TabsContent");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(value), rest),
      className: cn(
        "wui-tabs__content",
        root.variant === "plain" && "wui-tabs__content--plain",
        padding === "none" && "wui-p-0",
        className,
      ),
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
