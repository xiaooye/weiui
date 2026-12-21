import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useWorkingStatus } from "../use-working-status";

describe("useWorkingStatus", () => {
  it("keeps one controller and tells Core the label", () => {
    const { result, rerender } = renderHook(
      (label: string) => useWorkingStatus({ label, minLabelInterval: 0 }),
      { initialProps: "Searching" },
    );
    const controller = result.current;
    expect(controller.getState().label).toBe("Searching");
    rerender("Reading");
    expect(result.current).toBe(controller);
    expect(controller.getState().label).toBe("Reading");
  });

  it("follows whether it is active", () => {
    const { result, rerender } = renderHook((active: boolean) => useWorkingStatus({ active }), {
      initialProps: true,
    });
    expect(result.current.isActive()).toBe(true);
    rerender(false);
    expect(result.current.isActive()).toBe(false);
  });
});
