import { describe, expect, it, vi } from "vitest";
import {
  focusClosestOnRemoval,
  focusPart,
  leaveElement,
  moveFocusByKey,
  partSelector,
  tabStopBeside,
} from "../index";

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

  it("runs the horizontal arrows the other way right to left, and nothing else", () => {
    const list = targets(3);
    const rtl = { orientation: "both", direction: "rtl" } as const;
    expect(moveFocusByKey({ key: "ArrowLeft", target: list[0] }, list, rtl)).toBe(list[1]);
    expect(moveFocusByKey({ key: "ArrowRight", target: list[1] }, list, rtl)).toBe(list[0]);
    expect(moveFocusByKey({ key: "ArrowDown", target: list[0] }, list, rtl)).toBe(list[1]);
    expect(moveFocusByKey({ key: "ArrowUp", target: list[1] }, list, rtl)).toBe(list[0]);
    expect(moveFocusByKey({ key: "End", target: list[0] }, list, rtl)).toBe(list[2]);
    const horizontal = { orientation: "horizontal", direction: "rtl" } as const;
    expect(moveFocusByKey({ key: "ArrowLeft", target: list[2] }, list, horizontal)).toBe(list[0]);
    // A vertical list has no horizontal arrows to mirror.
    expect(
      moveFocusByKey({ key: "ArrowLeft", target: list[0] }, list, {
        orientation: "vertical",
        direction: "rtl",
      }),
    ).toBeUndefined();
  });

  it("acts only on a key from one of its targets", () => {
    const list = targets(2);
    expect(moveFocusByKey({ key: "ArrowDown", target: {} }, list)).toBeUndefined();
  });
});

describe("tabStopBeside", () => {
  /** A page of elements in order; `inside` lists those the leaving element holds. */
  function page(names: readonly string[], leaving: string, inside: readonly string[] = []) {
    const elements = names.map((name) => ({ name }) as unknown as HTMLElement & { name: string });
    const at = (element: unknown) => elements.indexOf(element as HTMLElement & { name: string });
    const self = elements[names.indexOf(leaving)];
    const body = { querySelectorAll: () => elements.filter((each) => each !== self) };
    Object.assign(self as object, {
      ownerDocument: { body },
      contains: (other: unknown) => inside.includes((other as { name: string }).name),
      compareDocumentPosition: (other: unknown) =>
        at(other) > names.indexOf(leaving) ? 4 : at(other) < names.indexOf(leaving) ? 2 : 0,
    });
    return {
      self: self as unknown as Element,
      byName: (name: string) => elements[names.indexOf(name)],
    };
  }

  it("is the first tab stop after the element, not one inside it", () => {
    const { self, byName } = page(["before", "chip", "remove", "next", "last"], "chip", ["remove"]);
    expect(tabStopBeside(self)).toBe(byName("next"));
  });

  it("leaveElement focuses the first tab stop after the element, or the last before it", () => {
    const names = ["before", "log", "message", "prompt"];
    const { self, byName } = page(names, "log", ["message"]);
    for (const name of names) Object.assign(byName(name) as object, { focus: vi.fn() });
    leaveElement(self, "after");
    expect(byName("prompt")?.focus).toHaveBeenCalledTimes(1);
    leaveElement(self, "before");
    expect(byName("before")?.focus).toHaveBeenCalledTimes(1);
    expect(byName("message")?.focus).not.toHaveBeenCalled();
  });

  it("is the last one before it when none comes after, and none on an empty page", () => {
    const { self, byName } = page(["first", "before", "chip", "remove"], "chip", ["remove"]);
    expect(tabStopBeside(self)).toBe(byName("before"));
    expect(tabStopBeside(page(["chip"], "chip").self)).toBeNull();
  });
});

describe("focusClosestOnRemoval", () => {
  /** A button in an article, on a page whose focus the test moves. */
  function page() {
    const listeners = new Map<string, (event: { relatedTarget: unknown }) => void>();
    const body = {};
    const document = { activeElement: body as unknown, body };
    const article = { isConnected: true, focus: vi.fn() };
    const button = {
      ownerDocument: document,
      isConnected: true,
      parentElement: { closest: () => article },
      addEventListener: (name: string, listener: (event: { relatedTarget: unknown }) => void) =>
        listeners.set(name, listener),
      removeEventListener: (name: string) => listeners.delete(name),
    };
    const fire = (name: string, relatedTarget: unknown = null) =>
      listeners.get(name)?.({ relatedTarget });
    return { document, article, button: button as unknown as HTMLElement, raw: button, fire };
  }
  const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

  it("focuses the closest article when the focused element goes and focus is lost", async () => {
    const { article, button, raw, fire } = page();
    const release = focusClosestOnRemoval(button, "article");
    fire("focus");
    fire("blur", null);
    release();
    raw.isConnected = false;
    await settle();
    expect(article.focus).toHaveBeenCalledTimes(1);
  });

  it("leaves focus alone when it was elsewhere, or went elsewhere", async () => {
    const { article, button, raw, document, fire } = page();
    const release = focusClosestOnRemoval(button, "article");
    fire("focus");
    fire("blur", {});
    release();
    raw.isConnected = false;
    await settle();
    expect(article.focus).not.toHaveBeenCalled();
    const second = page();
    const other = {};
    const releaseSecond = focusClosestOnRemoval(second.button, "article");
    second.fire("focus");
    releaseSecond();
    second.raw.isConnected = false;
    second.document.activeElement = other;
    await settle();
    expect(second.article.focus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("focusPart", () => {
  it("focuses the part found inside the root, and does nothing without one", () => {
    const deny = { focus: vi.fn() };
    const root = {
      querySelector: (selector: string) =>
        selector === partSelector("confirmation", "deny") ? deny : null,
    } as unknown as Element;
    focusPart(root, "confirmation", "deny");
    expect(deny.focus).toHaveBeenCalledTimes(1);
    focusPart(root, "confirmation", "approve");
    focusPart(null, "confirmation", "deny");
    expect(deny.focus).toHaveBeenCalledTimes(1);
  });
});
