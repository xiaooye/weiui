import { describe, expect, it } from "vitest";
import { isDrag } from "../layout.js";

describe("isDrag", () => {
  it("is false for a movement of 4px or less", () => {
    expect(isDrag({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe(false);
    expect(isDrag({ x: 0, y: 0 }, { x: 4, y: 0 })).toBe(false);
  });

  it("is true past 4px, along either axis or both", () => {
    expect(isDrag({ x: 0, y: 0 }, { x: 5, y: 0 })).toBe(true);
    expect(isDrag({ x: 0, y: 0 }, { x: 0, y: -5 })).toBe(true);
    expect(isDrag({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(true);
  });
});
