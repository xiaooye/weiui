// Generated from packages/core/src/blueprint/components/menu.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 32e630e12526e199
"use client";
import {
  afterExit,
  drawerStrings as drawerDefaults,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings as kbdDefaults,
  type MenuAction,
  type MenuController,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMenu } from "../../headless/components/Menu/use-menu";
import {
  useAccessibleNameRef,
  useOverlayNameRef,
  useUniqueValue,
} from "../../headless/hooks/use-diagnostics";
import { useEnvironment } from "../../headless/hooks/use-environment";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import {
  tabFrom,
  useFocusFollowsHighlight,
  useFocusMoves,
  useFollowing,
} from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { createItemIndex, useCollected } from "../../headless/utils/items";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { PopupPortal, usePortalTarget } from "../../headless/utils/popup-portal";
import { Slot } from "../../headless/utils/slot";
import { useFormat, useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Menu gives its parts: a new object each render, so that each reads the controller afresh. */
const MenuContext = /* @__PURE__ */ createContext<{
  readonly controller: MenuController<MenuAction>;
  readonly contextTrigger: RefObject<HTMLDivElement | null>;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
  readonly align: "start" | "center" | "end";
  readonly offset: number;
} | null>(null);

/** What MenuGroup gives the parts inside it. */
const MenuGroupContext = /* @__PURE__ */ createContext<{ readonly key: string } | null>(null);

/** An item's place among MenuContent's items, which Core's keys walk. */
const MenuContentItems = /* @__PURE__ */ createItemIndex("MenuContent");

/** The classes of MenuItem's variants, by prop and value. */
const menuItemVariants = {
  color: { default: "", destructive: "wui-menu__item--destructive" },
} as const;

export interface MenuProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * How many rows a list of `actions` shows at most: of a longer one the last row is a step that
   * holds the rest. Those that delete something stand last then.
   */
  moreAfter?: number;
  /** What it offers, as data, in place of items written in it. */
  actions?: readonly MenuAction<ReactNode>[];
  /** The step it is at, for an owner that holds it: the ids gone into, outermost first. */
  step?: readonly string[];
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** Whether it starts open, while no owner holds its state. */
  defaultOpen?: boolean;
  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Where it lines up along that side. */
  align?: "start" | "center" | "end";
  /** The gap between the trigger and it, in pixels. */
  offset?: number;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Called with one of `actions` as it is chosen, after its own `onSelect`; not for a next step. */
  onAction?: (action: MenuAction) => void;
  /** Called with the step a press asks for, further in or back. */
  onStepChange?: (step: readonly string[]) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: { open: ReturnType<MenuController<MenuAction>["isOpen"]> }) => ReactNode);
}

export const Menu = /* @__PURE__ */ Object.assign(
  function Menu({
    moreAfter,
    actions,
    step,
    open,
    defaultOpen = false,
    side = "bottom",
    align = "start",
    offset = 4,
    onOpenChange,
    onAction,
    onStepChange,
    children,
    ...rest
  }: MenuProps) {
    const contextTriggerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const controller = useMenu({
      id: rest.id,
      moreAfter,
      actions,
      onAction: (action: MenuAction) => onAction?.(action),
      step,
      onStepChange: (step: readonly string[]) => onStepChange?.(step),
      open,
      defaultOpen,
      onOpenChange,
    });
    const content =
      typeof children === "function" ? children({ open: controller.isOpen() }) : children;
    return (
      <MenuContext.Provider
        value={{
          controller,
          contextTrigger: contextTriggerRef,
          trigger: triggerRef,
          side: side,
          align: align,
          offset: offset,
        }}
      >
        {content}
      </MenuContext.Provider>
    );
  },
  { displayName: "Menu" },
);

export interface MenuTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Visible label or control that opens the menu. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const MenuTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, MenuTriggerProps>(function MenuTrigger(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuTrigger");
    const controller = root.controller;
    const triggerRef = root.trigger;
    const setRef = useMemo(() => mergeRefs<HTMLButtonElement>(ref, triggerRef), [ref, triggerRef]);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("MenuTrigger", asChild, setRef);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), rest),
      className: cn("wui-menu__trigger", className),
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
  { displayName: "MenuTrigger" },
);

