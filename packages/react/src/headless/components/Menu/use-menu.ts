import {
  type CollectionItem,
  createMenuController,
  type MenuController,
  partSelector,
} from "@weiui/core";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { useOutsidePress } from "../../hooks/use-outside-press";
import type { MenuContextValue } from "./MenuContext";

export interface UseMenuOptions {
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
export function useMenu(options: UseMenuOptions = {}): MenuController {
  const generatedId = useId("menu");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Menu", options, [["open", "onOpenChange"]]);
  const [controller] = useCoreController(() =>
    createMenuController({
      id: options.id ?? generatedId,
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
      if (part?.isMenuGroup === true)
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

const HIGHLIGHTED_ITEM = `${partSelector("menu", "item")}[data-highlighted]`;

/**
 * What an open menu's content does on the page, which only the DOM can do: it reports a press
 * outside it to Core, which closes the menu; it moves focus to the highlighted item — to the
 * content itself while none is, so that its keys still work — and it returns focus to the trigger
 * once the menu closes.
 */
export function useMenuContent(
  menu: MenuContextValue,
  contentRef: RefObject<HTMLElement | null>,
): void {
  const { controller, triggerRef } = menu;
  const open = controller.isOpen();
  const highlighted = controller.getState().highlightedIndex;

  useOutsidePress(contentRef, controller, open);

  useEffect(() => {
    const content = contentRef.current;
    if (!open || !content) return;
    const item = highlighted < 0 ? null : content.querySelector<HTMLElement>(HIGHLIGHTED_ITEM);
    (item ?? content).focus();
  }, [contentRef, open, highlighted]);

  // Tab leaves the menu: Core closes it, and focus goes back to the trigger before the browser
  // moves it on, so that it continues from there instead of from an item that is gone.
  useEffect(() => {
    const content = contentRef.current;
    if (!open || !content) return;
    const onTab = (event: KeyboardEvent) => {
      if (event.key === "Tab") triggerRef.current?.focus();
    };
    content.addEventListener("keydown", onTab);
    return () => content.removeEventListener("keydown", onTab);
  }, [contentRef, open, triggerRef]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [open, triggerRef]);
}
