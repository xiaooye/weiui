import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { type OutsidePressTarget, useOutsidePress } from "../use-outside-press";

function Fixture({
  controller,
  onInteractOutside,
}: {
  controller: OutsidePressTarget;
  onInteractOutside?: (event: MouseEvent) => void;
}) {
  const content = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useOutsidePress([content, trigger], controller, true, onInteractOutside);
  return (
    <div>
      <button ref={trigger} type="button">
        Trigger
      </button>
      <div ref={content}>
        <button type="button">Inside</button>
      </div>
      <button type="button">Outside</button>
    </div>
  );
}

describe("useOutsidePress", () => {
  it("does not report a press in any of the inside regions", () => {
    const controller = { interactOutside: vi.fn() };
    render(<Fixture controller={controller} />);
    for (const name of ["Inside", "Trigger"]) {
      fireEvent.pointerDown(screen.getByText(name));
      fireEvent.mouseDown(screen.getByText(name));
    }
    expect(controller.interactOutside).not.toHaveBeenCalled();
  });

  it("reports a press outside on pointerdown, and its mousedown not again", () => {
    const controller = { interactOutside: vi.fn() };
    render(<Fixture controller={controller} />);
    const outside = screen.getByText("Outside");
    fireEvent.pointerDown(outside);
    expect(controller.interactOutside).toHaveBeenCalledTimes(1);
    fireEvent.mouseDown(outside);
    expect(controller.interactOutside).toHaveBeenCalledTimes(1);
    expect(controller.interactOutside.mock.calls[0]?.[0].target).toBe(outside);
  });

  it("reports a mousedown that no pointerdown came before", () => {
    const controller = { interactOutside: vi.fn() };
    render(<Fixture controller={controller} />);
    fireEvent.mouseDown(screen.getByText("Outside"));
    fireEvent.mouseDown(screen.getByText("Outside"));
    expect(controller.interactOutside).toHaveBeenCalledTimes(2);
  });

  it("hands the owner a cancelable event of its own when Core asks", () => {
    const onInteractOutside = vi.fn((event: MouseEvent) => event.preventDefault());
    const controller: OutsidePressTarget = {
      interactOutside: (event, ask) => ask?.(event ?? {}),
    };
    render(<Fixture controller={controller} onInteractOutside={onInteractOutside} />);
    fireEvent.pointerDown(screen.getByText("Outside"));
    expect(onInteractOutside).toHaveBeenCalledTimes(1);
    expect(onInteractOutside.mock.calls[0]?.[0].defaultPrevented).toBe(true);
  });
});
