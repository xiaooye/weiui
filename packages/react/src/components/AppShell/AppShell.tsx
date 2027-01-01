// Generated from packages/core/src/blueprint/components/app-shell.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 2e585390486b5796
"use client";
import {
  type AppShellBreakpoints,
  type AppShellController,
  type AppShellLayout,
  type AppShellWidths,
  appShellStrings as appShellDefaults,
  isExternalHref,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAppShell } from "../../headless/components/AppShell/use-app-shell";
import { useLatest, useSteady } from "../../headless/hooks/use-core-controller";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What AppShell gives its parts: the same object until something they read changes. */
export const AppShellContext = /* @__PURE__ */ createContext<{
  readonly controller: AppShellController;
} | null>(null);

/** What AppShellIndex gives the parts inside it. */
const AppShellIndexContext = /* @__PURE__ */ createContext<{
  readonly presentation: "auto" | "row";
} | null>(null);

/**
 * Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The
 * page itself does not scroll: its content does.
 */
export interface AppShellProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "breakpoints"
    | "children"
    | "hideOnScroll"
    | "hysteresis"
    | "keyboard"
    | "onLayoutChange"
    | "skipLabel"
    | "solo"
    | "widthSteps"
  > {
  /**
   * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
   * `full` pane has the whole window then.
   */
  solo?: boolean;
  /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
  breakpoints?: Partial<AppShellBreakpoints>;
  /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
  widthSteps?: Partial<AppShellWidths<readonly number[]>>;
  /** How far past its line, in pixels, a layout with more room is taken. */
  hysteresis?: number;
  /**
   * How far, in pixels, the content of a phone is scrolled down before its dock steps aside, and up
   * before it is back: 56 and 14.
   */
  hideOnScroll?: { down?: number; up?: number };
  /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. */
  keyboard?: "cover" | "avoid";
  /**
   * The words of the link to the content, the first stop of the Tab key. Default: "Skip to
   * content".
   */
  skipLabel?: string;
  /** Called with the layout as it becomes another one. */
  onLayoutChange?: (layout: AppShellLayout) => void;
  /**
   * Its parts, in the order they are read: AppShellNav, AppShellBar, AppShellIndex, AppShellMain,
   * its AppShellPanes, AppShellActions, AppShellNotice, AppShellDock.
   */
  children?: ReactNode;
}

/**
 * Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The
 * page itself does not scroll: its content does.
 */
export const AppShell = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppShellProps>(function AppShell(
    {
      solo = false,
      breakpoints,
      widthSteps,
      hysteresis = 24,
      hideOnScroll,
      keyboard = "cover",
      skipLabel,
      onLayoutChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useAppShell({
      id: rest.id,
      solo,
      breakpoints,
      widthSteps,
      hysteresis,
      hideOnScroll,
      keyboard,
      skipLabel,
      onLayoutChange,
    });
    useLayoutEffect(() => {
      const release: unknown = controller.connect(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRules();
    useFollowingBeforePaint(effect1, () => controller.refresh());
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const provided = useSteady({ controller }, [
      controller,
      weiui,
      solo,
      controller.getState().layout,
      controller.getState().index,
      controller.getState().indexOverflows,
      controller.getState().pane,
      controller.getState().over,
      controller.getState().covered,
      controller.getState().cover,
      controller.getState().actions,
      controller.getState().folded,
    ]);
    return (
      <AppShellContext.Provider value={provided}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-app-shell", className)}
        >
          <a
            {...domProps<ComponentPropsWithoutRef<"a">>(controller.getSkipProps())}
            className="wui-app-shell__skip"
          >
            {controller.getSkipLabel()}
          </a>
          {children}
        </div>
      </AppShellContext.Provider>
    );
  }),
  { displayName: "AppShell" },
);

/**
 * The navigation of the application: a rail beside the content, with its words beside the icons
 * on a wide screen, or the bottom row of a phone's dock.
 */
export interface AppShellNavProps
  extends Omit<ComponentPropsWithoutRef<"nav">, "children" | "pinned"> {
  /** The content of its `pinned` slot. */
  pinned?: ReactNode;
  /**
   * AppShellNavItems, the first two of them the ones that always stay: a low window leaves out the
   * others from the last on (`folded`).
   */
  children?: ReactNode;
}

/**
 * The navigation of the application: a rail beside the content, with its words beside the icons
 * on a wide screen, or the bottom row of a phone's dock.
 */
export const AppShellNav = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellNavProps>(function AppShellNav(
    { pinned, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellNav");
    const controller = root.controller;
    const navRef = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
      const release: unknown = controller.placeNav(navRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, navRef), [ref]);
    return (
      <nav
        ref={setRef}
        {...domProps<ComponentPropsWithoutRef<"nav">>(controller.getNavProps(), rest)}
        className={cn("wui-app-shell__nav", className)}
      >
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getNavItemsProps())}
          className="wui-app-shell__nav-items"
        >
          {children}
        </div>
        {pinned != null ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getNavPinnedProps())}
            className="wui-app-shell__nav-pinned"
          >
            {pinned}
          </div>
        ) : null}
      </nav>
    );
  }),
  { displayName: "AppShellNav" },
);

