"use client";

/*
 * Group B's adapters, navigation and page chrome: Breadcrumb, AppBar, BottomNav, Sidebar,
 * SidebarSubMenu, SpeedDial. Plain mapping, as `adapters.tsx`: an item that acts fires its `press`
 * event, as a Button does; a state a component owns (`collapsed`, `open`) is the node's state.
 */

import {
  type Adapter,
  collected,
  itemAttrs,
  omit,
  open,
  plain,
  withAccessibleName,
} from "./adapters";

/** `<Name>` that fires its node's `press` when it is pressed: a page of a navigation, an action. */
function pressable(name: string, takesChildren = true): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, children, fire }) => {
      const Component = open(C[name]);
      return (
        <Component {...props} {...attrs} onClick={() => fire("press")}>
          {takesChildren ? children : undefined}
        </Component>
      );
    },
  };
}

/** A component with its own state, drawn as `<Name {state} on{State}Change>`. */
function owning(name: string, state: string, change: string): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, state: owned, children }) => {
      const Component = open(C[name]);
      return (
        <Component
          {...withAccessibleName(omit(props, state))}
          {...attrs}
          {...{ [state]: owned?.value === true, [change]: (next: boolean) => owned?.set(next) }}
        >
          {children}
        </Component>
      );
    },
  };
}

export const navigationAdapters: Readonly<Record<string, Adapter>> = {
  Breadcrumb: plain("Breadcrumb"),
  "Breadcrumb.item": plain("BreadcrumbItem"),
  "Breadcrumb.separator": plain("BreadcrumbSeparator", false),
  AppBar: plain("AppBar"),
  "AppBar.brand": plain("AppBarBrand"),
  "AppBar.nav": {
    uses: ["AppBarNav"],
    render: ({ C, props, attrs, children }) => {
      const Nav = open(C.AppBarNav);
      return (
        <Nav {...withAccessibleName(props)} {...attrs}>
          {children}
        </Nav>
      );
    },
  },
  "AppBar.link": pressable("AppBarLink"),
  "AppBar.actions": plain("AppBarActions"),
  BottomNav: plain("BottomNav"),
  "BottomNav.item": pressable("BottomNavItem", false),
  Sidebar: owning("Sidebar", "collapsed", "onCollapsedChange"),
  "Sidebar.trigger": plain("SidebarTrigger", false),
  "Sidebar.header": plain("SidebarHeader"),
  "Sidebar.content": plain("SidebarContent"),
  "Sidebar.footer": plain("SidebarFooter"),
  "Sidebar.group": plain("SidebarGroup"),
  "Sidebar.groupLabel": plain("SidebarGroupLabel"),
  "Sidebar.item": pressable("SidebarItem"),
  SidebarSubMenu: {
    uses: ["SidebarSubMenu"],
    render: ({ C, props, attrs, state, children }) => {
      const SubMenu = open(C.SidebarSubMenu);
      return (
        <SubMenu
          {...omit(props, "open")}
          {...attrs}
          open={state?.value === true}
          onOpenChange={(next: boolean) => state?.set(next)}
        >
          {children}
        </SubMenu>
      );
    },
  },
  "SidebarSubMenu.item": pressable("SidebarItem"),
  SpeedDial: {
    uses: ["SpeedDial", "SpeedDialAction"],
    collects: ["action"],
    render: ({ C, props, attrs, state, items, fireItem }) => {
      const SpeedDial = open(C.SpeedDial);
      const Action = open(C.SpeedDialAction);
      // SpeedDial's menu numbers the action elements among its children, so an action is drawn
      // here, from its node, in its place.
      return (
        <SpeedDial
          {...omit(props, "open")}
          {...attrs}
          open={state?.value === true}
          onOpenChange={(next: boolean) => state?.set(next)}
        >
          {items("action").map((action) => (
            <Action
              key={action.key}
              {...action.props}
              {...itemAttrs(action)}
              onClick={() => fireItem(action, "press")}
            >
              {action.text}
            </Action>
          ))}
        </SpeedDial>
      );
    },
  },
  "SpeedDial.action": collected,
};
