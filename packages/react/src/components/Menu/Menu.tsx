"use client";
import { Keys, useDisclosure, useFloatingMenu, useId, useOutsideClick } from "@weiui/headless";
import {
  type ButtonHTMLAttributes,
  Children,
  type CSSProperties,
  cloneElement,
  createContext,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Portal } from "../Portal";

interface MenuContextValue {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  menuId: string;
  triggerId: string;
  refs: ReturnType<typeof useFloatingMenu>["refs"];
  floatingStyles: CSSProperties;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenuContext(): MenuContextValue {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("Menu components must be used within <Menu>");
  return ctx;
}

type MenuSide = "top" | "right" | "bottom" | "left";
type MenuAlign = "start" | "center" | "end";
type FloatingPlacement =
  | "top"
  | "right"
  | "bottom"
  | "left"
  | "top-start"
  | "top-end"
  | "right-start"
  | "right-end"
  | "bottom-start"
  | "bottom-end"
  | "left-start"
  | "left-end";

function toPlacement(side: MenuSide, align: MenuAlign): FloatingPlacement {
  if (align === "center") return side;
  return `${side}-${align}` as FloatingPlacement;
}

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
  const { isOpen, onOpen, onClose } = useDisclosure();
  const baseId = useId("menu");
  const [activeIndex, setActiveIndex] = useState(-1);

  const handleClose = useCallback(() => {
    setActiveIndex(-1);
    onClose();
  }, [onClose]);

  const { refs, floatingStyles } = useFloatingMenu({
    open: isOpen,
    placement: toPlacement(side, align),
    offsetPx: offset,
    collisionPadding: 8,
  });

  return (
    <MenuContext.Provider
      value={{
        isOpen,
        onOpen,
        onClose: handleClose,
        activeIndex,
        setActiveIndex,
        menuId: `${baseId}-menu`,
        triggerId: `${baseId}-trigger`,
        refs,
        floatingStyles,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
}
Menu.displayName = "Menu";

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content (typically a `<Button>`). */
  children: ReactNode;
}

export const MenuTrigger = forwardRef<HTMLButtonElement, MenuTriggerProps>(
  ({ children, onClick, ...props }, ref) => {
    const { isOpen, onOpen, menuId, triggerId, refs } = useMenuContext();
    const setRef = (el: HTMLButtonElement | null) => {
      refs.setReference(el);
      if (typeof ref === "function") ref(el);
      else if (ref) (ref as MutableRefObject<HTMLButtonElement | null>).current = el;
    };
    return (
      <button
        id={triggerId}
        ref={setRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={(e) => {
          onOpen();
          onClick?.(e);
        }}
        {...props}
      >
        {children}
      </button>
    );
  },
);
MenuTrigger.displayName = "MenuTrigger";

// Find next enabled item index in direction (+1 / -1), wrapping around.
function findNextEnabled(start: number, direction: 1 | -1, disabled: boolean[]): number {
  const n = disabled.length;
  if (n === 0) return -1;
  let idx = start;
  for (let i = 0; i < n; i++) {
    idx = (((idx + direction) % n) + n) % n;
    if (!disabled[idx]) return idx;
  }
  return -1;
}

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Menu items (MenuItem / MenuCheckboxItem / MenuRadioItem / MenuSeparator / MenuLabel). */
  children: ReactNode;
}

export function MenuContent({ children, className, style, onKeyDown, ...props }: MenuContentProps) {
  const { isOpen, onClose, menuId, triggerId, activeIndex, setActiveIndex, refs, floatingStyles } =
    useMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const typeaheadBufferRef = useRef("");
  const typeaheadTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const setRefs = (el: HTMLDivElement | null) => {
    (contentRef as MutableRefObject<HTMLDivElement | null>).current = el;
    refs.setFloating(el);
  };

  useOutsideClick(contentRef, onClose, isOpen);

  function isSeparator(child: ReactElement): boolean {
    return (
      typeof child.type === "function" &&
      (child.type as { isSeparator?: boolean }).isSeparator === true
    );
  }

  // Assign sequential indices to menu items, skip separators
  let itemIndex = 0;
  const disabledList: boolean[] = [];
  const indexedChildren = Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (isSeparator(child as ReactElement)) return child;
    const index = itemIndex++;
    const props = (child as ReactElement<{ disabled?: boolean }>).props || {};
    disabledList.push(Boolean(props.disabled));
    return cloneElement(child as ReactElement<{ _menuIndex?: number }>, { _menuIndex: index });
  });

  const totalItems = itemIndex;

