import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Tooltip, TooltipContent, TooltipTrigger } from "../Tooltip";

describe("Tooltip on Core", () => {
  it("keeps the trigger child's own describing IDs, ref and handlers", () => {
    const ref = createRef<HTMLButtonElement>();
    const onFocus = vi.fn();
    render(
      <>
        <p id="hint">Hint</p>
        <Tooltip closeDelay={0}>
          <TooltipTrigger>
            <button ref={ref} aria-describedby="hint" onFocus={onFocus}>
              Save
            </button>
          </TooltipTrigger>
          <TooltipContent>Saves the draft</TooltipContent>
        </Tooltip>
      </>,
    );
    const trigger = screen.getByText("Save");
    expect(ref.current).toBe(trigger);
    expect(trigger).toHaveAttribute("aria-describedby", "hint");
    fireEvent.focus(trigger);
    expect(onFocus).toHaveBeenCalled();
    expect(trigger).toHaveAttribute("aria-describedby", `hint ${screen.getByRole("tooltip").id}`);
    fireEvent.blur(trigger);
    expect(trigger).toHaveAttribute("aria-describedby", "hint");
  });

  it("waits out its close delay, and a return of the pointer keeps it open", () => {
    vi.useFakeTimers();
    try {
      render(
        <Tooltip closeDelay={200}>
          <TooltipTrigger>
            <button>Hover</button>
          </TooltipTrigger>
          <TooltipContent>Tip</TooltipContent>
        </Tooltip>,
      );
      const trigger = screen.getByText("Hover");
      fireEvent.pointerEnter(trigger);
      fireEvent.pointerLeave(trigger);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.pointerEnter(trigger);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.pointerLeave(trigger);
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
