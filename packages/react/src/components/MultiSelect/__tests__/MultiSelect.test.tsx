import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MultiSelect } from "../MultiSelect";

const options = [
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "angular", label: "Angular" },
];

describe("MultiSelect", () => {
  it("renders trigger with placeholder", () => {
    render(<MultiSelect options={options} placeholder="Pick frameworks" />);
    expect(screen.getByText("Pick frameworks")).toBeInTheDocument();
  });

  it("opens dropdown on trigger click", async () => {
    const user = userEvent.setup();
    render(<MultiSelect options={options} label="Frameworks" />);

    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("Vue")).toBeInTheDocument();
  });

  it("toggles selection when clicking an option", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiSelect options={options} onValueChange={onChange} label="Frameworks" />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "React" }));

    expect(onChange).toHaveBeenCalledWith(["react"]);
  });

  it("shows selected items as tags in trigger", async () => {
    const user = userEvent.setup();
    render(<MultiSelect options={options} label="Frameworks" />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "React" }));

    // The tag should appear in the trigger area
    expect(screen.getByRole("button", { name: "Remove React" })).toBeInTheDocument();
  });

  it("removes selection when clicking tag remove button", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiSelect options={options} onValueChange={onChange} label="Frameworks" />);

    // Select React
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByText("React"));

    // Remove it via the tag remove button
    const removeBtn = screen.getByRole("button", { name: "Remove React" });
    await user.click(removeBtn);

    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("navigates options with ArrowDown and ArrowUp", async () => {
    const user = userEvent.setup();
    render(<MultiSelect options={options} label="Frameworks" />);

    const trigger = screen.getByRole("combobox");
    // Open dropdown via click -- highlightedIndex starts at -1
    await user.click(trigger);

    // ArrowDown from -1 goes to index 0 (React)
    await user.keyboard("{ArrowDown}");
    const firstOption = screen.getByText("React").closest("[role='option']")!;
    expect(firstOption).toHaveAttribute("data-highlighted", "");

    // ArrowDown again goes to index 1 (Vue)
    await user.keyboard("{ArrowDown}");
    const secondOption = screen.getByText("Vue").closest("[role='option']")!;
    expect(secondOption).toHaveAttribute("data-highlighted", "");

    // ArrowUp should go back to index 0 (React)
    await user.keyboard("{ArrowUp}");
    expect(firstOption).toHaveAttribute("data-highlighted", "");
  });

  it("closes dropdown on Escape", async () => {
    const user = userEvent.setup();
    render(<MultiSelect options={options} label="Frameworks" />);

    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("calls onChange with updated value array", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MultiSelect options={options} onValueChange={onChange} label="Frameworks" />);

    await user.click(screen.getByRole("combobox"));
    // Dropdown is open, click React option
    await user.click(screen.getByRole("option", { name: "React" }));
    expect(onChange).toHaveBeenCalledWith(["react"]);

    // Dropdown is still open, click Vue option
    await user.click(screen.getByRole("option", { name: "Vue" }));
    expect(onChange).toHaveBeenCalledWith(["react", "vue"]);
  });

  it("filters options by typing in the search input", async () => {
    const user = userEvent.setup();
    render(
      <MultiSelect
        options={[
          { value: "a", label: "Apple" },
          { value: "b", label: "Banana" },
        ]}
        label="Fruits"
      />,
    );
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    const search = screen.getByPlaceholderText(/search/i);
    await user.type(search, "app");
    expect(screen.queryByText("Banana")).not.toBeInTheDocument();
    expect(screen.getByText("Apple")).toBeInTheDocument();
  });

  it("shows the dropdown as an overlay", async () => {
    const user = userEvent.setup();
    render(<MultiSelect options={[{ value: "a", label: "A" }]} label="Items" />);
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    const listbox = screen.getByRole("listbox");
    // The overlay holds the search field and the listbox: measured by Core where the browser has
    // no top layer.
    const dropdown = listbox.parentElement;
    expect(dropdown).toHaveAttribute("data-wui-layer", "fallback");
    expect(dropdown?.style.position).toBe("fixed");
  });

  describe("P1 features", () => {
    it("max limits selection to N values", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<MultiSelect options={options} max={2} onValueChange={onChange} label="Frameworks" />);
      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: "React" }));
      await user.click(screen.getByRole("option", { name: "Vue" }));
      await user.click(screen.getByRole("option", { name: "Angular" }));
      // Third selection rejected
      expect(onChange).toHaveBeenLastCalledWith(["react", "vue"]);
    });

    it("creatable lets you add a value not in options", async () => {
      const user = userEvent.setup();
      const onCreate = vi.fn();
      render(<MultiSelect options={options} creatable onCreate={onCreate} label="Frameworks" />);
      await user.click(screen.getByRole("combobox"));
      const search = screen.getByPlaceholderText(/search/i);
      await user.type(search, "Svelte");
      await user.keyboard("{Enter}");
      expect(onCreate).toHaveBeenCalledWith("Svelte");
    });

    it("selectAll toggles all options at once", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <MultiSelect options={options} selectAll onValueChange={onChange} label="Frameworks" />,
      );
      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /select all/i }));
      expect(onChange).toHaveBeenCalledWith(["react", "vue", "angular"]);
    });

    it("selectAll leaves disabled options out", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const withDisabled = [
        { value: "react", label: "React" },
        { value: "vue", label: "Vue", disabled: true },
        { value: "angular", label: "Angular" },
      ];
      render(
        <MultiSelect
          options={withDisabled}
          selectAll
          onValueChange={onChange}
          label="Frameworks"
        />,
      );
      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /select all/i }));
      expect(onChange).toHaveBeenCalledWith(["react", "angular"]);
    });

    it("keeps the search field out of the listbox and gives it a name", async () => {
      const user = userEvent.setup();
      render(<MultiSelect options={options} label="Frameworks" />);
      await user.click(screen.getByRole("combobox"));
      const search = screen.getByRole("textbox", { name: "Search Frameworks" });
      expect(screen.getByRole("listbox")).not.toContainElement(search);
    });

    it("walks grouped options in the order they are shown", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const mixed = [
        { value: "react", label: "React", group: "JS" },
        { value: "svelte", label: "Svelte", group: "Compiler" },
        { value: "vue", label: "Vue", group: "JS" },
      ];
      render(<MultiSelect options={mixed} grouped label="Fw" onValueChange={onChange} />);
      await user.click(screen.getByRole("combobox"));
      const shownOrder = screen.getAllByRole("option").map((option) => option.textContent);
      expect(shownOrder).toEqual(["React", "Vue", "Svelte"]);
      // ArrowDown twice from the search field lands on the second shown option, Vue.
      await user.type(screen.getByRole("textbox"), "{ArrowDown}{ArrowDown}{Enter}");
      expect(onChange).toHaveBeenCalledWith(["vue"]);
    });

    it("grouped renders group headings", async () => {
      const user = userEvent.setup();
      const grouped = [
        { value: "react", label: "React", group: "JS" },
        { value: "vue", label: "Vue", group: "JS" },
        { value: "svelte", label: "Svelte", group: "Compiler" },
      ];
      render(<MultiSelect options={grouped} grouped label="Fw" />);
      await user.click(screen.getByRole("combobox"));
      expect(screen.getByText("JS")).toBeInTheDocument();
      expect(screen.getByText("Compiler")).toBeInTheDocument();
    });

    it("backspace with empty search removes last tag", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <MultiSelect
          options={options}
          defaultValue={["react", "vue"]}
          onValueChange={onChange}
          label="Fw"
        />,
      );
      await user.click(screen.getByRole("combobox"));
      const search = screen.getByPlaceholderText(/search/i);
      search.focus();
      await user.keyboard("{Backspace}");
      expect(onChange).toHaveBeenLastCalledWith(["react"]);
    });

    it("shows a spinner and announces Loading when loading=true", async () => {
      const user = userEvent.setup();
      render(<MultiSelect options={[]} loading label="Fw" />);
      await user.click(screen.getByRole("combobox"));
      const live = screen.getByRole("status");
      expect(live).toBeInTheDocument();
      // Written a frame after the region is on the page, so that it is announced.
      await waitFor(() => expect(live.textContent).toMatch(/loading/i));
    });

    it("hides options and renders skeleton while loading", async () => {
      const user = userEvent.setup();
      render(<MultiSelect options={options} loading label="Fw" />);
      await user.click(screen.getByRole("combobox"));
      expect(screen.queryByRole("option", { name: "React" })).not.toBeInTheDocument();
    });

    it("respects disabled options on click (no selection)", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const disabledOpts = [
        { value: "react", label: "React" },
        { value: "vue", label: "Vue", disabled: true },
      ];
      render(<MultiSelect options={disabledOpts} onValueChange={onChange} label="Fw" />);
      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: "Vue" }));
      expect(onChange).not.toHaveBeenCalled();
    });

    it("renders aria-disabled and data-disabled on disabled options", async () => {
      const user = userEvent.setup();
      const disabledOpts = [
        { value: "react", label: "React" },
        { value: "vue", label: "Vue", disabled: true },
      ];
      render(<MultiSelect options={disabledOpts} label="Fw" />);
      await user.click(screen.getByRole("combobox"));
      const vue = screen.getByRole("option", { name: "Vue" });
      expect(vue).toHaveAttribute("aria-disabled", "true");
      expect(vue).toHaveAttribute("data-disabled", "");
    });

    it("skips disabled options during ArrowDown navigation", async () => {
      const user = userEvent.setup();
      const disabledOpts = [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta", disabled: true },
        { value: "c", label: "Charlie" },
      ];
      render(<MultiSelect options={disabledOpts} label="Fw" />);
      const trigger = screen.getByRole("combobox");
      await user.click(trigger);
      // First ArrowDown highlights Alpha.
      await user.keyboard("{ArrowDown}");
      const alpha = screen.getByText("Alpha").closest("[role='option']")!;
      expect(alpha).toHaveAttribute("data-highlighted", "");
      // Next ArrowDown should skip Beta (disabled) and land on Charlie.
      await user.keyboard("{ArrowDown}");
      const charlie = screen.getByText("Charlie").closest("[role='option']")!;
      expect(charlie).toHaveAttribute("data-highlighted", "");
    });
  });
});
