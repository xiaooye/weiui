import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AutoComplete } from "../../../components/AutoComplete";
import { DatePicker } from "../../../components/DatePicker";
import { MultiSelect } from "../../../components/MultiSelect";
import { SpeedDial, SpeedDialAction } from "../../../components/SpeedDial";

/*
 * The four popups on the native path: a browser with the Popover API and CSS anchor positioning,
 * as far as Core's `layerSupport` reads it. Each popup is shown as a manual popover, rendered in
 * place, and anchored by CSS to the control it opens from.
 */
describe("popups in the top layer", () => {
  const showPopover = vi.fn();
  const hidePopover = vi.fn();
  let supports: typeof CSS.supports | undefined;

  beforeEach(() => {
    Object.assign(HTMLElement.prototype, { showPopover, hidePopover });
    supports = globalThis.CSS?.supports;
    vi.stubGlobal("CSS", { ...globalThis.CSS, supports: () => true });
  });
  afterEach(() => {
    const prototype = HTMLElement.prototype as Partial<HTMLElement>;
    delete prototype.showPopover;
    delete prototype.hidePopover;
    vi.unstubAllGlobals();
    if (supports !== undefined) globalThis.CSS.supports = supports;
    showPopover.mockClear();
  });

  /** A popup shown as a popover, anchored by CSS, and rendered where `inside` is. */
  function expectAnchoredPopover(popup: HTMLElement, inside: HTMLElement) {
    expect(popup).toHaveAttribute("data-wui-layer", "popover");
    expect(popup).toHaveAttribute("popover", "manual");
    expect(popup).toHaveAttribute("data-wui-position", "anchor");
    expect(popup.style.getPropertyValue("position-anchor")).toMatch(/^--wui-anchor-\d+$/);
    expect(inside.contains(popup)).toBe(true);
    expect(showPopover).toHaveBeenCalled();
  }

  it("DatePicker", async () => {
    const user = userEvent.setup();
    const { container } = render(<DatePicker label="Due" />);
    await user.click(screen.getByRole("button", { name: /^Due\b/ }));
    expectAnchoredPopover(screen.getByRole("dialog"), container);
  });

  it("AutoComplete", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AutoComplete label="Fruit" options={[{ value: "a", label: "Apple" }]} />,
    );
    await user.click(screen.getByRole("combobox"));
    // The popup that holds the listbox, beside it its status or what it says when empty.
    const list = screen.getByRole("listbox").parentElement as HTMLElement;
    expectAnchoredPopover(list, container);
    // At least as wide as the field.
    expect(list.style.getPropertyValue("min-inline-size")).toContain("anchor-size(inline)");
  });

  it("MultiSelect", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MultiSelect label="Tags" options={[{ value: "a", label: "Alpha" }]} />,
    );
    await user.click(screen.getByRole("combobox"));
    expectAnchoredPopover(screen.getByRole("listbox").parentElement as HTMLElement, container);
  });

  it("SpeedDial, on the side its actions fly out to", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SpeedDial direction="up">
        <SpeedDialAction label="Add">A</SpeedDialAction>
      </SpeedDial>,
    );
    await user.click(screen.getByRole("button", { name: "Open actions" }));
    const menu = screen.getByRole("menu");
    expectAnchoredPopover(menu, container);
    expect(menu.style.getPropertyValue("position-area")).toBe("block-start span-all");
  });
});
