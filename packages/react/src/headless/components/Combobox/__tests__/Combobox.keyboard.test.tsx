import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "../Combobox";
import { ComboboxContent } from "../ComboboxContent";
import { ComboboxEmpty } from "../ComboboxEmpty";
import { ComboboxInput } from "../ComboboxInput";
import { ComboboxItem } from "../ComboboxItem";

function Fruits({ onValueChange }: { onValueChange?: (value: string) => void }) {
  const [query, setQuery] = useState("");
  const shown = ["Apple", "Banana", "Cherry"].filter((fruit) =>
    fruit.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Combobox onValueChange={onValueChange}>
      <ComboboxInput placeholder="Fruit" onChange={(event) => setQuery(event.target.value)} />
      <ComboboxContent>
        {shown.length > 0 ? (
          shown.map((fruit) => (
            <ComboboxItem key={fruit} value={fruit.toLowerCase()}>
              {fruit}
            </ComboboxItem>
          ))
        ) : (
          <ComboboxEmpty>No fruit</ComboboxEmpty>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

describe("Combobox: options rendered as children", () => {
  it("opens on ArrowDown with the first option highlighted, and points the input at it", async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{Escape}{ArrowDown}");
    const apple = screen.getByRole("option", { name: "Apple" });
    expect(apple).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", apple.id);
  });

  it("walks the options the owner's filter leaves, and chooses one with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Fruits onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "an");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("banana");
    expect(input).toHaveValue("Banana");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("shows what it has when nothing matches", async () => {
    const user = userEvent.setup();
    render(<Fruits />);
    await user.type(screen.getByRole("combobox"), "zz");
    expect(screen.getByText("No fruit")).toHaveAttribute("role", "presentation");
  });
});
