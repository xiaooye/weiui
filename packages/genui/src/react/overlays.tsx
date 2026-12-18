"use client";

/*
 * The overlays' adapters: Dialog, Drawer, Popover, Tooltip, Menu. Opt-in components, so not in
 * `adapters.tsx`: a host that never allows them never loads these (`@weiui/genui/react/extended`
 * brings them). The same plain mapping: each overlay holds its own state, focus and dismissal.
 */

import type { ReactNode } from "react";
import {
  type Adapter,
  Contents,
  collected,
  inlineIn,
  itemAttrs,
  omit,
  open,
  plain,
  withAccessibleName,
} from "./adapters";

/**
 * An overlay's root: it draws no element of its own, so the node's attributes go on a box-less
 * one around it. Its `open` is its state: the trigger opens it, a document may start it open.
 * One that takes `modal` is never modal in a contained interface: the page around it stays usable.
 */
function root(name: string, takesModal = false): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, state, children, container }) => {
      const Root = open(C[name]);
      return (
        <Contents attrs={attrs}>
          <Root
            {...omit(props, "open")}
            {...(takesModal && container !== undefined ? { modal: false } : {})}
            open={state?.value === true}
            onOpenChange={(next: boolean) => state?.set(next)}
          >
            {children}
          </Root>
        </Contents>
      );
    },
  };
}

/**
 * An overlay's trigger: `asChild` merges its state, handlers and ref onto the one Button it holds
 * (`TooltipTrigger` always does, and takes no `asChild`).
 */
function trigger(name: string, asChild = true): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, onlyChild }) => {
      const Trigger = open(C[name]);
      return (
        <Contents attrs={attrs}>
          <Trigger {...props} {...(asChild ? { asChild } : {})}>
            {onlyChild}
          </Trigger>
        </Contents>
      );
    },
  };
}

/** Content named by its `label` (no title part names it). */
function named(name: string, placed = false): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, children, container }) => {
      const Content = open(C[name]);
      return (
        <Content {...withAccessibleName(props)} {...inlineIn(container, placed)} {...attrs}>
          {children}
        </Content>
      );
    },
  };
}

/** `plain`, for an overlay's content that takes `inline`. */
function placedContent(name: string): Adapter {
  return {
    uses: [name],
    render: ({ C, props, attrs, children, container }) => {
      const Content = open(C[name]);
      return (
        <Content {...props} {...inlineIn(container)} {...attrs}>
          {children}
        </Content>
      );
    },
  };
}

export const overlayAdapters: Readonly<Record<string, Adapter>> = {
  Dialog: root("Dialog", true),
  "Dialog.trigger": trigger("DialogTrigger"),
  "Dialog.content": placedContent("DialogContent"),
  "Dialog.title": plain("DialogTitle"),
  "Dialog.description": plain("DialogDescription"),
  "Dialog.close": plain("DialogClose"),
  Drawer: root("Drawer"),
  "Drawer.trigger": trigger("DrawerTrigger"),
  "Drawer.content": named("DrawerContent", true),
  "Drawer.close": plain("DrawerClose"),
  Popover: root("Popover", true),
  "Popover.trigger": trigger("PopoverTrigger"),
  "Popover.content": named("PopoverContent"),
  "Popover.close": plain("PopoverClose"),
  "Popover.arrow": plain("PopoverArrow", false),
  Tooltip: root("Tooltip"),
  "Tooltip.trigger": trigger("TooltipTrigger", false),
  "Tooltip.content": placedContent("TooltipContent"),
  Menu: root("Menu"),
  "Menu.trigger": trigger("MenuTrigger"),
  "Menu.content": {
    uses: ["MenuContent", "MenuItem"],
    collects: ["item"],
    render: ({ C, props, attrs, node, children, items, fireItem, container }) => {
      const Content = open(C.MenuContent);
      const Item = open(C.MenuItem);
      // MenuContent numbers the MenuItem elements among its own children, so an item is drawn
      // here, from its node, in its place; a separator or label renders as any node does.
      const drawn: readonly ReactNode[] = Array.isArray(children) ? children : [];
      const all = items("item");
      return (
        <Content {...props} {...inlineIn(container)} {...attrs}>
          {(typeof node.children === "string" ? [] : node.children).flatMap<ReactNode>(
            (id, index) => {
              const own = all.filter((item) => item.id === id);
              return own.length === 0
                ? [drawn[index]]
                : own.map((item) => (
                    <Item
                      key={item.key}
                      {...item.props}
                      {...itemAttrs(item)}
                      onSelect={() => fireItem(item, "press")}
                    >
                      {item.text}
                    </Item>
                  ));
            },
          )}
        </Content>
      );
    },
  },
  "Menu.item": collected,
  "Menu.separator": plain("MenuSeparator", false),
  "Menu.label": plain("MenuLabel"),
};
