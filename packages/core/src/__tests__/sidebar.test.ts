import { describe, expect, it, vi } from "vitest";
import { createSidebarController, createSidebarSubmenuController } from "../index";

describe("sidebar: collapsing", () => {
  it("starts expanded, and its trigger collapses it", () => {
    const onCollapsedChange = vi.fn();
    const sidebar = createSidebarController({ id: "nav", onCollapsedChange });
    expect(sidebar.getRootProps().attributes).toMatchObject({
      "data-wui-component": "sidebar",
      "data-part": "root",
      "data-state": "expanded",
      id: "nav",
      "data-collapsed": undefined,
    });
    sidebar.getTriggerProps().listeners?.click?.({});
    expect(sidebar.isCollapsed()).toBe(true);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(sidebar.getRootProps().attributes).toMatchObject({
      "data-state": "collapsed",
      "data-collapsed": "",
    });
  });

  it("says on its trigger whether it is expanded, and that the trigger controls it", () => {
    const sidebar = createSidebarController({ id: "nav", defaultCollapsed: true });
    expect(sidebar.getTriggerProps().attributes).toMatchObject({
      "data-part": "trigger",
      type: "button",
      "aria-expanded": false,
      "aria-controls": sidebar.getRootProps().attributes?.id,
    });
    sidebar.toggle();
    expect(sidebar.getTriggerProps().attributes?.["aria-expanded"]).toBe(true);
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: boolean | undefined = true;
    const onCollapsedChange = vi.fn();
    const sidebar = createSidebarController({
      id: "nav",
      collapsed: () => held,
      onCollapsedChange,
    });
    const before = sidebar.getState();
    sidebar.toggle();
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(sidebar.isCollapsed()).toBe(true);
    expect(sidebar.getState()).toBe(before);
    sidebar.setCollapsed(true);
    expect(onCollapsedChange).toHaveBeenCalledTimes(1);
    held = false;
    expect(sidebar.getTriggerProps().attributes?.["aria-expanded"]).toBe(true);
  });
});

describe("sidebar: items", () => {
  it("marks the current page, and adds nothing for any other", () => {
    const sidebar = createSidebarController({ id: "nav" });
    expect(sidebar.getItemProps({ active: true }).attributes).toMatchObject({
      "data-part": "item",
      "data-active": "",
      "aria-current": "page",
    });
    const plain = sidebar.getItemProps().attributes;
    expect(plain).not.toHaveProperty("data-active");
    expect(plain).not.toHaveProperty("aria-current");
    expect(plain).not.toHaveProperty("title");
  });

  it("names an item by its title only while the labels are hidden", () => {
    const sidebar = createSidebarController({ id: "nav" });
    expect(sidebar.getItemProps({ label: "Home" }).attributes).not.toHaveProperty("title");
    sidebar.toggle();
    expect(sidebar.getItemProps({ label: "Home" }).attributes?.title).toBe("Home");
    expect(sidebar.getItemProps({ label: "" }).attributes).not.toHaveProperty("title");
  });

  it("gives its groups a role", () => {
    const sidebar = createSidebarController({ id: "nav" });
    expect(sidebar.getGroupProps().attributes).toMatchObject({
      role: "group",
      "data-part": "group",
    });
    expect(sidebar.getGroupProps().attributes).not.toHaveProperty("aria-labelledby");
  });

  it("marks its header, content and footer, and names a group by its label", () => {
    const sidebar = createSidebarController({ id: "nav" });
    for (const [part, props] of [
      ["header", sidebar.getHeaderProps()],
      ["content", sidebar.getContentProps()],
      ["footer", sidebar.getFooterProps()],
    ] as const)
      expect(props.attributes).toEqual({ "data-wui-component": "sidebar", "data-part": part });
    const label = sidebar.getGroupLabelProps("main").attributes;
    expect(label).toMatchObject({ "data-part": "groupLabel" });
    expect(sidebar.getGroupProps("main").attributes?.["aria-labelledby"]).toBe(label?.id);
    expect(sidebar.getGroupLabelProps().attributes).not.toHaveProperty("id");
  });
});

describe("sidebar: a submenu", () => {
  it("opens and closes from its trigger, which says so", () => {
    const onOpenChange = vi.fn();
    const submenu = createSidebarSubmenuController({ id: "s", onOpenChange });
    const trigger = () => submenu.getTriggerProps().attributes;
    expect(trigger()).toMatchObject({
      "data-wui-component": "sidebar",
      "data-part": "submenuTrigger",
      type: "button",
      "aria-expanded": false,
      "data-open": undefined,
    });
    submenu.getTriggerProps().listeners?.click?.({});
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger()).toMatchObject({ "aria-expanded": true, "data-open": "" });
    expect(submenu.getIndicatorProps().attributes).toMatchObject({
      "aria-hidden": true,
      "data-open": "",
      "data-state": "open",
    });
    expect(submenu.getRootProps().attributes?.["data-part"]).toBe("submenu");
  });

  it("is a group named by its trigger", () => {
    const submenu = createSidebarSubmenuController({ id: "s", defaultOpen: true });
    const content = submenu.getContentProps().attributes;
    expect(content).toMatchObject({
      "data-part": "submenuContent",
      role: "group",
      "aria-labelledby": submenu.getTriggerProps().attributes?.id,
      hidden: false,
    });
    expect(submenu.getTriggerProps().attributes?.["aria-controls"]).toBe(content?.id);
    expect(submenu.getContentProps().listeners).toBeUndefined();
  });

  it("points at its items only while they are there, when they are not rendered closed", () => {
    const submenu = createSidebarSubmenuController({ id: "s", closedContent: "unmounted" });
    expect(submenu.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    submenu.toggle();
    expect(submenu.getTriggerProps().attributes?.["aria-controls"]).toBe("s-content");
    expect(submenu.getContentProps().attributes).not.toHaveProperty("hidden");
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    const onOpenChange = vi.fn();
    const submenu = createSidebarSubmenuController({ id: "s", open: () => true, onOpenChange });
    submenu.toggle();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(submenu.isOpen()).toBe(true);
  });
});
