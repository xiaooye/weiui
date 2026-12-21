import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useUsageMeter } from "../use-usage-meter";

describe("useUsageMeter", () => {
  it("gives Core's controller the numbers and follows new ones", () => {
    const { result, rerender } = renderHook((used: number) => useUsageMeter({ used, max: 100 }), {
      initialProps: 10,
    });
    const controller = result.current;
    expect(controller.getRootProps().attributes?.["aria-valuenow"]).toBe(10);
    rerender(96);
    expect(result.current).toBe(controller);
    expect(controller.getRootProps().attributes?.["aria-valuenow"]).toBe(96);
    expect(controller.getRootProps().attributes?.["data-level"]).toBe("critical");
  });

  it("uses the given id", () => {
    const { result } = renderHook(() => useUsageMeter({ id: "meter", used: 1, max: 2 }));
    expect(result.current.getLabelProps().attributes?.id).toMatch(/^meter/);
  });
});
