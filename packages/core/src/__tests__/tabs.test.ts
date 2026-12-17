import { describe, expect, it, vi } from "vitest";
import {
  createTabsController,
  type PartElement,
  partSelector,
  type TabsListOptions,
  type TabsOptions,
} from "../index";

/**
 * A page of one tabs component, as far as the controller reads it: the root, its list, and the
 * tabs inside. Clicking a tab does what clicking it on a page does: runs the tab's click listener.
 */
function page(values: readonly string[], options: Partial<TabsOptions> = {}) {
  const controller = createTabsController({ id: "t", defaultValue: values[0], ...options });
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return [...tabs, ...foreign];
    },
  };
  const list: PartElement = { focus: vi.fn(), closest: () => root, querySelectorAll: () => [] };
  const tab = (value: string, owner: unknown) => ({
    focus: vi.fn(),
    click: vi.fn(() => controller.getTriggerProps(value).listeners?.click?.({})),
    closest: () => owner,
    querySelectorAll: () => [],
  });
  const tabs = values.map((value) => tab(value, root));
  const foreign = [tab("nested", {})];
  const press = (key: string, target: unknown, listOptions?: TabsListOptions) => {
    const event = { key, target, currentTarget: list, preventDefault: vi.fn() };
    controller.getListProps(listOptions).listeners?.keydown?.(event);
    return event;
  };
  return { controller, tabs, foreign, asked, press };
}

describe("tabs: keyboard", () => {
  it("walks the tabs with the arrow keys, Home and End, wrapping around", () => {
    const { tabs, press } = page(["a", "b", "c"], { activationMode: "manual" });
    const [a, b, c] = tabs;

    expect(press("ArrowRight", a).preventDefault).toHaveBeenCalled();
    expect(b?.focus).toHaveBeenCalledTimes(1);
    press("End", a);
    expect(c?.focus).toHaveBeenCalledTimes(1);
    press("ArrowRight", c);
    expect(a?.focus).toHaveBeenCalledTimes(1);
    press("ArrowLeft", a);
    expect(c?.focus).toHaveBeenCalledTimes(2);
    press("Home", c);
    expect(a?.focus).toHaveBeenCalledTimes(2);
  });

  it("selects the tab it moves to, unless activation is manual", () => {
    const automatic = page(["a", "b"]);
    automatic.press("ArrowRight", automatic.tabs[0]);
    expect(automatic.tabs[1]?.click).toHaveBeenCalledTimes(1);
    expect(automatic.controller.isSelected("b")).toBe(true);

    const manual = page(["a", "b"], { activationMode: "manual" });
    manual.press("ArrowRight", manual.tabs[0]);
    expect(manual.tabs[1]?.focus).toHaveBeenCalledTimes(1);
    expect(manual.tabs[1]?.click).not.toHaveBeenCalled();
    expect(manual.controller.isSelected("a")).toBe(true);
  });

  it("follows the orientation: up and down for a vertical list", () => {
    const { tabs, press } = page(["a", "b"], { orientation: "vertical" });
    expect(press("ArrowRight", tabs[0]).preventDefault).not.toHaveBeenCalled();
    press("ArrowDown", tabs[0]);
    expect(tabs[1]?.focus).toHaveBeenCalledTimes(1);
    press("ArrowUp", tabs[1]);
    expect(tabs[0]?.focus).toHaveBeenCalledTimes(1);
  });

  it("stops at either end when it may not wrap, and leaves the key alone there", () => {
    const { tabs, press } = page(["a", "b", "c"], { loop: false });
    expect(press("ArrowRight", tabs[2]).preventDefault).not.toHaveBeenCalled();
    expect(press("ArrowLeft", tabs[0]).preventDefault).not.toHaveBeenCalled();
    expect(press("Home", tabs[0]).preventDefault).not.toHaveBeenCalled();
    for (const tab of tabs) expect(tab.focus).not.toHaveBeenCalled();
    press("ArrowRight", tabs[1]);
    expect(tabs[2]?.focus).toHaveBeenCalledTimes(1);
  });

  it("takes a list's own options over the component's", () => {
    const { tabs, press } = page(["a", "b"]);
    press("ArrowDown", tabs[0], { orientation: "vertical", activationMode: "manual" });
    expect(tabs[1]?.focus).toHaveBeenCalledTimes(1);
    expect(tabs[1]?.click).not.toHaveBeenCalled();
    expect(press("ArrowRight", tabs[1], { loop: false }).preventDefault).not.toHaveBeenCalled();
  });

  it("reads options given as accessors when a key is pressed", () => {
    let orientation: "horizontal" | "vertical" = "horizontal";
    const { tabs, press } = page(["a", "b"], { orientation: () => orientation });
    orientation = "vertical";
    press("ArrowDown", tabs[0]);
    expect(tabs[1]?.focus).toHaveBeenCalledTimes(1);
  });

  it("asks only for tabs that can take focus, and skips a nested tabs component's", () => {
    const { tabs, foreign, asked, press } = page(["a", "b"]);
    press("End", tabs[0]);
    expect(asked).toEqual([`${partSelector("tabs", "trigger")}:not([disabled])`]);
    expect(tabs[1]?.focus).toHaveBeenCalledTimes(1);
    expect(foreign[0]?.focus).not.toHaveBeenCalled();
  });

  it("leaves a key alone when it is pressed anywhere but on a tab, and other keys too", () => {
    const { tabs, press } = page(["a", "b"]);
    expect(press("ArrowRight", { somewhere: "else" }).preventDefault).not.toHaveBeenCalled();
    expect(press("Enter", tabs[0]).preventDefault).not.toHaveBeenCalled();
    for (const tab of tabs) expect(tab.focus).not.toHaveBeenCalled();
  });
});

