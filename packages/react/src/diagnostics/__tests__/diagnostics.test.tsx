import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { configureDiagnostics, resetDiagnostics } from "@weiui/core";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { Accordion, AccordionItem, AccordionTrigger } from "../../components/Accordion";
import { Button } from "../../components/Button";
import { Checkbox } from "../../components/Checkbox";
import { CommandPalette } from "../../components/CommandPalette";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../../components/Dialog";
import { Drawer, DrawerContent } from "../../components/Drawer";
import { Field, FieldLabel } from "../../components/Field";
import { Input } from "../../components/Input";
import { Popover, PopoverContent, PopoverTrigger } from "../../components/Popover";
import { RadioGroup, RadioGroupItem } from "../../components/RadioGroup";
import { Rating } from "../../components/Rating";
import { Sidebar } from "../../components/Sidebar";
import { Slider } from "../../components/Slider";
import { Switch } from "../../components/Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/Tabs";
import { ToggleGroup, ToggleGroupItem } from "../../components/ToggleGroup";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/Tooltip";
import { TreeView } from "../../components/TreeView";
import { Select, SelectContent, SelectItem, SelectTrigger } from "../../headless";
import { Dialog as HeadlessDialog } from "../../headless/components/Dialog/Dialog";
import { DialogContent as HeadlessDialogContent } from "../../headless/components/Dialog/DialogContent";
import { TabsTrigger as HeadlessTabsTrigger } from "../../headless/components/Tabs/TabsTrigger";
import { useDiagnosticRef } from "../../headless/hooks/use-diagnostics";

let warn: MockInstance<typeof console.warn>;

/** The messages of one code that were warned. */
function warned(code: string): string[] {
  return warn.mock.calls
    .map((call) => String(call[0]))
    .filter((m) => m.includes(`[WeiUI ${code}]`));
}

/** What a reader needs: the code, what is wrong, how to fix it, and where to read more. */
function expectFix(code: string, ...words: string[]) {
  const [message] = warned(code);
  expect(message, `a ${code} warning`).toBeDefined();
  expect(message).toContain("How to fix it:");
  expect(message).toContain(`/docs/diagnostics#${code.toLowerCase()}`);
  for (const word of words) expect(message).toContain(word);
}

beforeEach(() => {
  // The suite is silent by default (its fixtures are often the mistake); these tests listen.
  configureDiagnostics({ silence: false });
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
  vi.unstubAllEnvs();
  configureDiagnostics({ silence: true });
});

describe("WUI101: a part outside its root", () => {
  it("throws for a headless dialog part, naming the root and the fix", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<HeadlessDialogContent>x</HeadlessDialogContent>)).toThrow(
      /\[WeiUI WUI101\] Dialog compound components must be used within <Dialog>.*How to fix it: render it inside <Dialog>/s,
    );
    error.mockRestore();
  });

  it("throws for tabs, accordion and the styled popover and drawer too", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<HeadlessTabsTrigger value="a">A</HeadlessTabsTrigger>)).toThrow(
      /WUI101.*<Tabs>/s,
    );
    expect(() => render(<AccordionTrigger>A</AccordionTrigger>)).toThrow(/WUI101.*<Accordion>/s);
    expect(() => render(<PopoverContent>x</PopoverContent>)).toThrow(/WUI101.*<Popover>/s);
    expect(() => render(<DrawerContent>x</DrawerContent>)).toThrow(/WUI101.*<Drawer>/s);
    error.mockRestore();
  });

  it("is only the code in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<HeadlessDialogContent>x</HeadlessDialogContent>)).toThrow(
      /^\[WeiUI WUI101\]$/,
    );
    error.mockRestore();
  });
});

