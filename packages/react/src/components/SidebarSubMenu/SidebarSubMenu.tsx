// Generated from packages/core/src/blueprint/components/sidebar-submenu.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3d99b874b0d61cbb
"use client";
import type { SidebarSubmenuController } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useSidebarSubmenu } from "../../headless/components/SidebarSubMenu/use-sidebar-submenu";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What SidebarSubMenu gives its parts: a new object each render, so that each reads the controller afresh. */
const SidebarSubMenuContext = /* @__PURE__ */ createContext<{
  readonly controller: SidebarSubmenuController;
} | null>(null);

export interface SidebarSubMenuProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "defaultOpen" | "icon" | "label" | "onOpenChange" | "open"
  > {
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Its button's label; the `label` slot can stand in. */
  label?: string | ReactNode;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** Nested menu items shown within the collapsible submenu. */
  children?: ReactNode;
}

export const SidebarSubMenu = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SidebarSubMenuProps>(function SidebarSubMenu(
    { open, defaultOpen = false, label, onOpenChange, icon, children, className, ...rest },
    ref,
  ) {
    const controller = useSidebarSubmenu({ id: rest.id, open, defaultOpen, onOpenChange });
    return (
      <SidebarSubMenuContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-sidebar__submenu", className)}
        >
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps())}
            className={cn("wui-sidebar__item", "wui-sidebar__submenu-trigger")}
          >
            {icon != null ? (
              <span aria-hidden="true" className="wui-sidebar__icon">
                {icon}
              </span>
            ) : null}
            <span className="wui-sidebar__label">{label ?? label}</span>
            <span
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIndicatorProps())}
              className="wui-sidebar__submenu-chevron"
            >
              {"▸"}
            </span>
          </button>
          {controller.isOpen() ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps())}
              className="wui-sidebar__submenu-children"
            >
              {children}
            </div>
          ) : null}
        </div>
      </SidebarSubMenuContext.Provider>
    );
  }),
  { displayName: "SidebarSubMenu" },
);
