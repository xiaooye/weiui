import { describe, expect, it, vi } from "vitest";
import { createAccordionController, createIds, type PartElement, partSelector } from "../index";

/** A page of one accordion, as far as the controller reads it: the root and the headers inside. */
function page(headers: number, options: { nested?: number } = {}) {
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return [...triggers, ...foreign];
    },
  };
  const header = (owner: unknown) => ({
    focus: vi.fn(),
    closest: () => owner,
    querySelectorAll: () => [],
  });
  const triggers = Array.from({ length: headers }, () => header(root));
  const foreign = Array.from({ length: options.nested ?? 0 }, () => header({}));
  const press = (key: string, target: unknown) => {
    const event = { key, target, currentTarget: root, preventDefault: vi.fn() };
    createAccordionController({ id: "a" }).getRootProps().listeners?.keydown?.(event);
    return event;
  };
  return { root, triggers, foreign, asked, press };
}

describe("accordion: keyboard", () => {
  it("walks the headers with the arrow keys, Home and End, and wraps around", () => {
    const { triggers, press } = page(3);
    const [first, second, third] = triggers;

    expect(press("ArrowDown", first).preventDefault).toHaveBeenCalled();
    expect(second?.focus).toHaveBeenCalledTimes(1);

    press("End", first);
    expect(third?.focus).toHaveBeenCalledTimes(1);

    press("ArrowDown", third);
    expect(first?.focus).toHaveBeenCalledTimes(1);

    press("ArrowUp", first);
    expect(third?.focus).toHaveBeenCalledTimes(2);

    press("Home", third);
    expect(first?.focus).toHaveBeenCalledTimes(2);
  });

  it("leaves a key alone when it is pressed anywhere but on a header", () => {
    const { triggers, press } = page(2);
    const event = press("ArrowDown", { somewhere: "inside a panel" });
    expect(event.preventDefault).not.toHaveBeenCalled();
    for (const trigger of triggers) expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("leaves other keys, and a key that would not move focus, alone", () => {
    const { triggers, press } = page(2);
    expect(press("Enter", triggers[0]).preventDefault).not.toHaveBeenCalled();
    expect(press("Home", triggers[0]).preventDefault).not.toHaveBeenCalled();
  });

  it("asks only for headers that can take focus, and skips a nested accordion's", () => {
    const { triggers, foreign, asked, press } = page(2, { nested: 1 });
    press("ArrowDown", triggers[1]);
    expect(asked).toEqual([`${partSelector("accordion", "trigger")}:not([disabled])`]);
    expect(triggers[0]?.focus).toHaveBeenCalledTimes(1);
    expect(foreign[0]?.focus).not.toHaveBeenCalled();
  });
});

describe("accordion: who holds the state", () => {
  it("holds it itself by default", () => {
    const onValueChange = vi.fn();
    const controller = createAccordionController({ id: "a", onValueChange });
    controller.toggle("one");
    expect(controller.isExpanded("one")).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(["one"]);
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: readonly string[] = ["one"];
    const onValueChange = vi.fn();
    const controller = createAccordionController({
      id: "a",
      type: "multiple",
      value: () => held,
      onValueChange,
    });
    const before = controller.getState();

    controller.toggle("two");
    expect(onValueChange).toHaveBeenLastCalledWith(["one", "two"]);
    expect(controller.isExpanded("two")).toBe(false);
    expect(controller.getState()).toBe(before);

    held = ["one", "two"];
    expect(controller.isExpanded("two")).toBe(true);
    expect(controller.getTriggerProps("two").attributes).toMatchObject({ "aria-expanded": true });
  });

  it("reads the type when it toggles, so the owner can change it", () => {
    let type: "single" | "multiple" = "multiple";
    const controller = createAccordionController({ id: "a", type: () => type });
    controller.toggle("one");
    controller.toggle("two");
    expect([...controller.getState().expanded]).toEqual(["one", "two"]);
    type = "single";
    controller.toggle("three");
    expect([...controller.getState().expanded]).toEqual(["three"]);
  });
});

describe("accordion: a closed panel", () => {
  it("is hidden by attribute unless a stylesheet is to collapse it", () => {
    const plain = createAccordionController({ id: "a" });
    expect(plain.getContentProps("one").attributes).toMatchObject({
      "data-state": "closed",
      hidden: true,
    });
    expect(plain.getContentProps("one").attributes).not.toHaveProperty("inert");

    const styled = createAccordionController({ id: "a", closedContent: "inert" });
    expect(styled.getContentProps("one").attributes).toMatchObject({
      "data-state": "closed",
      inert: true,
      // Out of the landmarks too: Firefox lists an inert region by its name.
      "aria-hidden": "true",
    });
    expect(styled.getContentProps("one").attributes).not.toHaveProperty("hidden");
    styled.toggle("one");
    expect(styled.getContentProps("one").attributes).toMatchObject({
      "data-state": "open",
      inert: false,
      "aria-hidden": undefined,
    });
  });

  it("is named by its header, and the header points at it", () => {
    const controller = createAccordionController({ id: "a" });
    const trigger = controller.getTriggerProps("one").attributes;
    const content = controller.getContentProps("one").attributes;
    expect(trigger?.["aria-controls"]).toBe(content?.id);
    expect(content?.["aria-labelledby"]).toBe(trigger?.id);
  });
});

describe("ids", () => {
  it("never hold whitespace, and stay different for different values", () => {
    const ids = createIds("accordion", "a");
    const spaced = ids.part("content", "billing address");
    expect(spaced).not.toMatch(/\s/);
    expect(spaced).not.toBe(ids.part("content", "billing%20address"));
    expect(ids.part("content", "plain")).toBe("a-content-plain");
  });
});

describe("setItemOpen", () => {
  it("opens or closes one item as its header would, and only when it changes", () => {
    const onValueChange = vi.fn();
    const accordion = createAccordionController({ id: "a", type: "multiple", onValueChange });
    accordion.setItemOpen("one", undefined);
    expect(onValueChange).not.toHaveBeenCalled();
    accordion.setItemOpen("one", true);
    expect(accordion.isExpanded("one")).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(["one"]);
    accordion.setItemOpen("one", true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    accordion.setItemOpen("one", false);
    expect(accordion.isExpanded("one")).toBe(false);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("in a single accordion, opening one closes the other", () => {
    const accordion = createAccordionController({ id: "a", defaultValue: ["one"] });
    accordion.setItemOpen("two", true);
    expect(accordion.isExpanded("one")).toBe(false);
    expect(accordion.isExpanded("two")).toBe(true);
  });
});
