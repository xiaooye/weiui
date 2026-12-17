"use client";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useRef,
} from "react";
import { useFloatingMenu } from "../../headless";
import { MenuContext, useMenuContext } from "../../headless/components/Menu/MenuContext";
import { numberMenuItems, useMenu, useMenuContent } from "../../headless/components/Menu/use-menu";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import type { FloatingAlign, FloatingSide } from "../../headless/use-floating-menu";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { Portal } from "../Portal";

/** Where the content is placed beside the trigger: positioning is this layer's own. */
interface MenuFloatingValue {
  refs: ReturnType<typeof useFloatingMenu>["refs"];
  floatingStyles: CSSProperties;
  /** Where it was asked to go, for the browser's anchor positioning. */
  side: FloatingSide;
  align: FloatingAlign;
  offset: number;
}

const MenuFloatingContext = createContext<MenuFloatingValue | null>(null);

function useMenuFloating(): MenuFloatingValue {
  const ctx = useContext(MenuFloatingContext);
  return requireRoot(ctx, "Menu");
}

/** The side it opens on; `start` / `end` follow the writing direction. */
type MenuSide = FloatingSide;
type MenuAlign = FloatingAlign;

export interface MenuProps {
  /** MenuTrigger / MenuContent and menu items. */
  children: ReactNode;
  /** Preferred side of the trigger to position the menu on. @default "bottom" */
  side?: MenuSide;
  /** Alignment along the chosen side. @default "start" */
  align?: MenuAlign;
  /** Distance in pixels between trigger and menu. @default 4 */
  offset?: number;
}

export function Menu({ children, side = "bottom", align = "start", offset = 4 }: MenuProps) {
  const controller = useMenu();
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const { refs, floatingStyles } = useFloatingMenu({
    open: controller.isOpen(),
    side,
    align,
    offsetPx: offset,
    collisionPadding: 8,
  });

  return (
    <MenuContext.Provider value={{ controller, triggerRef }}>
      <MenuFloatingContext.Provider value={{ refs, floatingStyles, side, align, offset }}>
        {children}
      </MenuFloatingContext.Provider>
    </MenuContext.Provider>
  );
}
Menu.displayName = "Menu";

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content (typically a `<Button>`). */
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export const MenuTrigger = forwardRef<HTMLButtonElement, MenuTriggerProps>(
  ({ children, asChild, ...props }, ref) => {
    const { controller, triggerRef } = useMenuContext();
    const { refs } = useMenuFloating();
    const setRef = mergeRefs<HTMLButtonElement>(triggerRef, refs.setReference, ref);
    const nameRef = useAccessibleNameRef("MenuTrigger", asChild, setRef);
    const dom = domProps(controller.getTriggerProps(), props);
    return asChild ? (
      <Slot ref={nameRef} {...dom}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...dom}>
        {children}
      </button>
    );
  },
);
MenuTrigger.displayName = "MenuTrigger";

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Menu items (MenuItem / MenuCheckboxItem / MenuRadioItem / MenuSeparator / MenuLabel). */
  children: ReactNode;
}

export function MenuContent({ children, style, ...props }: MenuContentProps) {
  const menu = useMenuContext();
  const { refs, floatingStyles, side, align, offset } = useMenuFloating();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const items = numberMenuItems(menu.controller, children);
  const isOpen = menu.controller.isOpen();

  // In the top layer, anchored to the trigger, where the browser can — before the focus moves of
  // `useMenuContent` — and otherwise through a portal, placed by Floating UI.
  const { native, anchored } = useOverlayLayer(contentRef, isOpen, {
    anchor: menu.triggerRef,
    side,
    align,
    offset,
  });
  useMenuContent(menu, contentRef);

  if (!isOpen) return null;

  const setRefs = (el: HTMLDivElement | null) => {
    contentRef.current = el;
    if (!anchored) refs.setFloating(el);
  };

  const content = (
    <div
      ref={setRefs}
      {...domProps(menu.controller.getContentProps(), {
        ...props,
        style: anchored ? style : { ...floatingStyles, ...style },
      })}
    >
      {items}
    </div>
  );
  return native ? content : <Portal>{content}</Portal>;
}
MenuContent.displayName = "MenuContent";

export interface MenuItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Item label. */
  children: ReactNode;
  /** Called when the item is activated (click or Enter/Space). */
  onSelect?: () => void;
  /** Disables interaction and skips the item in keyboard navigation. */
  disabled?: boolean;
  /** Keyboard shortcut hint rendered at the end of the item (e.g. "⌘ K"). */
  shortcut?: string;
  /** Internal: injected by MenuContent */
  _menuIndex?: number;
}

