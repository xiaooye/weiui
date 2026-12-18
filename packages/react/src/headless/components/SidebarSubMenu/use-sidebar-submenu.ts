import { createSidebarSubmenuController, type SidebarSubmenuController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseSidebarSubmenuOptions {
  /** The submenu's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the submenu holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
}

/** Core's sidebar submenu, bound to the calling component, as `useSidebar` binds the sidebar. */
export function useSidebarSubmenu(options: UseSidebarSubmenuOptions): SidebarSubmenuController {
  const generatedId = useId("sidebar-submenu");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Sidebar submenu", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createSidebarSubmenuController({
      id: options.id ?? generatedId,
      defaultOpen: options.defaultOpen,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      // Its items are rendered only while it is open.
      closedContent: "unmounted",
    }),
  );
  return controller;
}