/**
 * Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu
 * key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger
 * beside it: not everyone can hold a finger down, or knows to.
 */
export interface MenuContextTriggerProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** What the menu belongs to: a card, a row, a list entry. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu
 * key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger
 * beside it: not everyone can hold a finger down, or knows to.
 */
export const MenuContextTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuContextTriggerProps>(function MenuContextTrigger(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuContextTrigger");
    const controller = root.controller;
    const contextTriggerRef = root.contextTrigger;
    const setRef = useMemo(
      () => mergeRefs<HTMLDivElement>(ref, contextTriggerRef),
      [ref, contextTriggerRef],
    );
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getContextTriggerProps(), rest),
      className: cn("wui-menu__context-trigger", className),
    } as const;
    return asChild ? (
      <Slot ref={setRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={setRef} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "MenuContextTrigger" },
);

export interface MenuContentProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "asChild"
    | "children"
    | "inline"
    | "narrow"
    | "onInteractOutside"
    | "title"
    | "to"
    | "wholeTitle"
  > {
  /**
   * What it is on a phone (up to 40rem wide, or a touch screen up to 37.5rem high): a popover
   * beside its trigger, or a sheet on the bottom edge that a finger can pull down.
   */
  narrow?: "popover" | "sheet";
  /**
   * What it is about, the entry it belongs to: it names the menu, and shows at the top of the
   * sheet.
   */
  title?: string;
  /**
   * Shows its `title` whole, on several lines, and beside its trigger as well: for a name one line
   * cannot hold.
   */
  wholeTitle?: boolean;
  /**
   * Called when a press lands outside the menu content, its trigger's included. Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** MenuItem, MenuGroup, MenuLabel and MenuSeparator parts of the menu. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const MenuContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuContentProps>(function MenuContent(
    {
      narrow = "popover",
      title,
      wholeTitle = false,
      onInteractOutside,
      to = "body",
      inline = false,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuContent");
    const controller = root.controller;
    const drawerStrings = useGroupStrings("drawer", drawerDefaults);
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLDivElement>(null);
    const sheetRef = useRef<HTMLDivElement>(null);
    const contextTriggerRef = root.contextTrigger;
    const triggerRef = root.trigger;
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    const overlay = useOutsidePress([contentRef], controller, shown, onInteractOutside, "release");
    useFocusMoves(shown, contentRef, {
      enter: false,
      back: controller.openedFromContext() ? undefined : triggerRef,
      onlyWhenLost: true,
    });
    const { native } = useOverlayLayer(contentRef, shown, {
      anchor: controller.openedFromContext() ? contextTriggerRef : triggerRef,
      measure: true,
      side: root.side,
      align: root.align,
      offset: root.offset,
      onDismiss: () => controller.close(),
    });
    useFocusFollowsHighlight(shown, contentRef, "menu", controller.getState().highlightedIndex);
    const effect0 = Boolean(controller.isOpen());
    const effect0Was = useRef(effect0);
    useEffect(() => {
      const was = effect0Was.current;
      effect0Was.current = effect0;
      if (!effect0 || was) return;
      setLocalOpened(true);
    }, [effect0]);
    const effect1 = Boolean(controller.isOpen());
    const effect1Was = useRef(effect1);
    useEffect(() => {
      const was = effect1Was.current;
      effect1Was.current = effect1;
      if (!effect1 || was) return;
      controller.startOver();
    }, [controller, effect1]);
    const effect2 = controller.getStepKey();
    useFollowing(effect2, () => controller.enterStep(contentRef.current));
    const effect3 = localOpened && !controller.isOpen() && !(narrow === "sheet");
    useEffect(() => {
      if (!effect3) return undefined;
      const release: unknown = afterExit(contentRef.current, () => setLocalOpened(false));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect3]);
    const effect4 = shown && narrow === "sheet";
    useEffect(() => {
      if (!effect4) return undefined;
      const release: unknown = controller.holdSheet(sheetRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect4]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("Menu", undefined, setRef);
    const content = children;
    const { nodes: numbered, items } = MenuContentItems.number(
      content,
      [MenuItem, MenuCheckboxItem, MenuRadioItem],
      [MenuGroup],
    );
    useCollected(controller.setItems, items);
    const overlaid = <OverlayContext.Provider value={overlay}>{numbered}</OverlayContext.Provider>;
    if (!(controller.isOpen() || localOpened)) return null;
    const elementProps = {
      ...domProps<
        ComponentPropsWithoutRef<"div"> & Record<`data-${string}`, string | number | undefined>
      >(controller.getContentProps({ titled: title != null }), {
        ...rest,
        "data-narrow": narrow === "sheet" ? "sheet" : undefined,
        onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => {
          rest.onKeyDown?.(event);
          if (event.defaultPrevented) return;
          tabFrom(controller.openedFromContext() ? undefined : triggerRef)(event);
        },
      }),
      className: cn("wui-menu__content", className),
    } as const;
    return (
      <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
        {asChild ? (
          <Slot ref={overlayNameRef} {...elementProps}>
            {overlaid}
          </Slot>
        ) : (
          <div ref={overlayNameRef} {...elementProps}>
            {narrow === "sheet" ? (
              <div
                ref={sheetRef}
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSheetProps())}
                className="wui-menu__sheet"
              >
                <span aria-hidden="true" className="wui-menu__grip" />
                {title != null ? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTitleProps())}
                    className={cn("wui-menu__title", wholeTitle && "wui-menu__title--whole")}
                  >
                    {title}
                  </div>
                ) : null}
                {controller.getActionRows().map((row) => (
                  <Fragment key={row.key}>
                    {row.parted ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getSeparatorProps(),
                        )}
                        className="wui-menu__separator"
                      />
                    ) : null}
                    {row.kind === "back" ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn("wui-menu__item", "wui-menu__back")}
                      >
                        <span
                          {...domProps<ComponentPropsWithoutRef<"span">>(
                            controller.getItemIconProps(),
                          )}
                          className="wui-menu__icon"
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
                        </span>
                        <span className="wui-sr-only">{drawerStrings.back}</span>
                        <span className="wui-menu__label">{row.label}</span>
                      </div>
                    ) : null}
                    {row.kind === "loading" ? (
                      <div role="status" className="wui-menu__loading">
                        {row.label}
                      </div>
                    ) : null}
                    {row.kind === "link" ? (
                      <a
                        {...domProps<ComponentPropsWithoutRef<"a">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn(
                          "wui-menu__item",
                          row.action?.color === "destructive" && "wui-menu__item--destructive",
                        )}
                      >
                        {row.action?.checked != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIndicatorProps(row.action?.checked),
                            )}
                            className="wui-menu__indicator"
                          >
                            {row.action?.checked ? "✓" : null}
                          </span>
                        ) : null}
                        {row.action?.icon != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__icon"
                          >
                            {row.action?.icon}
                          </span>
                        ) : null}
                        <span className="wui-menu__label">
                          {row.label}
                          {row.help != null ? (
                            <span className="wui-menu__description">{row.help}</span>
                          ) : null}
                        </span>
                        {row.external ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__next"
                          >
                            {"↗"}
                          </span>
                        ) : null}
                      </a>
                    ) : null}
                    {row.kind === "action" ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn(
                          "wui-menu__item",
                          row.action?.color === "destructive" && "wui-menu__item--destructive",
                        )}
                      >
                        {row.action?.checked != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIndicatorProps(row.action?.checked),
                            )}
                            className="wui-menu__indicator"
                          >
                            {row.action?.checked ? "✓" : null}
                          </span>
                        ) : null}
                        {row.action?.icon != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__icon"
                          >
                            {row.action?.icon}
                          </span>
                        ) : null}
                        <span className="wui-menu__label">
                          {row.label}
                          {row.help != null ? (
                            <span className="wui-menu__description">{row.help}</span>
                          ) : null}
                        </span>
                        {row.action?.actions != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className={cn("wui-menu__icon", "wui-menu__next")}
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
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </Fragment>
                ))}
                {overlaid}
              </div>
            ) : (
              <>
                {title != null ? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTitleProps())}
                    className={cn("wui-menu__title", wholeTitle && "wui-menu__title--whole")}
                  >
                    {title}
                  </div>
                ) : null}
                {controller.getActionRows().map((row) => (
                  <Fragment key={row.key}>
                    {row.parted ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getSeparatorProps(),
                        )}
                        className="wui-menu__separator"
                      />
                    ) : null}
                    {row.kind === "back" ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn("wui-menu__item", "wui-menu__back")}
                      >
                        <span
                          {...domProps<ComponentPropsWithoutRef<"span">>(
                            controller.getItemIconProps(),
                          )}
                          className="wui-menu__icon"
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
                        </span>
                        <span className="wui-sr-only">{drawerStrings.back}</span>
                        <span className="wui-menu__label">{row.label}</span>
                      </div>
                    ) : null}
                    {row.kind === "loading" ? (
                      <div role="status" className="wui-menu__loading">
                        {row.label}
                      </div>
                    ) : null}
                    {row.kind === "link" ? (
                      <a
                        {...domProps<ComponentPropsWithoutRef<"a">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn(
                          "wui-menu__item",
                          row.action?.color === "destructive" && "wui-menu__item--destructive",
                        )}
                      >
                        {row.action?.checked != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIndicatorProps(row.action?.checked),
                            )}
                            className="wui-menu__indicator"
                          >
                            {row.action?.checked ? "✓" : null}
                          </span>
                        ) : null}
                        {row.action?.icon != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__icon"
                          >
                            {row.action?.icon}
                          </span>
                        ) : null}
                        <span className="wui-menu__label">
                          {row.label}
                          {row.help != null ? (
                            <span className="wui-menu__description">{row.help}</span>
                          ) : null}
                        </span>
                        {row.external ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__next"
                          >
                            {"↗"}
                          </span>
                        ) : null}
                      </a>
                    ) : null}
                    {row.kind === "action" ? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getActionRowProps(row),
                        )}
                        className={cn(
                          "wui-menu__item",
                          row.action?.color === "destructive" && "wui-menu__item--destructive",
                        )}
                      >
                        {row.action?.checked != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIndicatorProps(row.action?.checked),
                            )}
                            className="wui-menu__indicator"
                          >
                            {row.action?.checked ? "✓" : null}
                          </span>
                        ) : null}
                        {row.action?.icon != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className="wui-menu__icon"
                          >
                            {row.action?.icon}
                          </span>
                        ) : null}
                        <span className="wui-menu__label">
                          {row.label}
                          {row.help != null ? (
                            <span className="wui-menu__description">{row.help}</span>
                          ) : null}
                        </span>
                        {row.action?.actions != null ? (
                          <span
                            {...domProps<ComponentPropsWithoutRef<"span">>(
                              controller.getItemIconProps(),
                            )}
                            className={cn("wui-menu__icon", "wui-menu__next")}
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
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </Fragment>
                ))}
                {overlaid}
              </>
            )}
          </div>
        )}
      </PopupPortal>
    );
  }),
  { displayName: "MenuContent" },
);

export interface MenuItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "closeOnSelect"
    | "color"
    | "description"
    | "dim"
    | "disabled"
    | "icon"
    | "onSelect"
    | "shortcut"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * Not possible for now, yet reached and chosen as ever: it is drawn faintly and says
   * `aria-disabled`, and choosing it can tell why.
   */
  dim?: boolean;
  /** A line of fainter text under its label. */
  description?: string;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text as
   * it is.
   */
  shortcut?: string;
  /** @remarks What choosing it does: `destructive` for what deletes. */
  color?: "default" | "destructive";
  /** Handles the select event. */
  onSelect?: () => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** Visible label of the selectable menu command. */
  children?: ReactNode;
}

