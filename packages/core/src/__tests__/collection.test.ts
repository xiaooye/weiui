import { describe, expect, it } from "vitest";
import { createCollection } from "../index";

const items = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
  { value: "d", label: "D" },
];

describe("collection.nextEnabled", () => {
  it("lands on the last item when nothing is highlighted and the step is up", () => {
    expect(createCollection(items).nextEnabled(-1, -1)).toBe(3);
  });

  it("lands on the first item when nothing is highlighted and the step is down", () => {
    expect(createCollection(items).nextEnabled(-1, 1)).toBe(0);
  });

  it("passes over disabled items at either end", () => {
    const collection = createCollection([
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B" },
      { value: "c", label: "C" },
      { value: "d", label: "D", disabled: true },
    ]);
    expect(collection.nextEnabled(-1, -1)).toBe(2);
    expect(collection.nextEnabled(-1, 1)).toBe(1);
  });

  it("wraps around from either end, and gives -1 when nothing can be reached", () => {
    const collection = createCollection(items);
    expect(collection.nextEnabled(3, 1)).toBe(0);
    expect(collection.nextEnabled(0, -1)).toBe(3);
    expect(createCollection([{ value: "a", label: "A", disabled: true }]).nextEnabled(-1, -1)).toBe(
      -1,
    );
    expect(createCollection().nextEnabled(-1, -1)).toBe(-1);
  });
});