describe("tabs: who holds the state", () => {
  it("holds it itself by default, and reports a change once", () => {
    const onValueChange = vi.fn();
    const controller = createTabsController({ id: "t", defaultValue: "a", onValueChange });
    controller.select("b");
    controller.select("b");
    expect(controller.getState().value).toBe("b");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith("b");
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held = "a";
    const onValueChange = vi.fn();
    const controller = createTabsController({ id: "t", value: () => held, onValueChange });
    const before = controller.getState();

    controller.getTriggerProps("b").listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith("b");
    expect(controller.isSelected("b")).toBe(false);
    expect(controller.getState()).toBe(before);

    controller.select("a");
    expect(onValueChange).toHaveBeenCalledTimes(1);

    held = "b";
    expect(controller.getTriggerProps("b").attributes).toMatchObject({
      "aria-selected": true,
      tabindex: 0,
    });
    expect(controller.getContentProps("a").attributes).toMatchObject({ hidden: true });
  });

  it("does not select a disabled tab", () => {
    const controller = createTabsController({ id: "t", defaultValue: "a" });
    controller.getTriggerProps("b", true).listeners?.click?.({});
    expect(controller.isSelected("a")).toBe(true);
  });
});

describe("tabs: semantics", () => {
  it("keeps its output for a runtime that sets no new option", () => {
    const controller = createTabsController({ id: "t", defaultValue: "a" });
    expect(controller.getRootProps().attributes).toEqual({
      "data-wui-component": "tabs",
      "data-part": "root",
      "data-orientation": "horizontal",
      id: "t",
    });
    expect(controller.getListProps().attributes).toEqual({
      "data-wui-component": "tabs",
      "data-part": "list",
      "data-orientation": "horizontal",
      role: "tablist",
      "aria-orientation": "horizontal",
    });
  });

  it("links each tab and its panel, and lets only the selected tab take Tab focus", () => {
    const controller = createTabsController({ id: "t", defaultValue: "a" });
    const tab = controller.getTriggerProps("a").attributes;
    const panel = controller.getContentProps("a").attributes;
    expect(tab?.["aria-controls"]).toBe(panel?.id);
    expect(panel?.["aria-labelledby"]).toBe(tab?.id);
    expect(tab).toMatchObject({ role: "tab", "aria-selected": true, tabindex: 0 });
    expect(controller.getTriggerProps("b").attributes).toMatchObject({ tabindex: -1 });
    expect(panel).toMatchObject({ role: "tabpanel", hidden: false });
  });

  it("describes a list, and its tabs, by the list's own orientation", () => {
    const controller = createTabsController({ id: "t" });
    const vertical = { orientation: "vertical" } as const;
    expect(controller.getListProps(vertical).attributes).toMatchObject({
      "aria-orientation": "vertical",
      "data-orientation": "vertical",
    });
    expect(controller.getTriggerProps("a", false, vertical).attributes).toMatchObject({
      "data-orientation": "vertical",
    });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-orientation": "horizontal",
    });
  });
});