export const MenuItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
    {
      disabled = false,
      dim = false,
      description,
      closeOnSelect = true,
      shortcut,
      color: suppliedColor,
      onSelect,
      icon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.MenuItem;
    const color = suppliedColor === undefined ? (configured?.color ?? "default") : suppliedColor;
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuItem");
    const controller = root.controller;
    const index = MenuContentItems.useIndex("MenuItem");
    const platform = useEnvironment("platform");
    const kbdStrings = useGroupStrings("kbd", kbdDefaults);
    const format = useFormat();
    const nameRef = useAccessibleNameRef<HTMLDivElement>("MenuItem", false, ref);
    return (
      <div
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getItemProps(index, {
            disabled: disabled,
            dim: dim,
            closeOnSelect: closeOnSelect,
            onSelect: () => onSelect?.(),
          }),
          rest,
        )}
        className={cn("wui-menu__item", menuItemVariants.color[color], className)}
      >
        {icon != null ? (
          <span
            {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemIconProps())}
            className="wui-menu__icon"
          >
            {icon}
          </span>
        ) : null}
        {icon != null || description != null || shortcut != null ? (
          <>
            <span className="wui-menu__label">
              {children}
              {description != null ? (
                <span className="wui-menu__description">{description}</span>
              ) : null}
            </span>
            {shortcut != null ? (
              <span className="wui-menu__shortcut">
                {isShortcutDefinition(shortcut) ? (
                  <>
                    <span aria-hidden="true">
                      {formatShortcut(shortcut, platform, kbdStrings, format)?.text}
                    </span>
                    <span className="wui-sr-only">
                      {formatShortcut(shortcut, platform, kbdStrings, format)?.label}
                    </span>
                  </>
                ) : (
                  shortcut
                )}
              </span>
            ) : null}
          </>
        ) : (
          children
        )}
      </div>
    );
  }),
  { displayName: "MenuItem" },
);

