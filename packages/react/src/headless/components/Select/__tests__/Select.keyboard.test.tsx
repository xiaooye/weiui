import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "../Select";
import { SelectContent } from "../SelectContent";
import { SelectItem } from "../SelectItem";
import { SelectTrigger } from "../SelectTrigger";
import { SelectValue } from "../SelectValue";

function Fruits(props: { value?: string; onValueChange?: (value: string) => void }) {
  return (
    <Select {...props}>
      <SelectTrigger>
        <SelectValue placeholder="Choose..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="cherry">Cherry</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe("Select: options rendered as children", () => {
  it("opens on ArrowDown with the first option highlighted, even before it has met them", async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    screen.getByRole("combobox").focus();
    await user.keyboard("{ArrowDown}");
    const listbox = screen.getByRole("listbox");
    const apple = screen.getByRole("option", { name: "Apple" });
    expect(apple).toHaveAttribute("data-highlighted");
    expect(listbox).toHaveAttribute("aria-activedescendant", apple.id);
    // Focus stays on the combobox, which points at the option too (the APG pattern).
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveAttribute("aria-activedescendant", apple.id);
    expect(combobox).toHaveFocus();
  });

  it("walks the options in page order and chooses one with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    screen.getByRole("combobox").focus();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("cherry");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveTextContent("Cherry");
  });

  it("jumps to an option by its first letter", async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("b");
    expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute("data-highlighted");
  });

  it("shows the owner's value", async () => {
    const user = userEvent.setup();
    render(<Fruits value="banana" />);
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("combobox")).toHaveTextContent("Banana");
  });
});
