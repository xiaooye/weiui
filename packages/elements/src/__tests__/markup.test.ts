/*
 * The markup helper's placement check (`scripts/markup.ts`): a part sits in its parent, or in one
 * of the optional wrappers the specification lets come between (`via`), which sits in that parent.
 */
import { describe, expect, it } from "vitest";
import { anatomies } from "../../scripts/anatomy.generated";
import { type Child, family, part, printMarkup } from "../../scripts/markup";

const menu = (...children: Child[]) =>
  printMarkup(
    anatomies,
    family("Menu", { defaultOpen: true }, part("trigger", {}, "Actions"), ...children),
  );

describe("markup placement", () => {
  it("takes a menu's item, heading and separator in a group in the content", () => {
    const { html } = menu(
      part(
        "content",
        {},
        part(
          "group",
          {},
          part("label", {}, "Edit"),
          part("item", {}, "Copy"),
          part("checkbox-item", {}, "Word wrap"),
          part("radio-item", { value: "a" }, "A"),
          part("separator"),
        ),
      ),
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const group = page.querySelector('[data-part="content"] > [data-part="group"]');
    // Written by its marker; the element, once defined, marks each an item.
    for (const marker of ["item", "checkbox-item", "radio-item", "separator"])
      expect(group?.querySelector(`:scope > [data-part="${marker}"]`), marker).not.toBeNull();
    expect(group?.querySelector(':scope > [data-part="label"]')).not.toBeNull();
  });

  it("takes a menu's item straight in the content", () => {
    expect(() => menu(part("content", {}, part("item", {}, "Copy")))).not.toThrow();
  });

  it("refuses a menu's item outside the content", () => {
    expect(() => menu(part("item", {}, "Copy"))).toThrow(/"item" sits in its "content"/);
  });

  it("refuses a menu's item in a group that is not in the content", () => {
    expect(() => menu(part("group", {}, part("item", {}, "Copy")))).toThrow(
      /"group" sits in its "content"/,
    );
  });

  it("lets one wrapper come between, not two", () => {
    expect(() =>
      menu(part("content", {}, part("group", {}, part("group", {}, part("item", {}, "Copy"))))),
    ).toThrow(/"group" sits in its "content", not in "group"/);
  });

  it("takes a sidebar's item in a group", () => {
    expect(() =>
      printMarkup(
        anatomies,
        family(
          "Sidebar",
          {},
          part(
            "content",
            {},
            part("group", {}, part("groupLabel", {}, "Main"), part("item", {}, "Dashboard")),
          ),
        ),
      ),
    ).not.toThrow();
  });

  it("writes no part of a command palette: its groups and items come from its `items`", () => {
    // Were its group or item ever written as parts, they would need a case here like the menu's.
    expect(anatomies.CommandPalette?.parts).toEqual({});
  });
});