/**
 * One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one
 * action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who
 * is here.
 */
export interface AppShellNavItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "badge"
    | "children"
    | "current"
    | "dot"
    | "href"
    | "icon"
    | "label"
    | "note"
    | "onSelect"
    | "picture"
    | "separated"
    | "value"
  > {
  /** What `onSelect` and `folded` call it. Default: its `label`. */
  value?: string;
  /** Its name, always in sight. */
  label: string;
  /**
   * A few words more, at the end of a wide rail; elsewhere only a screen reader reads them. Say
   * here what its dot means.
   */
  note?: string;
  /** How many are waiting, after its name: 99+ past 99, nothing for 0. */
  badge?: number;
  /** Whether its icon has a dot: something is new. */
  dot?: boolean;
  /**
   * Where it leads: it is a link then. One that leads off the site opens in a new tab, and says so
   * with an arrow after its name.
   */
  href?: string;
  /** Whether it is where the reader is. */
  current?: boolean;
  /** Whether a group begins with it, in a rail. */
  separated?: boolean;
  /** Handles the select event. */
  onSelect?: (value: string) => void;
  /** The content of its `picture` slot. */
  picture?: ReactNode;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one
 * action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who
 * is here.
 */
export const AppShellNavItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppShellNavItemProps>(function AppShellNavItem(
    {
      value,
      label,
      note,
      badge,
      dot = false,
      href,
      current = false,
      separated = false,
      onSelect,
      picture,
      icon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellNavItem");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getNavItemProps({ value: value ?? label }),
          rest,
        )}
        className={cn(
          "wui-app-shell__nav-item",
          separated && "wui-app-shell__nav-item--separated",
          picture != null && "wui-app-shell__nav-item--picture",
          className,
        )}
      >
        {href != null ? (
          <a
            {...domProps<ComponentPropsWithoutRef<"a">>(
              controller.getNavLinkProps({
                href: href,
                current: current,
                onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined,
              }),
            )}
            className="wui-app-shell__nav-link"
          >
            {picture != null ? (
              <span aria-hidden="true" className="wui-app-shell__nav-picture">
                {picture}
                {dot ? <span className="wui-app-shell__nav-dot" /> : null}
              </span>
            ) : (
              <span aria-hidden="true" className="wui-app-shell__nav-icon">
                {icon}
                {dot ? <span className="wui-app-shell__nav-dot" /> : null}
              </span>
            )}
            <span className="wui-app-shell__nav-label">
              <span className="wui-app-shell__nav-name">{label}</span>
              {controller.getBadge(badge) != null ? (
                <>
                  {" "}
                  <span className="wui-app-shell__nav-badge">{controller.getBadge(badge)}</span>
                </>
              ) : null}
              {isExternalHref(href) ? (
                <span aria-hidden="true" className="wui-app-shell__nav-away">
                  {"↗"}
                </span>
              ) : null}
            </span>
            {note != null ? <span className="wui-app-shell__nav-note">{note}</span> : null}
          </a>
        ) : (
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(
              controller.getNavLinkProps({
                href: href,
                current: current,
                onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined,
              }),
            )}
            className="wui-app-shell__nav-link"
          >
            {picture != null ? (
              <span aria-hidden="true" className="wui-app-shell__nav-picture">
                {picture}
                {dot ? <span className="wui-app-shell__nav-dot" /> : null}
              </span>
            ) : (
              <span aria-hidden="true" className="wui-app-shell__nav-icon">
                {icon}
                {dot ? <span className="wui-app-shell__nav-dot" /> : null}
              </span>
            )}
            <span className="wui-app-shell__nav-label">
              <span className="wui-app-shell__nav-name">{label}</span>
              {controller.getBadge(badge) != null ? (
                <>
                  {" "}
                  <span className="wui-app-shell__nav-badge">{controller.getBadge(badge)}</span>
                </>
              ) : null}
              {isExternalHref(href) ? (
                <span aria-hidden="true" className="wui-app-shell__nav-away">
                  {"↗"}
                </span>
              ) : null}
            </span>
            {note != null ? <span className="wui-app-shell__nav-note">{note}</span> : null}
          </button>
        )}
      </div>
    );
  }),
  { displayName: "AppShellNavItem" },
);