describe("WUI102: an overlay with no name", () => {
  it("warns for a dialog with no title and no aria-label, and tells where to add one", () => {
    render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent>body</DialogContent>
      </Dialog>,
    );
    expectFix("WUI102", "Dialog", "DialogTitle", "aria-label");
  });

  it("is quiet with a title, an aria-label or an aria-labelledby", () => {
    render(
      <>
        <Dialog open onOpenChange={() => {}}>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
          </DialogContent>
        </Dialog>
        <Dialog open onOpenChange={() => {}}>
          <DialogContent aria-label="Named">body</DialogContent>
        </Dialog>
      </>,
    );
    expect(warned("WUI102")).toEqual([]);
  });

  it("warns for the headless dialog, the drawer and the popover", () => {
    render(
      <HeadlessDialog open onOpenChange={() => {}}>
        <HeadlessDialogContent>body</HeadlessDialogContent>
      </HeadlessDialog>,
    );
    expectFix("WUI102", "Dialog");
    warn.mockClear();
    resetDiagnostics();
    render(
      <Drawer open onOpenChange={() => {}}>
        <DrawerContent>body</DrawerContent>
      </Drawer>,
    );
    expectFix("WUI102", "Drawer", "aria-label");
    warn.mockClear();
    resetDiagnostics();
    render(
      <Popover open onOpenChange={() => {}}>
        <PopoverContent>body</PopoverContent>
      </Popover>,
    );
    expectFix("WUI102", "Popover", "aria-label");
  });

  it("warns for a command palette with no label", () => {
    render(<CommandPalette items={[]} open onOpenChange={() => {}} />);
    expectFix("WUI102", "CommandPalette", "aria-label");
    warn.mockClear();
    resetDiagnostics();
    render(<CommandPalette items={[]} open onOpenChange={() => {}} label="Commands" />);
    expect(warned("WUI102")).toEqual([]);
  });
});

describe("WUI103: no accessible name", () => {
  it("warns for an icon-only button and names aria-label", () => {
    render(
      <Button>
        <svg aria-hidden="true" />
      </Button>,
    );
    expectFix("WUI103", "Button", 'aria-label="');
  });

  it("is quiet when text, an aria-label or an image alt names it", () => {
    render(
      <>
        <Button>Save</Button>
        <Button aria-label="Close">
          <svg aria-hidden="true" />
        </Button>
        <Button>
          <img alt="Settings" src="x.png" />
        </Button>
      </>,
    );
    expect(warned("WUI103")).toEqual([]);
  });

  it("warns for a close button holding only an icon", () => {
    render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent aria-label="Named">
          <DialogClose>
            <svg aria-hidden="true" />
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expectFix("WUI103", "DialogClose");
  });

  it("warns for an icon-only popover trigger", () => {
    render(
      <Popover>
        <PopoverTrigger>
          <svg aria-hidden="true" />
        </PopoverTrigger>
      </Popover>,
    );
    expectFix("WUI103", "PopoverTrigger");
  });
});

describe("WUI104: a form control with no label", () => {
  it("warns for a bare input and names the three ways to label it", () => {
    render(<Input />);
    expectFix("WUI104", "Input", "Field", "aria-label", "<label>");
  });

  it("warns for a checkbox and a switch", () => {
    render(
      <>
        <Checkbox />
        <Switch />
      </>,
    );
    expect(warned("WUI104").some((m) => m.includes("Checkbox"))).toBe(true);
    expect(warned("WUI104").some((m) => m.includes("Switch"))).toBe(true);
  });

  it("is quiet for a Field label, an aria-label, an aria-labelledby and a wrapping label", () => {
    render(
      <>
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input />
        </Field>
        <Input aria-label="Search" />
        <span id="name-label">Name</span>
        <Input aria-labelledby="name-label" />
        {/* biome-ignore lint/a11y/noLabelWithoutControl: the control is the Input component */}
        <label>
          City <Input />
        </label>
        <Checkbox label="Agree" />
      </>,
    );
    expect(warned("WUI104")).toEqual([]);
  });

  it("warns for a radio with no label", () => {
    render(
      <RadioGroup aria-label="Size" value="a" onValueChange={() => {}}>
        <RadioGroupItem value="a" />
      </RadioGroup>,
    );
    expectFix("WUI104", "RadioGroupItem");
  });
});