export interface MenuCheckboxItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "checked"
    | "children"
    | "closeOnSelect"
    | "defaultChecked"
    | "disabled"
    | "onCheckedChange"
    | "onSelect"
    | "shortcut"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text as
   * it is.
   */
  shortcut?: string;
  /** Whether it is checked. With `onCheckedChange`, the owner holds it. */
  checked?: boolean;
  /** The checked at first, while it holds its own state. */
  defaultChecked?: boolean;
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** Handles the select event. */
  onSelect?: () => void;
  children?: ReactNode;
}

export const MenuCheckboxItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuCheckboxItemProps>(function MenuCheckboxItem(
    {
      disabled = false,
      closeOnSelect = true,
      shortcut,
      checked,
      defaultChecked = false,
      onCheckedChange,
      onSelect,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuCheckboxItem");
    const controller = root.controller;
    const index = MenuContentItems.useIndex("MenuCheckboxItem");
    const platform = useEnvironment("platform");
    const kbdStrings = useGroupStrings("kbd", kbdDefaults);
    const format = useFormat();
    const [ownChecked, setOwnChecked] = useState(defaultChecked);
    const nameRef = useAccessibleNameRef<HTMLDivElement>("MenuCheckboxItem", false, ref);
    return (
      <div
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getItemProps(index, {
            type: "checkbox",
            checked: checked ?? ownChecked,
            disabled: disabled,
            closeOnSelect: closeOnSelect,
            onSelect: () => onSelect?.(),
            onCheckedChange: (next: boolean) => {
              setOwnChecked(next);
              onCheckedChange?.(next);
            },
          }),
          rest,
        )}
        className={cn("wui-menu__item", className)}
      >
        <span
          {...domProps<ComponentPropsWithoutRef<"span">>(
            controller.getItemIndicatorProps(checked ?? ownChecked),
          )}
          className="wui-menu__indicator"
        >
          {(checked ?? ownChecked) ? "✓" : null}
        </span>
        {shortcut != null ? (
          <>
            <span className="wui-menu__label">{children}</span>
            {shortcut != null ? (
              <span className="wui-menu__shortcut">
                {isShortcutDefinition(shortcut) ? (
                  <>
                    <span aria-hidden="true">
                      {formatShortcut(shortcut, platform, kbdStrings, format)?.text}
                    </span>
                    <span className="wui-sr-only">
                      {formatShortcut(shortcut, platform, kbdStrings, format)?.label}
                    </span>
                  </>
                ) : (
                  shortcut
                )}
              </span>
            ) : null}
          </>
        ) : (
          children
        )}
      </div>
    );
  }),
  { displayName: "MenuCheckboxItem" },
);

