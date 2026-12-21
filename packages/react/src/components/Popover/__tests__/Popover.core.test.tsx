import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../Popover";

describe("Popover on Core", () => {
  it("closes on a second press of its trigger, rather than closing and opening again", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Body</PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByText("Open"));
    expect(screen.getByText("Body")).toBeInTheDocument();
    await user.click(screen.getByText("Open"));
    expect(screen.queryByText("Body")).not.toBeInTheDocument();
  });

  it("gives its content the dialog role its trigger announces, named by what the owner gives", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Filters">Body</PopoverContent>
      </Popover>,
    );
    await user.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog", { name: "Filters" })).toHaveTextContent("Body");
  });

  it("points its trigger at the content only while the content is there", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent data-testid="content">
          <PopoverClose>Done</PopoverClose>
        </PopoverContent>
      </Popover>,
    );
    const trigger = screen.getByText("Open");
    expect(trigger).not.toHaveAttribute("aria-controls");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-controls", screen.getByTestId("content").id);
    // The close button is named by its own content.
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });
});