  // Store trigger ref and focus first enabled item on open
  // biome-ignore lint/correctness/useExhaustiveDependencies: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.getElementById(triggerId) as HTMLElement | null;
      const firstEnabled = disabledList.findIndex((d) => !d);
      setActiveIndex(firstEnabled === -1 ? 0 : firstEnabled);
    } else {
      if (triggerRef.current) triggerRef.current.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, triggerId, setActiveIndex]);

  // Focus the active item when activeIndex changes
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !contentRef.current) return;
    const items = contentRef.current.querySelectorAll<HTMLElement>(
      '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
    );
    const item = items[activeIndex];
    if (item) item.focus();
  }, [isOpen, activeIndex]);

  if (!isOpen) return null;

  return (
    <Portal>
      <div
        ref={setRefs}
        id={menuId}
        role="menu"
        aria-labelledby={triggerId}
        className={className}
        style={{ ...floatingStyles, ...style }}
        onKeyDown={(e) => {
          switch (e.key) {
            case Keys.Escape:
              e.preventDefault();
              onClose();
              break;
            case Keys.ArrowDown: {
              e.preventDefault();
              const next = findNextEnabled(activeIndex, 1, disabledList);
              if (next !== -1) setActiveIndex(next);
              break;
            }
            case Keys.ArrowUp: {
              e.preventDefault();
              const prev = findNextEnabled(activeIndex, -1, disabledList);
              if (prev !== -1) setActiveIndex(prev);
              break;
            }
            case Keys.Home: {
              e.preventDefault();
              const first = disabledList.findIndex((d) => !d);
              if (first !== -1) setActiveIndex(first);
              break;
            }
            case Keys.End: {
              e.preventDefault();
              for (let i = disabledList.length - 1; i >= 0; i--) {
                if (!disabledList[i]) {
                  setActiveIndex(i);
                  break;
                }
              }
              break;
            }
            default: {
              // Type-ahead: printable single chars
              if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && totalItems > 0) {
                e.preventDefault();
                clearTimeout(typeaheadTimeoutRef.current);
                typeaheadBufferRef.current = (typeaheadBufferRef.current + e.key).toLowerCase();
                typeaheadTimeoutRef.current = setTimeout(() => {
                  typeaheadBufferRef.current = "";
                }, 500);

                const items = contentRef.current
                  ? Array.from(
                      contentRef.current.querySelectorAll<HTMLElement>(
                        '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
                      ),
                    )
                  : [];
                const buffer = typeaheadBufferRef.current;
                for (let i = 0; i < items.length; i++) {
                  const item = items[i];
                  if (!item) continue;
                  const text = (item.textContent || "").trim().toLowerCase();
                  if (!disabledList[i] && text.startsWith(buffer)) {
                    setActiveIndex(i);
                    break;
                  }
                }
              }
              break;
            }
          }
          onKeyDown?.(e);
        }}
        {...props}
      >
        {indexedChildren}
      </div>
    </Portal>
  );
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
  onClick,
  onKeyDown,
  ...props
}: MenuItemProps) {
  const { activeIndex, onClose } = useMenuContext();
  const index = _menuIndex ?? 0;
  const isActive = activeIndex === index;

  function activate() {
    if (disabled) return;
    onSelect?.();
    onClose();
  }

  return (
    <div
      role="menuitem"
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      tabIndex={isActive && !disabled ? 0 : -1}
      onClick={(e) => {
        activate();
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === Keys.Enter || e.key === Keys.Space)) {
          e.preventDefault();
          activate();
        }
        onKeyDown?.(e);
      }}
      {...props}
    >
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
  onClick,
  onKeyDown,
  ...props
}: MenuCheckboxItemProps) {
  const { activeIndex, onClose } = useMenuContext();
  const index = _menuIndex ?? 0;
  const isActive = activeIndex === index;

  function activate() {
    if (disabled) return;
    onCheckedChange?.(!checked);
    onClose();
  }

  return (
    <div
      role="menuitemcheckbox"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-checked={checked ? "" : undefined}
      tabIndex={isActive && !disabled ? 0 : -1}
      onClick={(e) => {
        activate();
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === Keys.Enter || e.key === Keys.Space)) {
          e.preventDefault();
          activate();
        }
        onKeyDown?.(e);
      }}
      {...props}
    >
      <span className="wui-menu__indicator" aria-hidden="true">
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
  onClick,
  onKeyDown,
  ...props
}: MenuRadioItemProps) {
  const { activeIndex, onClose } = useMenuContext();
  const index = _menuIndex ?? 0;
  const isActive = activeIndex === index;

  function activate() {
    if (disabled) return;
    onSelect?.(value);
    onClose();
  }

  return (
    <div
      role="menuitemradio"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-checked={checked ? "" : undefined}
      tabIndex={isActive && !disabled ? 0 : -1}
      onClick={(e) => {
        activate();
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === Keys.Enter || e.key === Keys.Space)) {
          e.preventDefault();
          activate();
        }
        onKeyDown?.(e);
      }}
      {...props}
    >
      <span className="wui-menu__indicator" aria-hidden="true">
        {checked ? "●" : ""}
      </span>
      <span className="wui-menu__label">{children}</span>
      {shortcut && <span className="wui-menu__shortcut">{shortcut}</span>}
    </div>
  );
}
MenuRadioItem.displayName = "MenuRadioItem";

export interface MenuLabelProps extends HTMLAttributes<HTMLDivElement> {
  /** Group heading text. */
  children: ReactNode;
}

export function MenuLabel({ children, ...props }: MenuLabelProps) {
  return (
    <div role="presentation" {...props}>
      {children}
    </div>
  );
}
MenuLabel.displayName = "MenuLabel";

// Flag so MenuContent indexing skips the label like it does for separators
(MenuLabel as { isSeparator?: boolean }).isSeparator = true;

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {}

export function MenuSeparator({ ...props }: MenuSeparatorProps) {
  // biome-ignore lint/a11y/useSemanticElements: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  return <div role="separator" {...props} />;
}
MenuSeparator.displayName = "MenuSeparator";

MenuSeparator.isSeparator = true;
