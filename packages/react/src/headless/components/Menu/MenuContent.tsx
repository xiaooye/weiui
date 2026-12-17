"use client";
import {
  Children,
  cloneElement,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { Keys } from "../../utils/keyboard";
import { useMenuContext } from "./MenuContext";

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function MenuContent({ children, onKeyDown, ...props }: MenuContentProps) {
  const { isOpen, onClose, menuId, triggerId, activeIndex, setActiveIndex, setItemCount } =
    useMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useOutsideClick(contentRef, onClose, isOpen);

  function isSeparator(child: ReactElement): boolean {
    return (
      typeof child.type === "function" &&
      (child.type as { isSeparator?: boolean }).isSeparator === true
    );
  }

  let itemIndex = 0;
  const indexedChildren = Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (isSeparator(child as ReactElement)) return child;
    const index = itemIndex++;
    return cloneElement(child as ReactElement<{ _menuIndex?: number }>, { _menuIndex: index });
  });

  const totalItems = itemIndex;
  useEffect(() => {
    setItemCount(totalItems);
  }, [totalItems, setItemCount]);
  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.getElementById(triggerId) as HTMLElement | null;
      setActiveIndex(0);
    } else if (triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [isOpen, triggerId, setActiveIndex]);
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !contentRef.current) return;
    const items = contentRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]');
    items[activeIndex]?.focus();
  }, [isOpen, activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      ref={contentRef}
      id={menuId}
      role="menu"
      aria-labelledby={triggerId}
      data-wui-component="menu"
      data-part="content"
      data-state="open"
      onKeyDown={(e) => {
        const items = contentRef.current
          ? Array.from(contentRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]'))
          : [];
        const count = items.length;
        switch (e.key) {
          case Keys.Escape:
            e.preventDefault();
            onClose();
            break;
          case Keys.ArrowDown:
            e.preventDefault();
            setActiveIndex(activeIndex + 1 >= count ? 0 : activeIndex + 1);
            break;
          case Keys.ArrowUp:
            e.preventDefault();
            setActiveIndex(activeIndex - 1 < 0 ? count - 1 : activeIndex - 1);
            break;
          case Keys.Home:
            e.preventDefault();
            setActiveIndex(0);
            break;
          case Keys.End:
            e.preventDefault();
            setActiveIndex(count - 1);
            break;
          default:
            break;
        }
        onKeyDown?.(e);
      }}
      {...props}
    >
      {indexedChildren}
    </div>
  );
}
