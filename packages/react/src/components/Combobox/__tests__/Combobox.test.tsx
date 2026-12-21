import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem } from "..";

const FRUITS = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry", disabled: true },
];

/* The consumer renders the items that match the text; Core walks and chooses among them. */
function Fruits(props: { defaultValue?: string; onValueChange?: (value: string) => void }) {
  const [text, setText] = useState("");
  const shown = FRUITS.filter((fruit) => fruit.label.toLowerCase().includes(text.toLowerCase()));
  return (
    <Combobox {...props} onInputValueChange={setText}>
      <ComboboxInput aria-label="Fruit" />
      <ComboboxContent>
        {shown.map((fruit) => (
          <ComboboxItem key={fruit.value} value={fruit.value} disabled={fruit.disabled}>
            {fruit.label}
          </ComboboxItem>
        ))}
        <ComboboxEmpty>No fruit</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  );
}

/* The generated styled Combobox: its items declared as children, walked and chosen by Core. */
describe("Combobox", () => {
  it("opens its list on focus, with the declared items", async () => {
    render(<Fruits />);
    await userEvent.setup().click(screen.getByRole("combobox"));
    expect(screen.getByRole("listbox")).toHaveClass("wui-combobox__content");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Apple",
      "Banana",
      "Cherry",
    ]);
  });

  it("filters by the text, and chooses with the keyboard", async () => {
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("ban");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Banana"]);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("banana");
    expect(screen.getByRole("combobox")).toHaveValue("Banana");
  });

  it("shows its empty part while nothing matches", async () => {
    render(<Fruits />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("kiwi");
    expect(screen.getByText("No fruit")).toBeInTheDocument();
  });

  it("writes the label of the value chosen at first into the field", () => {
    render(<Fruits defaultValue="apple" />);
    expect(screen.getByRole("combobox")).toHaveValue("Apple");
  });
});

function Filtered(props: { open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <Combobox
      {...props}
      defaultValue="banana"
      filter={(text, item) => item.label.toLowerCase().startsWith(text.toLowerCase())}
    >
      <ComboboxInput aria-label="Fruit" />
      <ComboboxContent>
        {FRUITS.map((fruit) => (
          <ComboboxItem key={fruit.value} value={fruit.value} disabled={fruit.disabled}>
            {fruit.label}
          </ComboboxItem>
        ))}
      </ComboboxContent>
    </Combobox>
  );
}

describe("Combobox filter, open and seeded text", () => {
  it("seeds the text from the chosen item, renders only what the filter keeps", async () => {
    render(<Filtered />);
    const input = screen.getByRole("combobox") as HTMLInputElement;
    expect(input.value).toBe("Banana");
    const user = userEvent.setup();
    await user.clear(input);
    await user.type(input, "ch");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Cherry"]);
  });

  it("shows the owner's open state and reports what an interaction asks for", async () => {
    const onOpenChange = vi.fn();
    const view = render(<Filtered open={false} onOpenChange={onOpenChange} />);
    await userEvent.setup().click(screen.getByRole("combobox"));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");
    view.rerender(<Filtered open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "true");
  });
});