/** One choice of several: checked while it is the one chosen. */
export interface MenuRadioItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "checked" | "children" | "closeOnSelect" | "disabled" | "onSelect" | "shortcut" | "value"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text as
   * it is.
   */
  shortcut?: string;
  /** The value it stands for. */
  value: string;
  /** Whether it is the one chosen. */
  checked?: boolean;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  /** Handles the select event. */
  onSelect?: (value: string) => void;
  /** One choice of several: checked while it is the one chosen. */
  children?: ReactNode;
}

/** One choice of several: checked while it is the one chosen. */
export const MenuRadioItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(
    {
      disabled = false,
      shortcut,
      value,
      checked = false,
      closeOnSelect = true,
      onSelect,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuRadioItem");
    const controller = root.controller;
    const index = MenuContentItems.useIndex("MenuRadioItem");
    const platform = useEnvironment("platform");
    const kbdStrings = useGroupStrings("kbd", kbdDefaults);
    const format = useFormat();
    const nameRef = useAccessibleNameRef<HTMLDivElement>("MenuRadioItem", false, ref);
    useUniqueValue(controller, "Menu", "MenuRadioItem", value);
    return (
      <div
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getItemProps(index, {
            type: "radio",
            checked: checked,
            disabled: disabled,
            closeOnSelect: closeOnSelect,
            onSelect: () => onSelect?.(value),
          }),
          rest,
        )}
        className={cn("wui-menu__item", className)}
      >
        <span
          {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemIndicatorProps(checked))}
          className="wui-menu__indicator"
        >
          {checked ? "●" : null}
        </span>
        <span className="wui-menu__label">{children}</span>
        {shortcut != null ? (
          <span className="wui-menu__shortcut">
            {isShortcutDefinition(shortcut) ? (
              <>
                <span aria-hidden="true">
                  {formatShortcut(shortcut, platform, kbdStrings, format)?.text}
                </span>
                <span className="wui-sr-only">
                  {formatShortcut(shortcut, platform, kbdStrings, format)?.label}
                </span>
              </>
            ) : (
              shortcut
            )}
          </span>
        ) : null}
      </div>
    );
  }),
  { displayName: "MenuRadioItem" },
);

