import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SidebarSubMenu } from "../../SidebarSubMenu";
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarTrigger } from "../Sidebar";

describe("Sidebar on Core: what the runtime wires", () => {
  it("points its trigger at the sidebar it collapses", () => {
    render(
      <Sidebar data-testid="sb">
        <SidebarTrigger />
      </Sidebar>,
    );
    const sidebar = screen.getByTestId("sb");
    expect(sidebar.id).not.toBe("");
    expect(screen.getByRole("button", { name: "Toggle sidebar" })).toHaveAttribute(
      "aria-controls",
      sidebar.id,
    );
  });

  it("keeps the consumer's ID for the sidebar", () => {
    render(
      <Sidebar id="main-nav">
        <SidebarTrigger />
      </Sidebar>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-controls", "main-nav");
    expect(document.getElementById("main-nav")?.tagName).toBe("ASIDE");
  });

  it("shows the owner's collapsed state, and only asks it to change", async () => {
    const onOpenChange = vi.fn();
    render(
      <Sidebar data-testid="sb" collapsed onCollapsedChange={onOpenChange}>
        <SidebarTrigger />
      </Sidebar>,
    );
    await userEvent.setup().click(screen.getByRole("button"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("sb")).toHaveAttribute("data-collapsed", "");
  });

  it("names a submenu's items by its trigger, and points at them while they are there", async () => {
    render(
      <Sidebar>
        <SidebarContent>
          <SidebarSubMenu label="Settings">
            <SidebarItem>Profile</SidebarItem>
          </SidebarSubMenu>
        </SidebarContent>
      </Sidebar>,
    );
    const trigger = screen.getByRole("button", { name: "Settings" });
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(trigger).not.toHaveAttribute("data-open");
    await userEvent.setup().click(trigger);
    const group = screen.getByRole("group", { name: "Settings" });
    expect(trigger).toHaveAttribute("aria-controls", group.id);
    expect(trigger).toHaveAttribute("data-open", "");
    expect(trigger.querySelector(".wui-sidebar__submenu-chevron")).toHaveAttribute("data-open", "");
  });

  it("keeps an item's own title, and uses it as the name while collapsed", () => {
    render(
      <Sidebar defaultCollapsed>
        <SidebarItem data-testid="item" title="Go home" icon="H">
          Home
        </SidebarItem>
      </Sidebar>,
    );
    expect(screen.getByTestId("item")).toHaveAttribute("title", "Go home");
  });

  it("forwards an item's semantics to the element it renders as", () => {
    render(
      <Sidebar defaultCollapsed>
        <SidebarItem asChild active>
          <a href="/home">Home</a>
        </SidebarItem>
      </Sidebar>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveAttribute("data-active", "");
    expect(link).not.toHaveAttribute("type");
  });

  it("asks for a Sidebar around its items and groups (WUI101)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <SidebarGroup>
          <SidebarItem>Home</SidebarItem>
        </SidebarGroup>,
      ),
    ).toThrow(/WUI101/);
    vi.restoreAllMocks();
  });
});
