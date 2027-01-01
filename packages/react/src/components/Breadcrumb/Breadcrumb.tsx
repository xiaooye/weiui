// Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3911701f9a2c4f4c
"use client";
import {
  breadcrumbStrings as breadcrumbDefaults,
  semanticPart,
  trailEllipsisAfter,
  trailShows,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { createRegistryContext, useRegistration, useRegistry } from "../../headless/utils/registry";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Breadcrumb gives the parts inside it. */
const BreadcrumbContext = /* @__PURE__ */ createContext<{
  readonly maxItems: number | undefined;
} | null>(null);

/** The parts registered with Breadcrumb, in page order. */
export const BreadcrumbRegistry = /* @__PURE__ */ createRegistryContext("Breadcrumb registry");

export interface BreadcrumbProps
  extends Omit<ComponentPropsWithoutRef<"nav">, "children" | "maxItems"> {
  /** At most how many items it shows; the rest are put in one item. */
  maxItems?: number;
  /** BreadcrumbItem and separator parts forming the navigation trail. */
  children?: ReactNode;
}

export const Breadcrumb = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
    { maxItems, children, className, ...rest },
    ref,
  ) {
    const registry = useRegistry();
    const breadcrumbStrings = useGroupStrings("breadcrumb", breadcrumbDefaults);
    return (
      <BreadcrumbRegistry.Provider value={registry}>
        <BreadcrumbContext.Provider value={{ maxItems }}>
          <nav
            ref={ref}
            {...semanticPart("breadcrumb", "root")}
            aria-label={breadcrumbStrings?.label}
            {...rest}
            className={cn("wui-breadcrumb", className)}
          >
            <ol className="wui-breadcrumb__list">{children}</ol>
          </nav>
        </BreadcrumbContext.Provider>
      </BreadcrumbRegistry.Provider>
    );
  }),
  { displayName: "Breadcrumb" },
);

/** A page of the trail: a link to it, or, for the current page, its name. */
export interface BreadcrumbItemProps
  extends Omit<ComponentPropsWithoutRef<"li">, "active" | "children" | "lines"> {
  /** Whether it is the current page. */
  active?: boolean;
  /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
  lines?: 1;
  /** Link or label for a location in the navigation trail. */
  children?: ReactNode;
}

/** A page of the trail: a link to it, or, for the current page, its name. */
export const BreadcrumbItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, BreadcrumbItemProps>(function BreadcrumbItem(
    { active = false, lines, children, className, ...rest },
    ref,
  ) {
    const breadcrumb = useContext(BreadcrumbContext);
    const itemRef = useRef<HTMLLIElement>(null);
    const registration = useRegistration(useContext(BreadcrumbRegistry), "item", itemRef);
    const setRef = useMemo(() => mergeRefs<HTMLLIElement>(ref, itemRef), [ref]);
    return (
      <>
        {trailShows(registration.kinds, registration.index, breadcrumb?.maxItems) ? (
          <li
            ref={setRef}
            {...rest}
            aria-current={active ? "page" : undefined}
            className={cn("wui-breadcrumb__item", lines != null && "wui-truncate", className)}
          >
            {children}
          </li>
        ) : null}
        {trailEllipsisAfter(registration.kinds, registration.index, breadcrumb?.maxItems) ? (
          <BreadcrumbEllipsis />
        ) : null}
      </>
    );
  }),
  { displayName: "BreadcrumbItem" },
);

/** What is drawn between two items: left out of the accessibility tree. */
export interface BreadcrumbSeparatorProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Custom separator between breadcrumb items; a slash is used when omitted. */
  children?: ReactNode;
}

/** What is drawn between two items: left out of the accessibility tree. */
export const BreadcrumbSeparator = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, BreadcrumbSeparatorProps>(
    function BreadcrumbSeparator({ children, className, ...rest }, ref) {
      const breadcrumb = useContext(BreadcrumbContext);
      const separatorRef = useRef<HTMLSpanElement>(null);
      const registration = useRegistration(
        useContext(BreadcrumbRegistry),
        "separator",
        separatorRef,
      );
      const setRef = useMemo(() => mergeRefs<HTMLSpanElement>(ref, separatorRef), [ref]);
      return (
        <>
          {trailShows(registration.kinds, registration.index, breadcrumb?.maxItems) ? (
            <span
              ref={setRef}
              {...rest}
              aria-hidden="true"
              className={cn("wui-breadcrumb__separator", className)}
            >
              {children ?? "/"}
            </span>
          ) : null}
          {trailEllipsisAfter(registration.kinds, registration.index, breadcrumb?.maxItems) ? (
            <BreadcrumbEllipsis />
          ) : null}
        </>
      );
    },
  ),
  { displayName: "BreadcrumbSeparator" },
);

/** The item in place of those left out. */
export interface BreadcrumbEllipsisProps extends Omit<ComponentPropsWithoutRef<"li">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The item in place of those left out. */
export const BreadcrumbEllipsis = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, BreadcrumbEllipsisProps>(function BreadcrumbEllipsis(
    { children, className, ...rest },
    ref,
  ) {
    const breadcrumbStrings = useGroupStrings("breadcrumb", breadcrumbDefaults);
    return (
      <li
        ref={ref}
        aria-label={breadcrumbStrings?.more}
        {...rest}
        className={cn("wui-breadcrumb__ellipsis", className)}
      >
        <span aria-hidden="true">{"…"}</span>
      </li>
    );
  }),
  { displayName: "BreadcrumbEllipsis" },
);
