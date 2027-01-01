import {
  type CollectionItem,
  createMenuController,
  type MenuAction,
  type MenuController,
} from "@weiui/core";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactNode,
  type RefObject,
  useEffect,
} from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { tabFrom, useFocusFollowsHighlight, useFocusMoves } from "../../hooks/use-page";
import type { MenuContextValue } from "./MenuContext";

export interface UseMenuOptions<Action extends MenuAction = MenuAction> {
  /** What it offers, as data, in place of items written in it. */
  actions?: readonly Action[];
  /** How many rows a list of `actions` shows at most: the rest is behind one more step. */
  moreAfter?: number;
  /** The step it is at, when the owner holds it: the ids gone into, outermost first. */
  step?: readonly string[];
  onStepChange?: (step: readonly string[]) => void;
  /** Called with one of `actions` as it is chosen, after its own `onSelect`. */
  onAction?: (action: Action) => void;
  /** The menu's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Whether the menu is open, when the owner holds it. */
  open?: boolean;
  /** Whether it is open at first, when it holds its own state. */
  defaultOpen?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Core's menu, bound to the calling component: the component renders again when the menu
 * changes.
 */
export function useMenu<Action extends MenuAction = MenuAction>(
  options: UseMenuOptions<Action> = {},
): MenuController<Action> {
  const generatedId = useId("menu");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Menu", options, [["open", "onOpenChange"]]);
  const text = useLocalizedOptions("menu");
  const [controller] = useCoreController(() =>
    createMenuController<Action>({
      id: options.id ?? generatedId,
      ...text,
      actions: () => latest.current.actions,
      moreAfter: () => latest.current.moreAfter,
      step: () => latest.current.step,
      onStepChange: (step) => latest.current.onStepChange?.(step),
      onAction: (action) => latest.current.onAction?.(action),
      open: () => latest.current.open,
      defaultOpen: options.defaultOpen,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      // Focus follows the highlighted item, so the first one takes it as the menu opens.
      highlightOnOpen: "first",
      // A press outside the content, the trigger's included, closes the menu; a click on the
      // trigger only ever opens it.
      triggerAction: "open",
      // The content is rendered only while open.
      closedContent: "unmounted",
    }),
  );
  // A long press under way when the menu goes opens nothing.
  useEffect(() => () => controller.cancelPending(), [controller]);
  return controller;
}

/** A part the content does not count among its items: a separator, a label. */
interface NotAnItem {
  isSeparator?: boolean;
  /** A wrapper whose children are items (or more of these): they are numbered through it. */
  isMenuGroup?: boolean;
}

/**
 * Numbers the items among a menu content's children — each is told its place through
 * `_menuIndex` — and hands their list to the controller, which walks it with the keys. It is
 * handed over while rendering: only the children say what the items are, and the controller needs
 * them before the menu opens, to highlight the first one that can be chosen.
 */
export function numberMenuItems(controller: MenuController, children: ReactNode): ReactNode {
  const items: CollectionItem[] = [];
  const number = (nodes: ReactNode): ReactNode =>
    Children.map(nodes, (child) => {
      if (!isValidElement<{ disabled?: boolean; _menuIndex?: number; children?: ReactNode }>(child))
        return child;
      const part = typeof child.type === "function" ? (child.type as NotAnItem) : undefined;
      if (part?.isSeparator === true) return child;
      if (child.type === Fragment || part?.isMenuGroup === true)
        return cloneElement(child, undefined, number(child.props.children));
      const index = items.length;
      // No label here: typeahead reads each item's label from the page, where it is rendered.
      items.push({ value: String(index), label: "", disabled: Boolean(child.props.disabled) });
      return cloneElement(child, { _menuIndex: index });
    });
  const numbered = number(children);
  controller.setItems(items);
  return numbered;
}

/**
 * What an open menu's content does on the page, which only the DOM can do: it reports a press
 * outside it to Core, which closes the menu; it moves focus to the highlighted item — to the
 * content itself while none is, so that its keys still work — and once the menu closes it gives
 * focus back to the trigger as Core's `returnFocus` says for what closed it (not after a press
 * outside: the menu is not modal, and focus stays where that press put it).
 */
export function useMenuContent(
  menu: MenuContextValue,
  contentRef: RefObject<HTMLElement | null>,
): void {
  const { controller, triggerRef } = menu;
  const open = controller.isOpen();

  useOutsidePress(contentRef, controller, open, undefined, "release");
  useFocusMoves(open, contentRef, { enter: false, back: triggerRef, onlyWhenLost: true });
  useFocusFollowsHighlight(open, contentRef, "menu", controller.getState().highlightedIndex);

  // Tab leaves the menu: Core closes it, and focus goes back to the trigger before the browser
  // moves it on, so that it continues from there instead of from an item that is gone.
  useEffect(() => {
    const content = contentRef.current;
    if (!open || !content) return;
    const onTab = tabFrom(triggerRef);
    content.addEventListener("keydown", onTab);
    return () => content.removeEventListener("keydown", onTab);
  }, [contentRef, open, triggerRef]);
}