/**
 * The row over everything but the navigation. A phone has none: a page there draws its own, which
 * scrolls with it.
 */
export interface AppShellBarProps
  extends Omit<ComponentPropsWithoutRef<"header">, "asChild" | "children"> {
  /** The title of the page, and what can be done anywhere in it. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * The row over everything but the navigation. A phone has none: a page there draws its own, which
 * scrolls with it.
 */
export const AppShellBar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellBarProps>(function AppShellBar(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellBar");
    const controller = root.controller;
    const barRef = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
      const release: unknown = controller.placeBar(barRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, barRef), [ref]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"header">>(controller.getBarProps(), rest),
      className: cn("wui-app-shell__bar", className),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <header ref={setRef} {...elementProps}>
        {children}
      </header>
    );
  }),
  { displayName: "AppShellBar" },
);

/**
 * The places of a page, such as its sources: a column beside the content, or one row over it. On
 * a phone the row is written in the content, under the title of the page (in AppShellMain): it
 * stays at the top as the page goes on, and steps aside with the dock. The current one is kept in
 * view.
 */
export interface AppShellIndexProps
  extends Omit<
    ComponentPropsWithoutRef<"nav">,
    "children" | "end" | "expandLabel" | "onExpand" | "presentation"
  > {
  /**
   * `auto` is a column where the window has room for one, and a row elsewhere; `row` is a row in
   * every window. A phone has a row either way.
   */
  presentation?: "auto" | "row";
  /** The name of the button that shows them all. Default: "Show all". */
  expandLabel?: string;
  /** Handles the expand event. */
  onExpand?: () => void;
  /** The content of its `end` slot. */
  end?: ReactNode;
  /** AppShellIndexItems, in AppShellIndexGroups if they have names. */
  children?: ReactNode;
}

/**
 * The places of a page, such as its sources: a column beside the content, or one row over it. On
 * a phone the row is written in the content, under the title of the page (in AppShellMain): it
 * stays at the top as the page goes on, and steps aside with the dock. The current one is kept in
 * view.
 */
