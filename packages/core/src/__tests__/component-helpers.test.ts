import { describe, expect, it } from "vitest";
import {
  collapseTrail,
  cssLength,
  cssValue,
  gridLine,
  gridTracks,
  initialsOf,
  isExternalHref,
  nameColorOf,
  removeKeepingFocus,
  textContentOf,
  trailEllipsisAfter,
  trailShows,
} from "../index";

const trail = (count: number) =>
  Array.from({ length: count * 2 - 1 }, (_, at) => (at % 2 === 0 ? "item" : "separator"));

describe("collapseTrail", () => {
  it("keeps every child when the items fit", () => {
    expect(collapseTrail(trail(3), 3)).toBeUndefined();
    expect(collapseTrail(trail(5), undefined)).toBeUndefined();
    expect(collapseTrail(trail(5), 0)).toBeUndefined();
  });

  it("keeps the first item and the last ones, an ellipsis between", () => {
    // Home / Products / Computers / Laptops / Ultrabook, at most 3.
    expect(collapseTrail(trail(5), 3)).toEqual([0, 1, "ellipsis", 5, 6, 7, 8]);
  });

  it("works without separators", () => {
    expect(collapseTrail(["item", "item", "item", "item"], 2)).toEqual([0, "ellipsis", 3]);
  });
});

describe("isExternalHref", () => {
  it("tells an address off the site", () => {
    expect(isExternalHref("https://example.com")).toBe(true);
    expect(isExternalHref("//cdn.example.com")).toBe(true);
    expect(isExternalHref("mailto:a@example.com")).toBe(true);
    expect(isExternalHref("#home")).toBe(false);
    expect(isExternalHref("/docs")).toBe(false);
    expect(isExternalHref(undefined)).toBe(false);
  });
});

describe("removeKeepingFocus", () => {
  it("puts focus beside what was removed while holding it", async () => {
    const focused: string[] = [];
    const after = {
      getAttribute: () => null,
      closest: () => null,
      focus: () => focused.push("after"),
    };
    const document = {
      activeElement: { id: "remove" } as unknown,
      body: { querySelectorAll: () => [after] },
    };
    let connected = true;
    const chip = {
      ownerDocument: document,
      contains: (node: unknown) => node === document.activeElement || node === chip,
      compareDocumentPosition: () => 4,
      get isConnected() {
        return connected;
      },
    };
    removeKeepingFocus(chip as unknown as Element, () => {
      connected = false;
      document.activeElement = document.body;
    });
    await Promise.resolve();
    expect(focused).toEqual(["after"]);
  });

  it("only removes when focus was elsewhere", () => {
    let removed = false;
    const document = { activeElement: {}, body: {} };
    const chip = { ownerDocument: document, contains: () => false };
    removeKeepingFocus(chip as unknown as Element, () => {
      removed = true;
    });
    expect(removed).toBe(true);
  });
});

describe("avatar", () => {
  it("reads initials and a color from a name", () => {
    expect(initialsOf("Ada Lovelace")).toBe("AL");
    expect(initialsOf("Grace Brewster Hopper")).toBe("GH");
    expect(initialsOf("plato")).toBe("PL");
    expect(initialsOf("  ")).toBe("");
    expect(nameColorOf("Ada Lovelace")).toBe(nameColorOf("Ada Lovelace"));
  });
});

describe("trail children", () => {
  const kinds = [
    "item",
    "separator",
    "item",
    "separator",
    "item",
    "separator",
    "item",
    "separator",
    "item",
  ];
  it("tells each child whether it shows, and where the ellipsis goes", () => {
    expect(kinds.map((_, at) => trailShows(kinds, at, 3))).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(kinds.map((_, at) => trailEllipsisAfter(kinds, at, 3))).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(trailShows(kinds, -1, 3)).toBe(true);
    expect(trailShows(kinds, 2, undefined)).toBe(true);
  });

  it("reads an element's text", () => {
    expect(textContentOf({ textContent: "  Design " })).toBe("Design");
    expect(textContentOf(null)).toBe("");
  });
});

describe("cssLength", () => {
  it("reads a number as pixels and keeps a CSS length as written", () => {
    expect(cssLength(120)).toBe("120px");
    expect(cssLength("50%")).toBe("50%");
    expect(cssLength(undefined)).toBeUndefined();
    expect(cssLength("")).toBeUndefined();
  });
});

describe("gridTracks", () => {
  it("keeps a template as written, over a count of equal tracks long content does not widen", () => {
    expect(gridTracks(undefined, 3)).toBe("repeat(3, minmax(0, 1fr))");
    expect(gridTracks("1fr 2fr", undefined)).toBe("1fr 2fr");
    expect(gridTracks("subgrid", 3)).toBe("subgrid");
    expect(gridTracks(undefined, undefined)).toBeUndefined();
    for (const count of [0, -1, 1.5, Number.NaN]) expect(gridTracks("", count)).toBeUndefined();
  });
});

describe("gridLine", () => {
  it("keeps a placement as written, over a span of tracks", () => {
    expect(gridLine("1 / -1", 2)).toBe("1 / -1");
    expect(gridLine(undefined, 2)).toBe("span 2");
    for (const span of [0, -2, 0.5]) expect(gridLine(undefined, span)).toBeUndefined();
    expect(gridLine("1 / -1", 2, "main")).toBe("main");
  });
});

describe("cssValue", () => {
  it("keeps one value of one declaration, and nothing that could end it", () => {
    expect(cssValue(' "head head" "nav main" ')).toBe('"head head" "nav main"');
    expect(cssValue("1fr; background: red")).toBeUndefined();
    expect(cssValue("x } body { color: red")).toBeUndefined();
    expect(cssValue("")).toBeUndefined();
  });
});
