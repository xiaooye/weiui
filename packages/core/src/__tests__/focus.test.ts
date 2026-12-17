import { describe, expect, it, vi } from "vitest";
import { moveFocusByKey } from "../index";

function targets(count: number) {
  return Array.from({ length: count }, (_, index) => ({ index, focus: vi.fn() }));
}

describe("moveFocusByKey", () => {
  it("returns the target it focused, and prevents the key", () => {
    const list = targets(3);
    const preventDefault = vi.fn();
    const reached = moveFocusByKey({ key: "ArrowDown", target: list[0], preventDefault }, list);
    expect(reached).toBe(list[1]);
    expect(list[1]?.focus).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it("returns undefined for a key it does not take, and leaves the key alone", () => {
    const list = targets(3);
    const preventDefault = vi.fn();
    expect(
      moveFocusByKey({ key: "ArrowRight", target: list[0], preventDefault }, list),
    ).toBeUndefined();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("wraps around by default, and stays at an end without `loop`", () => {
    const list = targets(3);
    expect(moveFocusByKey({ key: "ArrowDown", target: list[2] }, list)).toBe(list[0]);
    const preventDefault = vi.fn();
    expect(
      moveFocusByKey({ key: "ArrowDown", target: list[2], preventDefault }, list, { loop: false }),
    ).toBeUndefined();
    expect(moveFocusByKey({ key: "ArrowUp", target: list[0] }, list, { loop: false })).toBe(
      undefined,
    );
    expect(preventDefault).not.toHaveBeenCalled();
    expect(list[0]?.focus).toHaveBeenCalledTimes(1);
  });

  it("takes the arrow keys of both axes when asked", () => {
    const list = targets(3);
    const both = { orientation: "both" } as const;
    expect(moveFocusByKey({ key: "ArrowRight", target: list[0] }, list, both)).toBe(list[1]);
    expect(moveFocusByKey({ key: "ArrowDown", target: list[1] }, list, both)).toBe(list[2]);
    expect(moveFocusByKey({ key: "ArrowLeft", target: list[2] }, list, both)).toBe(list[1]);
    expect(moveFocusByKey({ key: "ArrowUp", target: list[1] }, list, both)).toBe(list[0]);
    expect(moveFocusByKey({ key: "End", target: list[0] }, list, both)).toBe(list[2]);
  });

  it("acts only on a key from one of its targets", () => {
    const list = targets(2);
    expect(moveFocusByKey({ key: "ArrowDown", target: {} }, list)).toBeUndefined();
  });
});