export const AppShellIndex = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellIndexProps>(function AppShellIndex(
    { presentation = "auto", expandLabel, onExpand, end, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellIndex");
    const controller = root.controller;
    const indexRef = useRef<HTMLElement>(null);
    const effect0 = presentation;
    const effect0Arg0 = presentation;
    useFollowingBeforePaint(effect0, () => controller.placeIndex(indexRef.current, effect0Arg0));
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, indexRef), [ref]);
    return (
      <AppShellIndexContext.Provider value={{ presentation }}>
        <nav
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"nav">>(
            controller.getIndexProps(presentation),
            rest,
          )}
          className={cn("wui-app-shell__index", className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getIndexListProps())}
            className="wui-app-shell__index-list"
          >
            {children}
          </div>
          {onExpand !== undefined ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getIndexExpandProps(expandLabel),
                {
                  onClick: () => {
                    onExpand?.();
                  },
                },
              )}
              className="wui-app-shell__index-expand"
            >
              {
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                  focusable="false"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m18 15-6-6-6 6" />
                </svg>
              }
            </button>
          ) : null}
          {end != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getIndexEndProps())}
              className="wui-app-shell__index-end"
            >
              {end}
            </div>
          ) : null}
        </nav>
      </AppShellIndexContext.Provider>
    );
  }),
  { displayName: "AppShellIndex" },
);

/** Some of the places under one name, which shows in a column. */
export interface AppShellIndexGroupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "label"> {
  /** The name of the group. */
  label?: string;
  /** The AppShellIndexItems of the group. */
  children?: ReactNode;
}

/** Some of the places under one name, which shows in a column. */
export const AppShellIndexGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppShellIndexGroupProps>(function AppShellIndexGroup(
    { label, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellIndexGroup");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getIndexGroupProps(label), rest)}
        className={cn("wui-app-shell__index-group", className)}
      >
        {label != null ? (
          <div aria-hidden="true" className="wui-app-shell__index-group-label">
            {label}
          </div>
        ) : null}
        {children}
      </div>
    );
  }),
  { displayName: "AppShellIndexGroup" },
);

/** One place of the page: a button. */
export interface AppShellIndexItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "action"
    | "children"
    | "current"
    | "icon"
    | "label"
    | "note"
    | "onAction"
    | "onSelect"
    | "tail"
    | "value"
  > {
  /** What `onSelect` calls it. Default: its `label`. */
  value?: string;
  /** Its name. */
  label: string;
  /** Smaller words under its name in a column, and after it in a row. */
  note?: string;
  /** A word or a number after its name. */
  tail?: string;
  /**
   * What is to be done about it (“Sign in”), in place of `tail`: a button of its own in a column,
   * plain words in a row.
   */
  action?: string;
  /** Whether it is the one that shows. */
  current?: boolean;
  /** Handles the select event. */
  onSelect?: (value: string) => void;
  /** Handles the action event. */
  onAction?: (value: string) => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** One place of the page: a button. */
export const AppShellIndexItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AppShellIndexItemProps>(function AppShellIndexItem(
    {
      value,
      label,
      note,
      tail,
      action,
      current = false,
      onSelect,
      onAction,
      icon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellIndexItem");
    const controller = root.controller;
    const appShellIndex = requireRoot(
      useContext(AppShellIndexContext),
      "AppShellIndex",
      "AppShellIndexItem",
    );
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getIndexItemProps({ value: value ?? label }),
          rest,
        )}
        className={cn(
          "wui-app-shell__index-item",
          current && "wui-app-shell__index-item--current",
          className,
        )}
      >
        <button
          {...domProps<ComponentPropsWithoutRef<"button">>(
            controller.getIndexButtonProps({
              current: current,
              onSelect: onSelect !== undefined ? () => onSelect?.(value ?? label) : undefined,
            }),
          )}
          className="wui-app-shell__index-button"
        >
          {icon != null ? (
            <span aria-hidden="true" className="wui-app-shell__index-icon">
              {icon}
            </span>
          ) : null}
          <span className="wui-app-shell__index-label">
            {label}
            {note != null ? (
              <>
                {" "}
                <span className="wui-app-shell__index-note">{note}</span>
              </>
            ) : null}
          </span>
          {tail != null || action != null ? (
            !(
              action != null && controller.getIndexForm(appShellIndex.presentation) === "column"
            ) ? (
              <>
                {" "}
                <span className="wui-app-shell__index-tail">{action ?? tail}</span>
              </>
            ) : null
          ) : null}
        </button>
        {action != null && controller.getIndexForm(appShellIndex.presentation) === "column" ? (
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getIndexActionProps(), {
              onClick: () => {
                onAction?.(value ?? label);
              },
            })}
            className="wui-app-shell__index-action"
          >
            {action}
          </button>
        ) : null}
      </div>
    );
  }),
  { displayName: "AppShellIndexItem" },
);

