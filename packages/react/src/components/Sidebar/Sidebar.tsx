"use client";
import { createSidebarController, type SidebarController } from "@weiui/core";
import {
  type ButtonHTMLAttributes,
  Children,
  cloneElement,
  createContext,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { useSidebar, useSidebarSubmenu } from "../../headless/components/Sidebar/use-sidebar";
import { useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/**
 * A new object on every render of the sidebar, so that every part under it renders again and reads
 * the controller afresh. `isCollapsed` and `onToggle` are the controller's, for the callers of
 * `useSidebarContext` that read them.
 */
interface SidebarContextValue {
  controller: SidebarController;
  isCollapsed: boolean;
  onToggle: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebarContext(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  return requireRoot(ctx, "Sidebar");
}

/**
 * The sidebar an item or a group rendered outside any Sidebar belongs to: one that is never
 * collapsed. Nothing changes it — those parts only read it.
 */
const DETACHED_SIDEBAR = createSidebarController({ id: "sidebar" });

function useSidebarController(): SidebarController {
  return useContext(SidebarContext)?.controller ?? DETACHED_SIDEBAR;
}

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  /** Sidebar content — typically SidebarHeader, SidebarContent, and SidebarFooter. */
  children: ReactNode;
  /** Collapsed at first, when the sidebar holds its own state. @default false */
  defaultCollapsed?: boolean;
  /** Whether it is collapsed (icons only), when the owner holds the state. */
  collapsed?: boolean;
  /** Called with the collapsed state a toggle asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

export const Sidebar = forwardRef<HTMLElement, SidebarProps>(
  ({ children, className, defaultCollapsed, collapsed, onCollapsedChange, ...props }, ref) => {
    useOwnerHeldDiagnostics("Sidebar", { collapsed, onCollapsedChange }, [
      ["collapsed", "onCollapsedChange"],
    ]);
    const controller = useSidebar({
      diagnostics: false,
      id: props.id,
      defaultCollapsed,
      collapsed,
      onCollapsedChange,
    });

    return (
      <SidebarContext.Provider
        value={{ controller, isCollapsed: controller.isCollapsed(), onToggle: controller.toggle }}
      >
        <aside
          ref={ref}
          {...domProps(controller.getRootProps(), props)}
          className={cn("wui-sidebar", className)}
        >
          {children}
        </aside>
      </SidebarContext.Provider>
    );
  },
);
Sidebar.displayName = "Sidebar";

export const SidebarHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-sidebar__header", className)} {...props} />
  ),
);
SidebarHeader.displayName = "SidebarHeader";

export const SidebarContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-sidebar__content", className)} {...props} />
  ),
);
SidebarContent.displayName = "SidebarContent";

export const SidebarFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-sidebar__footer", className)} {...props} />
  ),
);
SidebarFooter.displayName = "SidebarFooter";

export interface SidebarItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Marks the item as the current page. Applies active styling and sets aria-current. */
  active?: boolean;
  /** Optional icon node — rendered before the label; always visible even in collapsed mode. */
  icon?: ReactNode;
  /** Tooltip text shown when sidebar is collapsed (icon-only mode). Falls back to `children` string. */
  tooltip?: string;
  /** When true, clone the single child element (e.g. a router Link) and forward sidebar item props. */
  asChild?: boolean;
  /** Item content — typically the label text. */
  children: ReactNode;
}

export const SidebarItem = forwardRef<HTMLButtonElement, SidebarItemProps>(
  ({ active, icon, tooltip, asChild = false, className, children, ...props }, ref) => {
    const controller = useSidebarController();
    // Its name while collapsed. A title the consumer gave stays theirs.
    const label = props.title ?? tooltip ?? (typeof children === "string" ? children : undefined);
    const item = controller.getItemProps({ active, label });

    const content = (
      <>
        {icon && (
          <span className="wui-sidebar__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="wui-sidebar__label">
          {asChild && isValidElement(children)
            ? (children as ReactElement<{ children?: ReactNode }>).props.children
            : children}
        </span>
      </>
    );

    if (asChild && isValidElement(children)) {
      const child = Children.only(children) as ReactElement<Record<string, unknown>>;
      const childProps = (child.props ?? {}) as { className?: string };
      return cloneElement(child, {
        ...domProps(item, props),
        ref,
        className: cn("wui-sidebar__item", childProps.className, className),
        children: content,
      } as Record<string, unknown>);
    }

    return (
      <button
        ref={ref}
        {...domProps(item, { type: "button" as const, ...props })}
        className={cn("wui-sidebar__item", className)}
      >
        {content}
      </button>
    );
  },
);
SidebarItem.displayName = "SidebarItem";

export interface SidebarTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name for the toggle button. Default: "Toggle sidebar". */
  "aria-label"?: string;
}

export const SidebarTrigger = forwardRef<HTMLButtonElement, SidebarTriggerProps>(
  ({ className, "aria-label": ariaLabel = "Toggle sidebar", children, ...props }, ref) => {
    const { controller } = useSidebarContext();
    return (
      <button
        ref={ref}
        {...domProps(controller.getTriggerProps(), { "aria-label": ariaLabel, ...props })}
        className={cn("wui-sidebar__trigger", className)}
      >
        {children ?? (
          <span aria-hidden="true" className="wui-sidebar__trigger-icon">
            {controller.isCollapsed() ? "\u2630" : "\u2190"}
          </span>
        )}
      </button>
    );
  },
);
SidebarTrigger.displayName = "SidebarTrigger";

export interface SidebarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Group content — typically a SidebarGroupLabel followed by SidebarItem(s). */
  children: ReactNode;
}

export const SidebarGroup = forwardRef<HTMLDivElement, SidebarGroupProps>(
  ({ className, children, ...props }, ref) => {
    const controller = useSidebarController();
    return (
      <div
        ref={ref}
        {...domProps(controller.getGroupProps(), props)}
        className={cn("wui-sidebar__group", className)}
      >
        {children}
      </div>
    );
  },
);
SidebarGroup.displayName = "SidebarGroup";

export interface SidebarGroupLabelProps extends HTMLAttributes<HTMLDivElement> {}

export const SidebarGroupLabel = forwardRef<HTMLDivElement, SidebarGroupLabelProps>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-sidebar__group-label", className)} {...props} />
  ),
);
SidebarGroupLabel.displayName = "SidebarGroupLabel";

