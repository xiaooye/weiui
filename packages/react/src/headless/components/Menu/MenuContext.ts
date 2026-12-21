import type { MenuController } from "@weiui/core";
import { createContext, type RefObject, useContext } from "react";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the menu, so that every part under it renders again and reads
 * the controller afresh.
 */
export interface MenuContextValue {
  controller: MenuController;
  /** The trigger: focus returns to it when the menu closes. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export const MenuContext = createContext<MenuContextValue | null>(null);

export function useMenuContext(): MenuContextValue {
  const ctx = useContext(MenuContext);
  return requireRoot(ctx, "Menu");
}