/**
 * The content. What scrolls in it ends clear of the dock and of a notice, and of the window's
 * safe areas.
 */
export interface AppShellMainProps
  extends Omit<ComponentPropsWithoutRef<"main">, "asChild" | "children"> {
  /**
   * The page: a vertical ScrollArea fills it, between rows of the page's own if it has some, also
   * one inside a Stack, a Grid or plain Tabs. Without one the page scrolls as a whole, and a Stack
   * that is last in it reaches the end of it.
   */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * The content. What scrolls in it ends clear of the dock and of a notice, and of the window's
 * safe areas.
 */
export const AppShellMain = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellMainProps>(function AppShellMain(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellMain");
    const controller = root.controller;
    const partId = useId();
    const [localKey] = useState(partId);
    const mainRef = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
      const release: unknown = controller.placeMain(mainRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, mainRef), [ref]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"main">>(controller.getMainProps(localKey), rest),
      className: cn("wui-app-shell__main", className),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <main ref={setRef} {...elementProps}>
        {children}
      </main>
    );
  }),
  { displayName: "AppShellMain" },
);

/**
 * What opens beside the content, or over it. It takes the whole content where there is no room
 * for both. Name it with `label`: what it covers is out of reach until it closes. The row at its
 * top holds the way back (`onBack`) and the `bar`; without either there is none.
 */
export interface AppShellPaneProps
  extends Omit<
    ComponentPropsWithoutRef<"section">,
    "backLabel" | "bar" | "children" | "flush" | "kind" | "label" | "level" | "onBack" | "open"
  > {
  /** Whether it is open: its owner closes it. */
  open?: boolean;
  /**
   * `read` stands beside a list, which is as narrow as it can be; `look` and `side` lie over the
   * end of the content, wide and narrow, up to the gap between two of its lanes; `stay` is a column
   * that is always there, in a window with room for it; `page` takes the place of the content and
   * leaves the column of its places in reach; `full` lies over all but the navigation and the dock,
   * and on a phone over the dock too: with AppShellActions of its own, a book, its bar and the dock
   * come back over the text as the reader scrolls up.
   */
  kind?: "read" | "look" | "side" | "stay" | "page" | "full";
  /**
   * 2 for one that opens over another; over a `full` one it leaves that one's bar in sight, and the
   * tabs right under it.
   */
  level?: 1 | 2;
  /** What it is called: the title of what it shows. */
  label: string;
  /** Where its back button leads, in a few characters. Default: "Back". */
  backLabel?: string;
  /** What is in it reaches its top and its bottom, with no room kept there: a picture, a game. */
  flush?: boolean;
  /** Handles the back event. */
  onBack?: () => void;
  /** The content of its `bar` slot. */
  bar?: ReactNode;
  /** What it is open for, laid out as the content of AppShellMain is. */
  children?: ReactNode;
}

/**
 * What opens beside the content, or over it. It takes the whole content where there is no room
 * for both. Name it with `label`: what it covers is out of reach until it closes. The row at its
 * top holds the way back (`onBack`) and the `bar`; without either there is none.
 */