export interface SidebarSubMenuProps extends HTMLAttributes<HTMLDivElement> {
  /** Label rendered as the parent trigger. */
  label: ReactNode;
  /** Optional icon for the trigger. */
  icon?: ReactNode;
  /** When true, submenu is open by default (uncontrolled). */
  defaultOpen?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Called when the trigger toggles. */
  onOpenChange?: (open: boolean) => void;
  /** Submenu items — typically nested SidebarItem(s). */
  children: ReactNode;
}

export const SidebarSubMenu = forwardRef<HTMLDivElement, SidebarSubMenuProps>(
  ({ label, icon, defaultOpen, open, onOpenChange, className, children, ...props }, ref) => {
    const submenu = useSidebarSubmenu({ defaultOpen, open, onOpenChange });
    return (
      <div
        ref={ref}
        {...domProps(submenu.getRootProps(), props)}
        className={cn("wui-sidebar__submenu", className)}
      >
        <button
          {...domProps(submenu.getTriggerProps())}
          className="wui-sidebar__item wui-sidebar__submenu-trigger"
        >
          {icon && (
            <span className="wui-sidebar__icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <span className="wui-sidebar__label">{label}</span>
          <span {...domProps(submenu.getIndicatorProps())} className="wui-sidebar__submenu-chevron">
            {"\u25B8"}
          </span>
        </button>
        {submenu.isOpen() && (
          <div {...domProps(submenu.getContentProps())} className="wui-sidebar__submenu-children">
            {children}
          </div>
        )}
      </div>
    );
  },
);
SidebarSubMenu.displayName = "SidebarSubMenu";

export { useSidebarContext };
