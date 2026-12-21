// Generated from packages/core/src/blueprint/components/sidebar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6ec97b4992577e4c
"use client";
import {
  type SidebarController,
  sidebarStrings as sidebarDefaults,
  textContentOf,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useSidebar } from "../../headless/components/Sidebar/use-sidebar";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Sidebar gives its parts: a new object each render, so that each reads the controller afresh. */
const SidebarContext = /* @__PURE__ */ createContext<{
  readonly controller: SidebarController;
} | null>(null);

/** What SidebarGroup gives the parts inside it. */
const SidebarGroupContext = /* @__PURE__ */ createContext<{ readonly key: string } | null>(null);

export interface SidebarProps
  extends Omit<
    ComponentPropsWithoutRef<"aside">,
    "asChild" | "children" | "collapsed" | "defaultCollapsed" | "onCollapsedChange"
  > {
  /**
   * The owner's collapsed, while it holds one: shown as given, and changes are only reported. With
   * `onCollapsedChange`, the owner holds it.
   */
  collapsed?: boolean;
  /** The collapsed at first, while it holds its own state. */
  defaultCollapsed?: boolean;
  /** Called with the collapsed an interaction asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Sidebar header, content and footer regions. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Sidebar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, SidebarProps>(function Sidebar(
    {
      collapsed,
      defaultCollapsed = false,
      onCollapsedChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useSidebar({ id: rest.id, collapsed, defaultCollapsed, onCollapsedChange });
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"aside">>(controller.getRootProps(), rest),
      className: cn("wui-sidebar", className),
    } as const;
    return (
      <SidebarContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <aside ref={ref} {...elementProps}>
            {children}
          </aside>
        )}
      </SidebarContext.Provider>
    );
  }),
  { displayName: "Sidebar" },
);

export interface SidebarHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Content at the top of the sidebar. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SidebarHeader = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarHeaderProps>(function SidebarHeader(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarHeader");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getHeaderProps(), rest),
      className: cn("wui-sidebar__header", className),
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
  { displayName: "SidebarHeader" },
);

export interface SidebarContentProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Navigation groups and other scrollable sidebar content. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SidebarContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarContentProps>(function SidebarContent(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarContent");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), rest),
      className: cn("wui-sidebar__content", className),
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
  { displayName: "SidebarContent" },
);

export interface SidebarFooterProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Content at the bottom of the sidebar. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SidebarFooter = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarFooterProps>(function SidebarFooter(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarFooter");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getFooterProps(), rest),
      className: cn("wui-sidebar__footer", className),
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
  { displayName: "SidebarFooter" },
);

/** The button that narrows and widens the sidebar: named "Toggle sidebar". */
export interface SidebarTriggerProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom sidebar toggle control content. */
  children?: ReactNode;
}

/** The button that narrows and widens the sidebar: named "Toggle sidebar". */
export const SidebarTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, SidebarTriggerProps>(function SidebarTrigger(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarTrigger");
    const controller = root.controller;
    const sidebarStrings = useGroupStrings("sidebar", sidebarDefaults);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("SidebarTrigger", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), {
          "aria-label": sidebarStrings?.toggle,
          ...rest,
        })}
        className={cn("wui-sidebar__trigger", className)}
      >
        {children ?? (
          <span aria-hidden="true" className="wui-sidebar__trigger-icon">
            {controller.isCollapsed() ? "☰" : "←"}
          </span>
        )}
      </button>
    );
  }),
  { displayName: "SidebarTrigger" },
);

/** An item: a button named by its label, which stays its name while collapsed. */
export interface SidebarItemProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    "active" | "asChild" | "children" | "icon" | "tooltip"
  > {
  /** The current page's item: `aria-current`. */
  active?: boolean;
  /** Its name while the sidebar is collapsed. Default: its label's text. */
  tooltip?: string;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** Visible content of the sidebar navigation item. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** An item: a button named by its label, which stays its name while collapsed. */
export const SidebarItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, SidebarItemProps>(function SidebarItem(
    { active = false, tooltip, icon, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarItem");
    const controller = root.controller;
    const [localLabel, setLocalLabel] = useState("");
    const labelRef = useRef<HTMLSpanElement>(null);
    useEffect(() => {
      setLocalLabel(textContentOf(labelRef.current));
    });
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("SidebarItem", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getItemProps({ active: active, label: tooltip ?? localLabel }),
        { type: asChild ? undefined : "button", ...rest },
      ),
      className: cn("wui-sidebar__item", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {icon != null ? (
          <span aria-hidden="true" className="wui-sidebar__icon">
            {icon}
          </span>
        ) : null}
        <span ref={labelRef} className="wui-sidebar__label">
          {children}
        </span>
      </button>
    );
  }),
  { displayName: "SidebarItem" },
);

/** A group of items, labelled by the SidebarGroupLabel inside it. */
export interface SidebarGroupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Related navigation items and their optional group label. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** A group of items, labelled by the SidebarGroupLabel inside it. */
export const SidebarGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarGroupProps>(function SidebarGroup(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarGroup");
    const controller = root.controller;
    const partId = useId();
    const [localKey] = useState(partId);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getGroupProps(localKey), rest),
      className: cn("wui-sidebar__group", className),
    } as const;
    return (
      <SidebarGroupContext.Provider value={{ key: localKey }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {children}
          </div>
        )}
      </SidebarGroupContext.Provider>
    );
  }),
  { displayName: "SidebarGroup" },
);

/** A heading over a group of items. Inside a SidebarGroup, it names the group. */
export interface SidebarGroupLabelProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Visible label for a sidebar navigation group. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** A heading over a group of items. Inside a SidebarGroup, it names the group. */
export const SidebarGroupLabel = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarGroupLabelProps>(function SidebarGroupLabel(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SidebarContext), "Sidebar", "SidebarGroupLabel");
    const controller = root.controller;
    const sidebarGroup = useContext(SidebarGroupContext);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getGroupLabelProps(sidebarGroup?.key),
        rest,
      ),
      className: cn("wui-sidebar__group-label", className),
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
  { displayName: "SidebarGroupLabel" },
);