/** A group of items, labelled by the MenuLabel inside it. */
export interface MenuGroupProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Related menu items and their optional label. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** A group of items, labelled by the MenuLabel inside it. */
export const MenuGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuGroupProps>(function MenuGroup(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuGroup");
    const controller = root.controller;
    const partId = useId();
    const [localKey] = useState(partId);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getGroupProps(localKey), rest),
      className,
    } as const;
    return (
      <MenuGroupContext.Provider value={{ key: localKey }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {children}
          </div>
        )}
      </MenuGroupContext.Provider>
    );
  }),
  { displayName: "MenuGroup" },
);

/**
 * A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it
 * names the group.
 */
export interface MenuLabelProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Visible heading for the associated menu items. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it
 * names the group.
 */
export const MenuLabel = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuLabelProps>(function MenuLabel(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuLabel");
    const controller = root.controller;
    const menuGroup = useContext(MenuGroupContext);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getLabelProps(menuGroup?.key), rest),
      className,
    } as const;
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
  { displayName: "MenuLabel" },
);

export interface MenuSeparatorProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const MenuSeparator = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MenuContext), "Menu", "MenuSeparator");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSeparatorProps(), rest)}
        className={cn("wui-menu__separator", className)}
      />
    );
  }),
  { displayName: "MenuSeparator" },
);
