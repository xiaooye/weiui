import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "../Menu";

function TestMenu({ onSelect }: { onSelect?: (value: string) => void } = {}) {
  return (
    <Menu>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem onSelect={() => onSelect?.("edit")}>Edit</MenuItem>
        <MenuItem disabled onSelect={() => onSelect?.("copy")}>
          Copy
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={() => onSelect?.("delete")}>Delete</MenuItem>
        <MenuItem onSelect={() => onSelect?.("export")}>Export</MenuItem>
      </MenuContent>
    </Menu>
  );
}

describe("Menu", () => {
  it("opens on trigger click and renders content to document.body via Portal", async () => {
    const { container } = render(<TestMenu />);
    await userEvent.setup().click(screen.getByText("Actions"));
    const menu = screen.getByRole("menu");
    expect(container.contains(menu)).toBe(false);
    expect(document.body.contains(menu)).toBe(true);
  });

  it("places MenuContent where Core measures it (position: fixed) with no anchor positioning", async () => {
    render(<TestMenu />);
    await userEvent.setup().click(screen.getByText("Actions"));
    expect(screen.getByRole("menu").style.position).toBe("fixed");
  });

  it("labels a group by the MenuLabel inside it, and walks the group's items with the rest", async () => {
    render(
      <Menu>
        <MenuTrigger>Edit</MenuTrigger>
        <MenuContent>
          <MenuItem>Undo</MenuItem>
          <MenuGroup>
            <MenuLabel>Clipboard</MenuLabel>
            <MenuItem>Copy</MenuItem>
            <MenuItem>Paste</MenuItem>
          </MenuGroup>
          <MenuLabel>Loose</MenuLabel>
        </MenuContent>
      </Menu>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByText("Edit"));
    expect(screen.getByRole("group", { name: "Clipboard" })).toBeInTheDocument();
    expect(screen.getByText("Loose")).not.toHaveAttribute("id");
    expect(screen.getByText("Undo")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Copy")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Paste")).toHaveFocus();
  });

  it("skips disabled items during ArrowDown navigation", async () => {
    render(<TestMenu />);
    const user = userEvent.setup();
    await user.click(screen.getByText("Actions"));
    // First enabled item is Edit (index 0), focused on open
    expect(screen.getByText("Edit")).toHaveFocus();
    // ArrowDown should skip disabled "Copy" (index 1) and land on "Delete" (index 2)
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Delete")).toHaveFocus();
    // ArrowDown again -> Export (index 3)
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Export")).toHaveFocus();
    // Wrap back to Edit (skipping Copy)
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Edit")).toHaveFocus();
  });

  it("skips disabled items when ArrowUp wraps around", async () => {
    render(<TestMenu />);
    const user = userEvent.setup();
    await user.click(screen.getByText("Actions"));
    // Start at Edit, ArrowUp wraps to Export (skip Copy)
    await user.keyboard("{ArrowUp}");
    expect(screen.getByText("Export")).toHaveFocus();
  });

  it("disabled MenuItem does not fire onSelect on click", async () => {
    const onSelect = vi.fn();
    render(<TestMenu onSelect={onSelect} />);
    const user = userEvent.setup();
    await user.click(screen.getByText("Actions"));
    await user.click(screen.getByText("Copy"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("type-ahead focuses the first matching item", async () => {
    render(<TestMenu />);
    const user = userEvent.setup();
    await user.click(screen.getByText("Actions"));
    // Type 'd' — matches Delete
    await user.keyboard("d");
    expect(screen.getByText("Delete")).toHaveFocus();
    // Buffer accumulates — typing 'ex' while buffer is still 'd' makes 'dex' which matches nothing
    // Wait >500ms to clear buffer, then type 'ex' to match Export
    await new Promise((r) => setTimeout(r, 600));
    await user.keyboard("ex");
    expect(screen.getByText("Export")).toHaveFocus();
  });

  it("items have role=menuitem and aria-disabled on disabled item", async () => {
    render(<TestMenu />);
    await userEvent.setup().click(screen.getByText("Actions"));
    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(4);
    const copy = items.find((el) => el.textContent === "Copy")!;
    expect(copy).toHaveAttribute("aria-disabled", "true");
  });
});

describe("Menu P1 additions", () => {
  it("MenuCheckboxItem toggles checked state via role=menuitemcheckbox", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem checked={false} onCheckedChange={onCheckedChange}>
            Show toolbar
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    const item = await screen.findByRole("menuitemcheckbox");
    expect(item).toHaveAttribute("aria-checked", "false");
    await user.click(item);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("MenuRadioItem exposes role=menuitemradio with aria-checked", async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuRadioItem value="a" checked>
            A
          </MenuRadioItem>
          <MenuRadioItem value="b">B</MenuRadioItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    const items = await screen.findAllByRole("menuitemradio");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAttribute("aria-checked", "true");
    expect(items[1]).toHaveAttribute("aria-checked", "false");
  });

  it("MenuLabel renders as non-focusable section header", async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuLabel>Appearance</MenuLabel>
          <MenuItem>Light</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    const label = await screen.findByText("Appearance");
    expect(label).not.toHaveAttribute("role");
    // Focused index should skip past the label to the first MenuItem
    expect(screen.getByText("Light")).toHaveFocus();
  });

  it("MenuGroup is a group labelled by its MenuLabel, and its items are still walked", async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuGroup>
            <MenuLabel>Appearance</MenuLabel>
            <MenuItem>Light</MenuItem>
            <MenuItem>Dark</MenuItem>
          </MenuGroup>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    const group = await screen.findByRole("group", { name: "Appearance" });
    expect(group).toContainElement(screen.getByText("Light"));
    expect(screen.getByText("Light")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByText("Dark")).toHaveFocus();
  });

  it("Tab closes the open menu and leaves focus on the trigger, so that it moves on from there", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Menu>
          <MenuTrigger>Open</MenuTrigger>
          <MenuContent>
            <MenuItem>Light</MenuItem>
          </MenuContent>
        </Menu>
        <button type="button">After</button>
      </>,
    );
    await user.click(screen.getByText("Open"));
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    // The key is not prevented, so the browser carries on from the focused trigger to what follows.
    const notPrevented = fireEvent.keyDown(screen.getByText("Light"), { key: "Tab" });
    expect(notPrevented).toBe(true);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByText("Open")).toHaveFocus();
  });

  it("MenuItem shortcut renders inside item", async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuItem shortcut="⌘N">New File</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    expect(await screen.findByText("⌘N")).toBeInTheDocument();
  });
});