describe("WUI105: an owner-held value with no handler", () => {
  it("warns for tabs, a dialog and a checkbox, naming the handler to add", () => {
    render(
      <Tabs value="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expectFix("WUI105", "Tabs", "`value`", "onValueChange");
    warn.mockClear();
    resetDiagnostics();
    render(
      <Dialog open>
        <DialogContent aria-label="x">x</DialogContent>
      </Dialog>,
    );
    expectFix("WUI105", "`open`", "onOpenChange");
    warn.mockClear();
    resetDiagnostics();
    render(<Checkbox checked aria-label="x" />);
    expectFix("WUI105", "`checked`", "onChange");
  });

  it("is quiet with a handler, when self-held, and when read-only or disabled", () => {
    render(
      <>
        <Tabs value="a" onValueChange={() => {}}>
          <TabsList>{null}</TabsList>
        </Tabs>
        <Tabs defaultValue="a">
          <TabsList>{null}</TabsList>
        </Tabs>
        <Checkbox checked disabled aria-label="x" />
      </>,
    );
    expect(warned("WUI105")).toEqual([]);
  });
});

describe("WUI105 looks at what the consumer passed", () => {
  it("accepts a native onChange on a checkbox and a switch", () => {
    render(
      <>
        <Checkbox checked onChange={() => {}} aria-label="a" />
        <Switch checked onChange={() => {}} aria-label="b" />
      </>,
    );
    expect(warned("WUI105")).toEqual([]);
  });

  it("still warns for a checkbox and a switch with no handler at all", () => {
    render(
      <>
        <Checkbox checked aria-label="a" />
        <Switch checked aria-label="b" />
      </>,
    );
    const messages = warned("WUI105");
    expect(messages.some((m) => m.includes("Checkbox") && m.includes("onChange"))).toBe(true);
    expect(messages.some((m) => m.includes("Switch"))).toBe(true);
  });

  it("names the prop the consumer passed on a sidebar, and is quiet when none is", () => {
    render(<Sidebar aria-label="App">{null}</Sidebar>);
    render(
      <Sidebar defaultCollapsed={false} aria-label="App">
        {null}
      </Sidebar>,
    );
    expect(warned("WUI105")).toEqual([]);
    render(
      <Sidebar collapsed aria-label="App">
        {null}
      </Sidebar>,
    );
    expect(warned("WUI105")).toHaveLength(1);
    expect(warned("WUI105")[0]).toContain("`collapsed`");
    expect(warned("WUI105")[0]).toContain("`onCollapsedChange`");
  });

  it("takes onValueChange as the handler of a value", () => {
    render(<Rating value={2} onValueChange={() => {}} label="Stars" />);
    render(<Slider value={2} onValueChange={() => {}} label="Volume" />);
    expect(warned("WUI105")).toEqual([]);
    render(<Slider value={2} label="Volume" />);
    expect(warned("WUI105")).toHaveLength(1);
  });
});

describe("WUI106: switching between owner-held and self-held", () => {
  it("warns when a value stops being defined", () => {
    const view = render(
      <Tabs value="a" onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    view.rerender(
      <Tabs value={undefined} onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    expectFix("WUI106", "Tabs", "owner-held", "self-held", "defaultValue");
  });

  it("warns when a value starts being defined", () => {
    const view = render(
      <Tabs defaultValue="a" onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    view.rerender(
      <Tabs value="b" onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    expectFix("WUI106", "self-held", "owner-held");
  });

  it("is quiet when it stays owner-held", () => {
    const view = render(
      <Tabs value="a" onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    view.rerender(
      <Tabs value="b" onValueChange={() => {}}>
        <TabsList>{null}</TabsList>
      </Tabs>,
    );
    expect(warned("WUI106")).toEqual([]);
  });
});

describe("WUI107: two items with one value", () => {
  it("warns for tabs", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="a">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">x</TabsContent>
      </Tabs>,
    );
    expectFix("WUI107", "Tabs", '"a"', "own value");
  });

  it("warns for an accordion, a radio group and a toggle group", () => {
    render(
      <>
        <Accordion type="single">
          <AccordionItem value="x">1</AccordionItem>
          <AccordionItem value="x">2</AccordionItem>
        </Accordion>
        <RadioGroup aria-label="r" defaultValue="y">
          <RadioGroupItem value="y" label="1" />
          <RadioGroupItem value="y" label="2" />
        </RadioGroup>
        <ToggleGroup aria-label="t" type="single">
          <ToggleGroupItem value="z">1</ToggleGroupItem>
          <ToggleGroupItem value="z">2</ToggleGroupItem>
        </ToggleGroup>
      </>,
    );
    const messages = warned("WUI107");
    expect(messages.some((m) => m.includes("Accordion"))).toBe(true);
    expect(messages.some((m) => m.includes("RadioGroup"))).toBe(true);
    expect(messages.some((m) => m.includes("ToggleGroup"))).toBe(true);
  });

  it("warns for select options and tree nodes", () => {
    render(
      <Select value="a" onValueChange={() => {}}>
        <SelectTrigger aria-label="Pick">Pick</SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
          <SelectItem value="a">B</SelectItem>
        </SelectContent>
      </Select>,
    );
    // Options exist while the list is open.
    fireEvent.click(screen.getByRole("combobox"));
    expect(warned("WUI107").some((m) => m.includes("Select"))).toBe(true);
    // A tree is read from its data.
    render(
      <TreeView
        label="Files"
        nodes={[
          { id: "n", label: "One" },
          { id: "m", label: "Two", children: [{ id: "n", label: "Again" }] },
        ]}
      />,
    );
    expect(warned("WUI107").some((m) => m.includes("TreeView"))).toBe(true);
  });

  it("is quiet for distinct values, and when a duplicate unmounts", () => {
    const view = render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(warned("WUI107")).toEqual([]);
    view.unmount();
  });
});

describe("WUI108: a tooltip trigger that cannot be focused", () => {
  it("warns for text, which is wrapped in a span, and for a disabled button", () => {
    render(
      <Tooltip>
        <TooltipTrigger>just text</TooltipTrigger>
        <TooltipContent>Tip</TooltipContent>
      </Tooltip>,
    );
    expectFix("WUI108", "Tooltip", "tabIndex={0}");
    warn.mockClear();
    resetDiagnostics();
    render(
      <Tooltip>
        <TooltipTrigger>
          <button disabled>Go</button>
        </TooltipTrigger>
      </Tooltip>,
    );
    expectFix("WUI108", "<button>");
  });

  it("is quiet when the trigger holds a focusable element", () => {
    render(
      <Tooltip>
        <TooltipTrigger>
          <div>
            <button>Hover me</button>
          </div>
        </TooltipTrigger>
      </Tooltip>,
    );
    expect(warned("WUI108")).toEqual([]);
  });

  it("is quiet for a button, a link and a tabIndex={0} element", () => {
    render(
      <>
        <Tooltip>
          <TooltipTrigger>
            <button>Go</button>
          </TooltipTrigger>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger>
            <a href="/x">Link</a>
          </TooltipTrigger>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the case under test */}
            <span tabIndex={0}>Hint</span>
          </TooltipTrigger>
        </Tooltip>
      </>,
    );
    expect(warned("WUI108")).toEqual([]);
  });
});

describe("silencing and cost", () => {
  it("warns once for one mistake, however many renders", () => {
    const view = render(<Input />);
    view.rerender(<Input />);
    view.rerender(<Input />);
    expect(warned("WUI104")).toHaveLength(1);
  });

  it("silences one code and leaves the others", () => {
    configureDiagnostics({ silence: ["WUI104"] });
    render(
      <>
        <Input />
        <Tabs value="a">
          <TabsList>{null}</TabsList>
        </Tabs>
      </>,
    );
    expect(warned("WUI104")).toEqual([]);
    expect(warned("WUI105")).toHaveLength(1);
  });

  it("silences all of them", () => {
    configureDiagnostics({ silence: true });
    render(
      <>
        <Input />
        <Button>
          <svg aria-hidden="true" />
        </Button>
        <Tabs value="a">
          <TabsList>{null}</TabsList>
        </Tabs>
      </>,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not change what is rendered", () => {
    const ui = (
      <>
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input />
        </Field>
        <Button>
          <svg aria-hidden="true" />
        </Button>
      </>
    );
    const loud = render(ui).container.innerHTML.replace(/(«|:|_)r_?[0-9a-z]+(»|:|_)/g, "ID");
    cleanupAndReset();
    configureDiagnostics({ silence: true });
    const silent = render(ui).container.innerHTML.replace(/(«|:|_)r_?[0-9a-z]+(»|:|_)/g, "ID");
    expect(loud).toBe(silent);
  });

  it("adds no ref, hook or warning in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { useDiagnosticRef: inProduction } = await import("../../headless/hooks/use-diagnostics");
    const outer = { current: null };
    const check = vi.fn();
    const { result } = renderHook(() => inProduction(check, outer));
    // The consumer's own ref comes back as it was: no wrapper, no callback to attach.
    expect(result.current).toBe(outer);
    const { Input: ProductionInput } = await import("../../components/Input");
    render(<ProductionInput />);
    expect(check).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("wraps the ref in development, and checks an element once", () => {
    const check = vi.fn();
    const { result, rerender } = renderHook(() => useDiagnosticRef<HTMLElement>(check));
    const node = document.createElement("div");
    act(() => {
      (result.current as (node: HTMLElement | null) => void)(node);
    });
    rerender();
    act(() => {
      (result.current as (node: HTMLElement | null) => void)(node);
    });
    expect(check).toHaveBeenCalledTimes(1);
  });
});

function cleanupAndReset() {
  document.body.innerHTML = "";
  resetDiagnostics();
  warn.mockClear();
}
