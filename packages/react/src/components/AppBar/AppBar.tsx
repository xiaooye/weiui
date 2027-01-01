// Generated from packages/core/src/blueprint/components/app-bar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 471af4945be68af0
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

export interface AppBarProps
  extends Omit<
    ComponentPropsWithoutRef<"header">,
    "asChild" | "children" | "color" | "padding" | "position"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** How it stays on the page as it scrolls. */
  position?: "static" | "sticky" | "fixed";
  /** Its background. */
  color?: "surface" | "primary" | "transparent";
  /** Brand, navigation and action parts of the application bar. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const AppBar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppBarProps>(function AppBar(
    {
      padding,
      position = "sticky",
      color = "surface",
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("app-bar", "root"),
      ...rest,
      "data-position": position,
      "data-color": color,
      className: cn("wui-app-bar", padding === "none" && "wui-p-0", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <header ref={ref} {...elementProps}>
        {children}
      </header>
    );
  }),
  { displayName: "AppBar" },
);

/** Its brand. */
export interface AppBarBrandProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Application identity, such as a name or logo. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Its brand. */
export const AppBarBrand = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppBarBrandProps>(function AppBarBrand(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-app-bar__brand", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "AppBarBrand" },
);

/** Its navigation: name it with `aria-label`. */
export interface AppBarNavProps
  extends Omit<ComponentPropsWithoutRef<"nav">, "asChild" | "children"> {
  /** Navigation links within the application bar. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Its navigation: name it with `aria-label`. */
export const AppBarNav = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppBarNavProps>(function AppBarNav(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-app-bar__nav", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <nav ref={ref} {...elementProps}>
        {children}
      </nav>
    );
  }),
  { displayName: "AppBarNav" },
);

/** A page of its navigation, as a button. */
export interface AppBarLinkProps
  extends Omit<ComponentPropsWithoutRef<"button">, "active" | "asChild" | "children"> {
  /** Whether it is the current page. */
  active?: boolean;
  /** Label or other visible content of the navigation link. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** A page of its navigation, as a button. */
export const AppBarLink = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, AppBarLinkProps>(function AppBarLink(
    { active = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("AppBarLink", asChild, ref);
    const elementProps = {
      type: asChild ? undefined : "button",
      ...rest,
      "data-active": active ? "" : undefined,
      "aria-current": active ? "page" : undefined,
      className: cn("wui-app-bar__link", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {children}
      </button>
    );
  }),
  { displayName: "AppBarLink" },
);

/** Its actions. */
export interface AppBarActionsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Controls and other actions at the end of the application bar. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Its actions. */
export const AppBarActions = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppBarActionsProps>(function AppBarActions(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-app-bar__actions", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "AppBarActions" },
);