export const AppShellPane = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellPaneProps>(function AppShellPane(
    {
      open = false,
      kind = "side",
      level = 1,
      label,
      backLabel,
      flush = false,
      onBack,
      bar,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellPane");
    const controller = root.controller;
    const appShellStrings = useGroupStrings("appShell", appShellDefaults);
    const paneRef = useRef<HTMLElement>(null);
    const effect0 = [open, kind, level];
    useFollowingBeforePaint(effect0, () =>
      controller.placePane(paneRef.current, { kind: kind, level: level }),
    );
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, paneRef), [ref]);
    if (!open) return null;
    return (
      <section
        ref={setRef}
        {...domProps<ComponentPropsWithoutRef<"section">>(
          controller.getPaneProps({ kind: kind, level: level, label: label }),
          rest,
        )}
        className={cn("wui-app-shell__pane", flush && "wui-app-shell__pane--flush", className)}
      >
        {!(kind === "stay") && (onBack !== undefined || bar != null) ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPaneBarProps())}
            className="wui-app-shell__pane-bar"
          >
            {onBack !== undefined ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(
                  controller.getPaneBackProps(() => onBack?.()),
                )}
                className="wui-app-shell__pane-back"
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    focusable="false"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                }
                <span className="wui-app-shell__pane-back-label">
                  {backLabel ?? appShellStrings.back}
                </span>
              </button>
            ) : null}
            {bar}
          </div>
        ) : null}
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPaneBodyProps())}
          className="wui-app-shell__pane-body"
        >
          {children}
        </div>
      </section>
    );
  }),
  { displayName: "AppShellPane" },
);

/**
 * What stays at the bottom of the window: the player. A phone's lies over its navigation, and all
 * of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it
 * (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come
 * up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1,
 * where letting go opens it, and its `distance` in pixels.
 */
export interface AppShellDockProps
  extends Omit<
    ComponentPropsWithoutRef<"section">,
    "asChild" | "children" | "onExpand" | "onPull" | "player"
  > {
  /** Whether there is something to play: a phone has no player until then. */
  player?: boolean;
  /** Handles the expand event. */
  onExpand?: () => void;
  /** Handles the pull event. */
  onPull?: (detail: ReturnType<AppShellController["getDockPull"]>) => void;
  /**
   * The player. A phone on its side stands them over the navigation, the first the lowest, and
   * leaves out those it has no room for.
   */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * What stays at the bottom of the window: the player. A phone's lies over its navigation, and all
 * of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it
 * (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come
 * up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1,
 * where letting go opens it, and its `distance` in pixels.
 */
export const AppShellDock = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellDockProps>(function AppShellDock(
    { player = false, onExpand, onPull, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellDock");
    const controller = root.controller;
    const dockRef = useRef<HTMLElement>(null);
    const effect0 = player;
    const effect0Arg0 = player;
    const effect0Arg1 = useLatest(() => onExpand?.());
    const effect0Arg2 = useLatest(() => onPull?.(controller.getDockPull()));
    useFollowingBeforePaint(effect0, () =>
      controller.placeDock(
        dockRef.current,
        effect0Arg0,
        () => effect0Arg1.current(),
        () => effect0Arg2.current(),
      ),
    );
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, dockRef), [ref]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"section">>(controller.getDockProps(player), rest),
      className: cn("wui-app-shell__dock", className),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <section ref={setRef} {...elementProps}>
        {children}
      </section>
    );
  }),
  { displayName: "AppShellDock" },
);

/**
 * What can be done with what is open: it takes the place of a phone's navigation while it is on
 * the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar;
 * `showDock()` brings both.
 */
export interface AppShellActionsProps
  extends Omit<ComponentPropsWithoutRef<"section">, "asChild" | "children"> {
  /** AppShellNavItems with `onSelect`, or other buttons. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * What can be done with what is open: it takes the place of a phone's navigation while it is on
 * the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar;
 * `showDock()` brings both.
 */
export const AppShellActions = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, AppShellActionsProps>(function AppShellActions(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AppShellContext), "AppShell", "AppShellActions");
    const controller = root.controller;
    const actionsRef = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
      const release: unknown = controller.placeActions(actionsRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, actionsRef), [ref]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"section">>(controller.getActionsProps(), rest),
      className: cn("wui-app-shell__actions", className),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <section ref={setRef} {...elementProps}>
        {children}
      </section>
    );
  }),
  { displayName: "AppShellActions" },
);
