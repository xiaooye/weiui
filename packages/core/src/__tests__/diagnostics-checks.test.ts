/*
 * What needs no page: the DOM checks themselves (`diagnosePart`) are tested where there is one, in
 * each runtime's `diagnostics` test.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blueprints, isUniqueValuePart, partChecks, planBlueprints } from "../blueprint";
import { resetDiagnostics } from "../diagnostics";
import { outsideRootMessage, registerUniqueValue } from "../diagnostics-checks";
import { componentSpecs } from "../spec/spec.generated";

let warn: ReturnType<typeof vi.spyOn>;
const reported = () => warn.mock.calls.map((call: unknown[]) => String(call[0]).slice(0, 14));

beforeEach(() => {
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
});

describe("registerUniqueValue", () => {
  it("WUI107 while two items of one group hold one value, and not across groups", () => {
    const group = {};
    const leave = registerUniqueValue(group, "Tabs", "TabsTrigger", "a");
    registerUniqueValue({}, "Tabs", "TabsTrigger", "a");
    registerUniqueValue(group, "Tabs", "TabsTrigger", "b");
    expect(reported()).toEqual([]);
    leave();
    registerUniqueValue(group, "Tabs", "TabsTrigger", "a");
    expect(reported()).toEqual([]);
    registerUniqueValue(group, "Tabs", "TabsTrigger", "a");
    expect(reported()).toEqual(["[WeiUI WUI107]"]);
  });
});

describe("outsideRootMessage", () => {
  it("names the root, the part and the package", () => {
    expect(outsideRootMessage("Tabs", "TabsTrigger", "@weiui/vue")).toBe(
      "Tabs compound components must be used within <Tabs>, but TabsTrigger was rendered outside it. How to fix it: render it inside <Tabs>, for example <Tabs>…<TabsTrigger />…</Tabs>, and check that two copies of @weiui/vue are not installed.",
    );
  });
});

describe("partChecks: which checks a part's element gets, read off its plan", () => {
  // The kinds of every named type, as a generator reads them: enough here to be strings.
  const plans = planBlueprints(blueprints, componentSpecs, () => ["string"]);
  const checksOf = (component: string, part: string) => {
    const plan = plans.find((each) => each.name === component);
    const found = plan?.parts.find((each) => each.name === part);
    if (plan === undefined || found === undefined) throw new Error(`no ${component} ${part}`);
    return { checks: partChecks(plan, found), unique: isUniqueValuePart(found) };
  };

  it("a button is named, an input labelled, a dialog's content named by its title", () => {
    expect(checksOf("Button", "Button").checks).toMatchObject({
      checks: { name: "Button", visible: "Button" },
      unlessAsChild: true,
    });
    expect(checksOf("Input", "Input").checks?.checks).toEqual({
      label: "Input",
      visible: "Input",
    });
    expect(checksOf("Dialog", "DialogContent").checks?.checks).toEqual({
      overlay: ["Dialog", "DialogTitle"],
    });
    expect(checksOf("Tooltip", "TooltipTrigger").checks?.checks).toEqual({ trigger: true });
    expect(checksOf("Dialog", "DialogTitle").checks).toBeUndefined();
  });

  it("plans image, timing, label and item checks for the parts that need them", () => {
    expect(checksOf("Avatar", "Avatar").checks?.checks).toEqual({ image: "Avatar" });
    expect(checksOf("Avatar", "AvatarImage").checks?.checks).toEqual({ image: "AvatarImage" });
    expect(checksOf("StreamingText", "StreamingText").checks?.checks).toEqual({
      image: "StreamingText",
    });
    expect(checksOf("Toast", "Toast").checks?.checks).toEqual({ timing: "Toast" });
    expect(checksOf("Popover", "PopoverContent").checks?.checks).toEqual({
      overlay: ["Popover"],
    });
    expect(checksOf("CommandPalette", "CommandPalette").checks?.checks).toEqual({
      overlay: ["CommandPalette"],
      name: "CommandPalette",
      visible: "CommandPalette",
    });
    for (const component of ["DatePicker", "InputNumber", "FileUpload", "Slider"]) {
      expect(checksOf(component, component).checks?.checks).toEqual({
        label: component,
        visible: component,
      });
    }
    for (const component of ["AutoComplete", "MultiSelect"]) {
      expect(checksOf(component, component).checks?.checks).toEqual({
        name: component,
        label: component,
        visible: component,
      });
    }
    expect(checksOf("TreeView", "TreeView").checks?.checks).toEqual({
      name: "TreeView",
      visible: "TreeView",
    });
    for (const [component, part] of [
      ["Menu", "MenuItem"],
      ["Menu", "MenuCheckboxItem"],
      ["Menu", "MenuRadioItem"],
      ["Select", "SelectItem"],
      ["Combobox", "ComboboxItem"],
      ["Tabs", "TabsTrigger"],
    ] as const) {
      expect(checksOf(component, part).checks?.checks).toEqual({ name: part, visible: part });
    }
    expect(checksOf("Select", "SelectTrigger").checks?.checks).toEqual({
      label: "SelectTrigger",
      visible: "SelectTrigger",
    });
  });

  it("a tab's trigger is one choice of its group; its list is not", () => {
    expect(checksOf("Tabs", "TabsTrigger").unique).toBe(true);
    expect(checksOf("Tabs", "TabsList").unique).toBe(false);
  });
});
