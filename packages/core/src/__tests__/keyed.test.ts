import { describe, expect, it } from "vitest";
import { keyedEntries } from "../index";

describe("keyedEntries", () => {
  it("keeps each object's key as others come and go, and tells a repeat apart by its turn", () => {
    const a = { name: "a" };
    const b = { name: "b" };
    const c = { name: "c" };
    const first = keyedEntries([a, b, c]);
    expect(first.map((entry) => entry.index)).toEqual([0, 1, 2]);
    expect(first.map((entry) => entry.item)).toEqual([a, b, c]);
    const later = keyedEntries([b, c]);
    expect(later.map((entry) => entry.key)).toEqual([first[1]?.key, first[2]?.key]);
    expect(later.map((entry) => entry.index)).toEqual([0, 1]);
    const repeated = keyedEntries([a, a]);
    expect(repeated[0]?.key).toBe(first[0]?.key);
    expect(new Set(repeated.map((entry) => entry.key)).size).toBe(2);
  });
});
