import { describe, expect, it, vi } from "vitest";
import { caretRect, createPromptSuggestionsController } from "../../ai";

describe("createPromptSuggestionsController", () => {
  const items = [
    { value: "plan", label: "Plan a trip" },
    { value: "explain", label: "Explain this code", disabled: true },
  ];

  it("is a named group of buttons", () => {
    const controller = createPromptSuggestionsController({ id: "s", items });
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Suggestions",
      "data-variant": "fill",
    });
    expect(controller.getItemProps(0).attributes).toMatchObject({
      type: "button",
      id: "s-item-plan",
    });
    expect(controller.getItemProps(1).attributes?.["aria-disabled"]).toBe("true");
  });

  it("chooses an item with its action, and never a disabled one", () => {
    const onSelect = vi.fn();
    let action: "fill" | "send" = "fill";
    const controller = createPromptSuggestionsController({
      id: "s",
      items,
      action: () => action,
      onSelect,
    });
    expect(controller.select(0)).toEqual({ item: items[0], action: "fill" });
    action = "send";
    controller.select(0);
    expect(onSelect.mock.calls).toEqual([
      [items[0], "fill"],
      [items[0], "send"],
    ]);
    expect(controller.select(1)).toBeUndefined();
  });
});

/** A page laid out by hand: the mirror's marker sits where `place` says the text puts it. */
function page(markerAt: { left: number; top: number }) {
  const appended: { removed: boolean; text: string }[] = [];
  const document = {
    body: { append: () => {} },
    defaultView: {
      getComputedStyle: () => ({
        lineHeight: "20px",
        fontSize: "16px",
        borderLeftWidth: "1px",
        borderTopWidth: "1px",
        paddingTop: "8px",
      }),
    },
    createElement: () => {
      const node = {
        style: {} as Record<string, string>,
        textContent: "" as string | null,
        offsetLeft: markerAt.left,
        offsetTop: markerAt.top,
        offsetHeight: 20,
        removed: false,
        append: () => {},
        remove: () => {
          node.removed = true;
        },
      };
      appended.push({
        get removed() {
          return node.removed;
        },
        get text() {
          return node.textContent ?? "";
        },
      });
      return node;
    },
  };
  return { document, appended };
}

describe("caretRect", () => {
  it("puts the caret at the textarea's box plus the marker's place in the mirror, less the scroll", () => {
    const { document, appended } = page({ left: 30, top: 48 });
    const textarea = {
      value: "Hello\nwor",
      selectionStart: 9,
      scrollTop: 20,
      scrollLeft: 0,
      ownerDocument: document,
      getBoundingClientRect: () => ({ left: 100, top: 400, width: 300, height: 80 }),
    };
    expect(caretRect(textarea)).toEqual({ left: 131, top: 429, width: 1, height: 20 });
    // The mirror holds the text before the caret; the marker, the rest (or a stand-in). It goes.
    expect(appended.map((each) => each.text)).toEqual(["Hello\nwor", "."]);
    expect(appended[0]?.removed).toBe(true);
  });

  it("measures at a given position", () => {
    const { document, appended } = page({ left: 0, top: 0 });
    caretRect(
      {
        value: "abcdef",
        selectionStart: 6,
        scrollTop: 0,
        scrollLeft: 0,
        ownerDocument: document,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }),
      },
      2,
    );
    expect(appended.map((each) => each.text)).toEqual(["ab", "cdef"]);
  });

  it("gives nothing where nothing is laid out, or for something that is not a textarea", () => {
    const { document } = page({ left: 0, top: 0 });
    expect(
      caretRect({
        value: "",
        selectionStart: 0,
        scrollTop: 0,
        scrollLeft: 0,
        ownerDocument: document,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      }),
    ).toBeUndefined();
    expect(caretRect(null)).toBeUndefined();
    expect(caretRect({ value: "x" })).toBeUndefined();
  });
});
