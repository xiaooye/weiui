// Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 65ceca7622994375
"use client";
import { bottomNavStrings as bottomNavDefaults, semanticPart } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useContext,
  useState,
} from "react";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What BottomNav gives the parts inside it. */
const BottomNavContext = /* @__PURE__ */ createContext<{
  readonly value: string | undefined;
  readonly setValue: (next: string) => void;
} | null>(null);

export interface BottomNavProps
  extends Omit<
    ComponentPropsWithoutRef<"nav">,
    "asChild" | "children" | "defaultValue" | "onValueChange" | "showLabels" | "value"
  > {
  /** When the items show their labels. */
  showLabels?: "always" | "active" | "never";
  /** The value of the current page's item. With `onValueChange`, the owner holds it. */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** BottomNavItem parts representing the available destinations. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const BottomNav = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, BottomNavProps>(function BottomNav(
    {
      showLabels = "always",
      value,
      defaultValue,
      onValueChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const bottomNavStrings = useGroupStrings("bottomNav", bottomNavDefaults);
    const [ownValue, setOwnValue] = useState(defaultValue);
    const elementProps = {
      ...semanticPart("bottom-nav", "root"),
      "aria-label": bottomNavStrings?.label,
      ...rest,
      "data-show-labels": showLabels,
      className: cn("wui-bottom-nav", className),
    } as const;
    return (
      <BottomNavContext.Provider
        value={{
          value: value ?? ownValue,
          setValue: (next: string) => {
            setOwnValue(next);
            onValueChange?.(next);
          },
        }}
      >
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <nav ref={ref} {...elementProps}>
            {children}
          </nav>
        )}
      </BottomNavContext.Provider>
    );
  }),
  { displayName: "BottomNav" },
);

/** A page: a button named by its label, its icon and badge drawn only. */
export interface BottomNavItemProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    "active" | "badge" | "children" | "icon" | "label" | "value"
  > {
  /** Its name. */
  label: string;
  /** Which page it is. */
  value?: string;
  /** Whether it is the current page. Default: whether its value is the nav's. */
  active?: boolean;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** The content of its `badge` slot. */
  badge?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** A page: a button named by its label, its icon and badge drawn only. */
export const BottomNavItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, BottomNavItemProps>(function BottomNavItem(
    { label, value, active, icon, badge, children, className, ...rest },
    ref,
  ) {
    const bottomNav = useContext(BottomNavContext);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("BottomNavItem", false, ref);
    return (
      <button
        ref={nameRef}
        type="button"
        {...rest}
        data-active={(active ?? (value != null && bottomNav?.value === value)) ? "" : undefined}
        aria-current={
          (active ?? (value != null && bottomNav?.value === value)) ? "page" : undefined
        }
        onClick={(event: ReactMouseEvent<HTMLButtonElement>) => {
          rest.onClick?.(event);
          if (event.defaultPrevented) return;
          value != null ? bottomNav?.setValue(value) : undefined;
        }}
        className={cn("wui-bottom-nav__item", className)}
      >
        {icon != null ? (
          <span className="wui-bottom-nav__icon-wrapper">
            <span aria-hidden="true" className="wui-bottom-nav__icon">
              {icon}
            </span>
            {badge != null ? (
              <span aria-hidden="true" className="wui-bottom-nav__badge">
                {badge}
              </span>
            ) : null}
          </span>
        ) : null}
        <span
          data-active={(active ?? (value != null && bottomNav?.value === value)) ? "" : undefined}
          className="wui-bottom-nav__label"
        >
          {label}
        </span>
      </button>
    );
  }),
  { displayName: "BottomNavItem" },
);
