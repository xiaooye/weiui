import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  createDisclosureController,
  type DisclosureClosedContent,
  type DisclosureState,
} from "./disclosure";
import { baseController, type Controller } from "./shared";

export interface SidebarState {
  /** Whether the sidebar is narrowed to its items' icons. */
  collapsed: boolean;
}
export interface SidebarOptions {
  id: string;
  /** @remarks Initial collapsed state when the sidebar manages its own state. */
  defaultCollapsed?: boolean;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a toggle only reports the value
   * it asks for, through `onCollapsedChange`. `getState()` stays the controller's own state.
   */
  collapsed?: () => boolean | undefined;
  /** @remarks Called when the sidebar is requested to collapse or expand. */
  onCollapsedChange?: (collapsed: boolean) => void;
}
export interface SidebarItemOptions {
  /** The item stands for the page being shown. */
  active?: boolean;
  /**
   * The item's name, for while the sidebar is collapsed: its label is hidden then, and this
   * becomes its tooltip — and its accessible name.
   */
  label?: string;
}
export interface SidebarController extends Controller<SidebarState> {
  /** Whether the sidebar is collapsed: the owner's value, when it holds one. */
  isCollapsed(): boolean;
  setCollapsed(collapsed: boolean): void;
  toggle(): void;
  getRootProps(): WeiDOMProps;
  /** The button that collapses and expands the sidebar. */
  getTriggerProps(): WeiDOMProps;
  /** The sidebar's top block: a logo, a title, a search. Marks the part, nothing else. */
  getHeaderProps(): WeiDOMProps;
  /** The block that holds the groups and items, and keeps its own place when the page is long. */
  getContentProps(): WeiDOMProps;
  /** The sidebar's bottom block: an account, a version. Marks the part, nothing else. */
  getFooterProps(): WeiDOMProps;
  /** A group of items; with a `key`, labelled by the group label made with the same `key`. */
  getGroupProps(key?: string | number): WeiDOMProps;
  /** A group's heading; with a `key`, it names the group made with the same `key`. */
  getGroupLabelProps(key?: string | number): WeiDOMProps;
  getItemProps(item?: SidebarItemOptions): WeiDOMProps;
}

export function createSidebarController(options: SidebarOptions): SidebarController {
  const ids = createIds("sidebar", options.id);
  const store = createStore<SidebarState>({ collapsed: options.defaultCollapsed ?? false });
  const isCollapsed = () => options.collapsed?.() ?? store.getState().collapsed;
  const setCollapsed = (collapsed: boolean) => {
    const held = options.collapsed?.();
    if ((held ?? store.getState().collapsed) === collapsed) return;
    if (held === undefined) store.setState({ collapsed });
    options.onCollapsedChange?.(collapsed);
  };
  const toggle = () => setCollapsed(!isCollapsed());
  const state = () => (isCollapsed() ? "collapsed" : "expanded");
  return {
    ...baseController(store),
    isCollapsed,
    setCollapsed,
    toggle,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("sidebar", "root", { state: state() }),
        id: ids.root,
        "data-collapsed": isCollapsed() ? "" : undefined,
      },
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("sidebar", "trigger", { state: state() }),
        type: "button",
        // What the trigger changes is the whole sidebar: it is expanded, or narrowed to icons.
        "aria-expanded": !isCollapsed(),
        "aria-controls": ids.root,
      },
      listeners: { click: toggle },
    }),
    getHeaderProps: () => ({ attributes: semanticPart("sidebar", "header") }),
    getContentProps: () => ({ attributes: semanticPart("sidebar", "content") }),
    getFooterProps: () => ({ attributes: semanticPart("sidebar", "footer") }),
    getGroupProps: (key) => ({
      attributes: {
        ...semanticPart("sidebar", "group"),
        role: "group",
        // Only a group with a key has a label to point at: a dangling reference names nothing.
        ...(key === undefined ? {} : { "aria-labelledby": ids.part("groupLabel", key) }),
      },
    }),
    getGroupLabelProps: (key) => ({
      attributes: {
        ...semanticPart("sidebar", "groupLabel"),
        ...(key === undefined ? {} : { id: ids.part("groupLabel", key) }),
      },
    }),
    getItemProps: ({ active = false, label } = {}) => {
      const attributes: Record<string, string> = {};
      // Only what the item has: an attribute it has not would erase the owner's own.
      if (active) {
        attributes["data-active"] = "";
        attributes["aria-current"] = "page";
      }
      if (isCollapsed() && label) attributes.title = label;
      return { attributes: { ...semanticPart("sidebar", "item"), ...attributes } };
    },
  };
}

export interface SidebarSubmenuOptions {
  id: string;
  /** @remarks Initial expanded state when the submenu manages its own state. */
  defaultOpen?: boolean;
  /** The owner's value, for an owner that holds the state itself; as `DisclosureOptions.open`. */
  open?: () => boolean | undefined;
  /** @remarks Called when an interaction requests opening or closing the submenu. */
  onOpenChange?: (open: boolean) => void;
  /** How the closed submenu's items are kept out of reach; see `DisclosureClosedContent`. */
  closedContent?: DisclosureClosedContent;
}
/** A group of items in a sidebar that its own button shows and hides. */
export interface SidebarSubmenuController extends Controller<DisclosureState> {
  /** Whether the submenu is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  setOpen(open: boolean): void;
  toggle(): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  /** The chevron in the trigger, turned while the submenu is open. */
  getIndicatorProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
}

export function createSidebarSubmenuController(
  options: SidebarSubmenuOptions,
): SidebarSubmenuController {
  const ids = createIds("sidebar", options.id);
  const disclosure = createDisclosureController({ ...options, component: "sidebar" });
  const { isOpen } = disclosure;
  const state = () => (isOpen() ? "open" : "closed");
  // The stylesheet turns the chevron by this; its name predates `data-state`.
  const openFlag = () => (isOpen() ? "" : undefined);
  return {
    getState: disclosure.getState,
    subscribe: disclosure.subscribe,
    isOpen,
    setOpen: disclosure.setOpen,
    toggle: disclosure.toggle,
    getRootProps: () => ({ attributes: semanticPart("sidebar", "submenu", { state: state() }) }),
    getTriggerProps: () => {
      const trigger = disclosure.getTriggerProps();
      return {
        ...trigger,
        attributes: {
          ...trigger.attributes,
          ...semanticPart("sidebar", "submenuTrigger", { state: state() }),
          type: "button",
          "data-open": openFlag(),
        },
      };
    },
    getIndicatorProps: () => ({
      attributes: {
        ...semanticPart("sidebar", "submenuIndicator", { state: state() }),
        "aria-hidden": true,
        "data-open": openFlag(),
      },
    }),
    getContentProps: () => {
      const { attributes } = disclosure.getContentProps();
      return {
        attributes: {
          ...attributes,
          ...semanticPart("sidebar", "submenuContent", { state: state() }),
          role: "group",
          "aria-labelledby": ids.part("trigger"),
        },
      };
    },
  };
}
