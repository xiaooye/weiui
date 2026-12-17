import {
  createSidebarController,
  createSidebarSubmenuController,
  type SidebarController,
  type SidebarSubmenuController,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseSidebarOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The sidebar's ID, which its trigger points at. Generated when absent. */
  id?: string;
  /** Collapsed at first, when the sidebar holds its own state. */
  defaultCollapsed?: boolean;
  /** Whether it is collapsed, when the owner holds the state. */
  collapsed?: boolean;
  /** Called with the collapsed state an interaction asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

/**
 * Core's sidebar, bound to the calling component: the component renders again when the sidebar
 * changes, and the controller always reads the options of the latest render.
 */
export function useSidebar(options: UseSidebarOptions): SidebarController {
  const generatedId = useId("sidebar");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Sidebar", options, [["collapsed", "onCollapsedChange"]]);
  const [controller] = useCoreController(() =>
    createSidebarController({
      id: options.id ?? generatedId,
      defaultCollapsed: options.defaultCollapsed,
      collapsed: () => latest.current.collapsed,
      onCollapsedChange: (next) => latest.current.onCollapsedChange?.(next),
    }),
  );
  return controller;
}

export interface UseSidebarSubmenuOptions {
  /** Open at first, when the submenu holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
}

/** Core's sidebar submenu, bound to the calling component, as `useSidebar` binds the sidebar. */
export function useSidebarSubmenu(options: UseSidebarSubmenuOptions): SidebarSubmenuController {
  const id = useId("sidebar-submenu");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Sidebar submenu", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createSidebarSubmenuController({
      id,
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      // Its items are rendered only while it is open.
      closedContent: "unmounted",
    }),
  );
  return controller;
}
