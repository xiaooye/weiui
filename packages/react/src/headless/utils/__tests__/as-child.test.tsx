import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../../../components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../../../components/Menu";
import { Popover, PopoverContent, PopoverTrigger } from "../../../components/Popover";
import * as HDialog from "../../components/Dialog";
import * as HMenu from "../../components/Menu";
import * as HPopover from "../../components/Popover";

describe("asChild on trigger and close parts", () => {
  it("styled Dialog", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <a href="#open">Open</a>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogClose asChild>
            <a href="#close">Close</a>
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByText("Open");
    expect(trigger.tagName).toBe("A");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger);
    expect(screen.getByText("Close").tagName).toBe("A");
    await user.click(screen.getByText("Close"));
    expect(screen.queryByText("Title")).not.toBeInTheDocument();
  });

  it("headless Dialog", async () => {
    const user = userEvent.setup();
    render(
      <HDialog.Dialog>
        <HDialog.DialogTrigger asChild>
          <a href="#open">Open</a>
        </HDialog.DialogTrigger>
        <HDialog.DialogContent>
          <HDialog.DialogTitle>Title</HDialog.DialogTitle>
          <HDialog.DialogClose asChild>
            <a href="#close">Close</a>
          </HDialog.DialogClose>
        </HDialog.DialogContent>
      </HDialog.Dialog>,
    );
    expect(screen.getByText("Open").tagName).toBe("A");
    await user.click(screen.getByText("Open"));
    expect(screen.getByText("Close").tagName).toBe("A");
    await user.click(screen.getByText("Close"));
    expect(screen.queryByText("Title")).not.toBeInTheDocument();
  });

  it("styled and headless Menu", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Menu>
          <MenuTrigger asChild>
            <a href="#m1">Styled</a>
          </MenuTrigger>
          <MenuContent>
            <MenuItem>One</MenuItem>
          </MenuContent>
        </Menu>
        <HMenu.Menu>
          <HMenu.MenuTrigger asChild>
            <a href="#m2">Plain</a>
          </HMenu.MenuTrigger>
          <HMenu.MenuContent>
            <HMenu.MenuItem>Two</HMenu.MenuItem>
          </HMenu.MenuContent>
        </HMenu.Menu>
      </>,
    );
    for (const [label, item] of [
      ["Styled", "One"],
      ["Plain", "Two"],
    ]) {
      const trigger = screen.getByText(label as string);
      expect(trigger.tagName).toBe("A");
      expect(trigger).toHaveAttribute("aria-haspopup");
      await user.click(trigger);
      expect(await screen.findByText(item as string)).toBeInTheDocument();
      await user.keyboard("{Escape}");
    }
  });

  it("styled and headless Popover", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Popover>
          <PopoverTrigger asChild>
            <a href="#p1">Styled</a>
          </PopoverTrigger>
          <PopoverContent>Body one</PopoverContent>
        </Popover>
        <HPopover.Popover>
          <HPopover.PopoverTrigger asChild>
            <a href="#p2">Plain</a>
          </HPopover.PopoverTrigger>
          <HPopover.PopoverContent>Body two</HPopover.PopoverContent>
        </HPopover.Popover>
      </>,
    );
    for (const [label, body] of [
      ["Styled", "Body one"],
      ["Plain", "Body two"],
    ]) {
      const trigger = screen.getByText(label as string);
      expect(trigger.tagName).toBe("A");
      await user.click(trigger);
      expect(await screen.findByText(body as string)).toBeInTheDocument();
    }
  });
});
