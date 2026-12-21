import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "../DatePicker";

describe("DatePicker", () => {
  it("renders trigger button with placeholder", () => {
    render(<DatePicker placeholder="Pick date" />);
    expect(screen.getByText("Pick date")).toBeInTheDocument();
  });

  it("clicking trigger opens calendar dropdown", async () => {
    const user = userEvent.setup();
    render(<DatePicker placeholder="Pick date" label="Date" />);
    await user.click(screen.getByRole("button", { name: /^Date\b/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("selecting a date closes dropdown and calls onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker placeholder="Pick date" label="Date" onValueChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /^Date\b/ }));
    // Find a day button inside the dialog and click it
    const dialog = screen.getByRole("dialog");
    const dayButton = within(dialog).getByText("15", {
      selector: ".wui-calendar__day-btn",
    });
    await user.click(dayButton);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toBeInstanceOf(Date);
    // Dropdown should be closed
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("displays formatted date after selection", () => {
    const date = new Date(2025, 5, 15);
    render(<DatePicker value={date} placeholder="Pick date" />);
    // The component formats as "short" month, numeric day, numeric year
    expect(screen.getByRole("button")).toHaveTextContent("Jun 15, 2025");
  });

  it("has aria-haspopup=dialog on trigger", () => {
    render(<DatePicker placeholder="Pick date" />);
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("aria-expanded reflects open state", async () => {
    const user = userEvent.setup();
    render(<DatePicker placeholder="Pick date" label="Date" />);
    const trigger = screen.getByRole("button", { name: /^Date\b/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("shows placeholder when no value is provided", () => {
    render(<DatePicker placeholder="Select date..." />);
    expect(screen.getByText("Select date...")).toBeInTheDocument();
  });

  it("does not open when disabled", async () => {
    const user = userEvent.setup();
    render(<DatePicker placeholder="Pick date" disabled />);
    const trigger = screen.getByRole("button");
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // Wave 5d P0: locale prop flows through to trigger + calendar
  it("displays date in provided locale", () => {
    const date = new Date(2025, 5, 15);
    render(<DatePicker value={date} locale="fr-FR" placeholder="Pick date" />);
    // French: "15 juin 2025" or similar — shouldn't show English "Jun"
    const btn = screen.getByRole("button");
    expect(btn.textContent?.toLowerCase()).not.toContain("jun 15");
    expect(btn.textContent?.toLowerCase()).toMatch(/juin|15/);
  });

  it("passes locale through to Calendar dropdown", async () => {
    const user = userEvent.setup();
    render(<DatePicker placeholder="Pick date" label="Date" locale="fr-FR" />);
    await user.click(screen.getByRole("button", { name: /^Date\b/ }));
    // Dialog is open; month label should be in French
    const dialog = screen.getByRole("dialog");
    // Look for any French month substring in the dialog header
    expect(dialog.textContent?.toLowerCase()).toMatch(
      /janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre/,
    );
  });

  // Wave 5d P0: floating placement via Floating UI
  it("is an overlay on the fallback path where the browser has no top layer: measured by Core", async () => {
    const user = userEvent.setup();
    render(<DatePicker placeholder="Pick date" label="Date" />);
    await user.click(screen.getByRole("button", { name: /^Date\b/ }));
    const dialog = screen.getByRole("dialog");
    // Where it is written, as every listbox popup's (Select's), placed fixed by Core's measuring.
    expect(dialog).toHaveAttribute("data-wui-layer", "fallback");
    expect(dialog).toHaveAttribute("data-wui-position", "measured");
    expect(dialog.style.position).toBe("fixed");
  });

  describe("P1 features", () => {
    it("typed input variant exposes a field, a combobox popping up the calendar", () => {
      render(<DatePicker variant="input" placeholder="MM/DD/YYYY" label="Date" />);
      const inputs = screen.getAllByRole("combobox");
      expect(inputs.length).toBeGreaterThan(0);
    });

    it("clearable renders clear button and resets value", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<DatePicker clearable value={new Date(2025, 0, 1)} onValueChange={onChange} />);
      const clear = screen.getByLabelText("Clear date");
      await user.click(clear);
      expect(onChange).toHaveBeenCalledWith(null);
    });

    it("range mode renders two date fields and onRangeChange fires", async () => {
      const user = userEvent.setup();
      const onRangeChange = vi.fn();
      render(<DatePicker mode="range" onRangeChange={onRangeChange} label="Range" />);
      await user.click(screen.getByRole("button", { name: /^Range, / }));
      const dialog = screen.getByRole("dialog");
      const start = within(dialog).getByText("10", { selector: ".wui-calendar__day-btn" });
      await user.click(start);
      const end = within(dialog).getByText("20", { selector: ".wui-calendar__day-btn" });
      await user.click(end);
      expect(onRangeChange).toHaveBeenCalled();
      const call = onRangeChange.mock.calls.at(-1)![0];
      expect(Array.isArray(call)).toBe(true);
      expect(call[0]).toBeInstanceOf(Date);
      expect(call[1]).toBeInstanceOf(Date);
    });

    it("range mode shows the chosen span on the trigger, and names the trigger by it", () => {
      render(
        <DatePicker
          mode="range"
          label="Stay"
          range={[new Date(2025, 0, 10), new Date(2025, 0, 14)]}
        />,
      );
      const trigger = screen.getByRole("button", { name: /^Stay, Jan 10\s*–\s*14, 2025$/ });
      expect(trigger).toHaveTextContent(/Jan 10\s*–\s*14, 2025/);
    });

    it("presets render clickable chips and clicking sets the value", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const preset = new Date(2024, 5, 1);
      render(
        <DatePicker
          onValueChange={onChange}
          label="Date"
          presets={[{ label: "Jun 1", value: preset }]}
        />,
      );
      await user.click(screen.getByRole("button", { name: /^Date\b/ }));
      await user.click(screen.getByRole("button", { name: "Jun 1" }));
      expect(onChange).toHaveBeenCalledWith(preset);
    });

    it("year/month dropdowns render and can change the view", async () => {
      const user = userEvent.setup();
      render(<DatePicker label="Date" monthChoice />);
      await user.click(screen.getByRole("button", { name: /^Date\b/ }));
      const dialog = screen.getByRole("dialog");
      const monthSelect = within(dialog).getByLabelText(/select month/i) as HTMLSelectElement;
      const yearSelect = within(dialog).getByLabelText(/select year/i) as HTMLSelectElement;
      expect(monthSelect.tagName).toBe("SELECT");
      expect(yearSelect.tagName).toBe("SELECT");
      await user.selectOptions(monthSelect, "0");
      // month changed
      expect(monthSelect).toHaveValue("0");
    });

    it("name prop renders hidden input", () => {
      const { container } = render(<DatePicker name="dob" value={new Date(2025, 0, 15)} />);
      const hidden = container.querySelector('input[type="hidden"][name="dob"]');
      expect(hidden).not.toBeNull();
    });

    it("defaultValue sets initial displayed date without consumer wiring value", () => {
      render(
        <DatePicker defaultValue={new Date(2024, 0, 15)} placeholder="Pick date" label="Date" />,
      );
      const trigger = screen.getByRole("button", { name: /^Date\b/ });
      expect(trigger).toHaveTextContent("Jan 15, 2024");
    });

    it("uncontrolled: selecting a date in the popover updates the trigger text and fires onChange", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <DatePicker defaultValue={new Date(2024, 0, 15)} onValueChange={onChange} label="Date" />,
      );
      const trigger = screen.getByRole("button", { name: /^Date\b/ });
      expect(trigger).toHaveTextContent("Jan 15, 2024");
      await user.click(trigger);
      const dialog = screen.getByRole("dialog");
      const day20 = within(dialog).getByText("20", { selector: ".wui-calendar__day-btn" });
      await user.click(day20);
      // Internal state advanced without consumer holding `value`.
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]![0]).toBeInstanceOf(Date);
      const triggerAfter = screen.getByRole("button", { name: /^Date\b/ });
      expect(triggerAfter).toHaveTextContent("Jan 20, 2024");
    });
  });

  describe("typed dates and the keyboard", () => {
    it("takes a typed date that is inside min and max, and turns down one outside", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <DatePicker
          variant="input"
          label="Date"
          min={new Date(2025, 0, 10)}
          max={new Date(2025, 0, 20)}
          onValueChange={onChange}
        />,
      );
      const input = screen.getByRole("combobox", { name: "Date" });
      await user.type(input, "01/25/2025");
      await user.tab();
      expect(onChange).not.toHaveBeenCalled();
      await user.clear(input);
      await user.type(input, "Jan 15, 2025");
      await user.tab();
      expect(onChange).toHaveBeenCalledWith(new Date(2025, 0, 15));
    });

    it("the clear button is in the tab order", () => {
      render(<DatePicker clearable value={new Date(2025, 0, 1)} />);
      expect(screen.getByLabelText("Clear date")).not.toHaveAttribute("tabindex", "-1");
    });

    it("ArrowDown in the field moves focus into the calendar, and Escape returns it", async () => {
      const user = userEvent.setup();
      render(<DatePicker variant="input" label="Date" defaultValue={new Date(2025, 0, 15)} />);
      const input = screen.getByRole("combobox", { name: "Date" });
      await user.click(input);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      await user.keyboard("{ArrowDown}");
      const dialog = screen.getByRole("dialog");
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
      expect(document.activeElement).toHaveTextContent("15");
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(input).toHaveFocus();
    });
  });
});