export function MenuItem({
  children,
  onSelect,
  disabled = false,
  shortcut,
  _menuIndex,
  ...props
}: MenuItemProps) {
  const { controller } = useMenuContext();

  return (
    <div {...domProps(controller.getItemProps(_menuIndex ?? 0, { disabled, onSelect }), props)}>
      {shortcut ? (
        <>
          <span className="wui-menu__label">{children}</span>
          <span className="wui-menu__shortcut">{shortcut}</span>
        </>
      ) : (
        children
      )}
    </div>
  );
}
MenuItem.displayName = "MenuItem";

export interface MenuCheckboxItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Item label. */
  children: ReactNode;
  /** Whether the item is currently checked. */
  checked: boolean;
  /** Called when the item is toggled with the new checked state. */
  onCheckedChange?: (checked: boolean) => void;
  /** Disables interaction and skips the item in keyboard navigation. */
  disabled?: boolean;
  /** Keyboard shortcut hint rendered at the end of the item. */
  shortcut?: string;
  /** Internal: injected by MenuContent */
  _menuIndex?: number;
}

export function MenuCheckboxItem({
  children,
  checked,
  onCheckedChange,
  disabled = false,
  shortcut,
  _menuIndex,
  ...props
}: MenuCheckboxItemProps) {
  const { controller } = useMenuContext();
  const item = { type: "checkbox", checked, disabled, onCheckedChange } as const;

  return (
    <div {...domProps(controller.getItemProps(_menuIndex ?? 0, item), props)}>
      <span
        {...domProps(controller.getItemIndicatorProps(checked))}
        className="wui-menu__indicator"
      >
        {checked ? "✓" : ""}
      </span>
      <span className="wui-menu__label">{children}</span>
      {shortcut && <span className="wui-menu__shortcut">{shortcut}</span>}
    </div>
  );
}
MenuCheckboxItem.displayName = "MenuCheckboxItem";

export interface MenuRadioItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Item label. */
  children: ReactNode;
  /** Value reported when this item is selected. */
  value: string;
  /** Whether this item is the currently selected radio option. */
  checked?: boolean;
  /** Called with the item's `value` when activated. */
  onSelect?: (value: string) => void;
  /** Disables interaction and skips the item in keyboard navigation. */
  disabled?: boolean;
  /** Keyboard shortcut hint rendered at the end of the item. */
  shortcut?: string;
  /** Internal: injected by MenuContent */
  _menuIndex?: number;
}

export function MenuRadioItem({
  children,
  value,
  checked = false,
  onSelect,
  disabled = false,
  shortcut,
  _menuIndex,
  ...props
}: MenuRadioItemProps) {
  const { controller } = useMenuContext();
  const item = { type: "radio", checked, disabled, onSelect: () => onSelect?.(value) } as const;

  return (
    <div {...domProps(controller.getItemProps(_menuIndex ?? 0, item), props)}>
      <span
        {...domProps(controller.getItemIndicatorProps(checked))}
        className="wui-menu__indicator"
      >
        {checked ? "●" : ""}
      </span>
      <span className="wui-menu__label">{children}</span>
      {shortcut && <span className="wui-menu__shortcut">{shortcut}</span>}
    </div>
  );
}
MenuRadioItem.displayName = "MenuRadioItem";

/** The key of the group a label sits in, so that the group is labelled by it. */
const MenuGroupContext = createContext<string | undefined>(undefined);

export interface MenuGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** A `MenuLabel` and the items it heads. */
  children: ReactNode;
}

/** A group of items, labelled by the `MenuLabel` inside it. */
export function MenuGroup({ children, ...props }: MenuGroupProps) {
  const { controller } = useMenuContext();
  const key = useId();
  return (
    <MenuGroupContext.Provider value={key}>
      <div {...domProps(controller.getGroupProps(key), props)}>{children}</div>
    </MenuGroupContext.Provider>
  );
}
MenuGroup.displayName = "MenuGroup";
MenuGroup.isMenuGroup = true;

export interface MenuLabelProps extends HTMLAttributes<HTMLDivElement> {
  /** Group heading text. */
  children: ReactNode;
}

export function MenuLabel({ children, ...props }: MenuLabelProps) {
  const { controller } = useMenuContext();
  const groupKey = useContext(MenuGroupContext);
  return <div {...domProps(controller.getLabelProps(groupKey), props)}>{children}</div>;
}
MenuLabel.displayName = "MenuLabel";

// Flag so MenuContent indexing skips the label like it does for separators
(MenuLabel as { isSeparator?: boolean }).isSeparator = true;

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {}

export function MenuSeparator({ ...props }: MenuSeparatorProps) {
  const { controller } = useMenuContext();
  return <div {...domProps(controller.getSeparatorProps(), props)} />;
}
MenuSeparator.displayName = "MenuSeparator";

MenuSeparator.isSeparator = true;
