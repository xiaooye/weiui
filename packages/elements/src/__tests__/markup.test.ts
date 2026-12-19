/*
 * The markup helper (`scripts/markup.ts`): its placement check — a part sits in its parent, or in
 * one of the optional wrappers the specification lets come between (`via`), which sits in that
 * parent — and where it marks a named slot's content with `slot`, as the element reads it.
 */
import { a11y } from "@weiui/scenarios";
import { afterEach, describe, expect, it } from "vitest";
import { anatomies } from "../../scripts/anatomy.generated";
import {
  type Child,
  family,
  type Inner,
  type InnerNode,
  part,
  printMarkup,
} from "../../scripts/markup";
import { flush, mount } from "./run";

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

/*
 * The element reads a named slot in its own element (a button's `<button>`) off that element's
 * children, by their `slot`; in any other plan element the consumer writes (an alert's `icon`
 * part), whatever is in it is the slot's (`render.ts`, `slotContent`).
 */
describe("markup slots", () => {
  afterEach(() => document.body.replaceChildren());

  const html = (example: Child) => printMarkup(anatomies, example).html;
  const buttonWithIcons = family("Button", { $slots: { startIcon: "★", endIcon: "→" } }, "Save");
  const clickableChip = family(
    "Chip",
    { "aria-pressed": "false", $slots: { icon: "★" } },
    "Starred",
  );
  const emptyPalette = family("CommandPalette", {
    label: "Commands",
    $slots: { emptyState: "Nothing found" },
  });

  it("marks a Button's icons in its own `<button>`, with the attributes their slots carry", () => {
    expect(html(buttonWithIcons)).toBe(
      '<wui-button><button type="button"><span slot="start-icon" aria-hidden="true">★</span>Save<span slot="end-icon" aria-hidden="true">→</span></button></wui-button>',
    );
  });

  it("marks a clickable Chip's icon in the `<button>` it forwards to, and a plain one's in it", () => {
    expect(html(clickableChip)).toBe(
      '<wui-chip><button type="button" aria-pressed="false"><span slot="icon" aria-hidden="true">★</span>Starred</button></wui-chip>',
    );
    // With nothing to forward, no button: the icon in the element itself, marked as before.
    expect(html(family("Chip", { $slots: { icon: "★" } }, "Starred"))).toBe(
      '<wui-chip><span slot="icon" aria-hidden="true">★</span>Starred</wui-chip>',
    );
  });

  it("marks a CommandPalette's empty state in its own `<dialog>`", () => {
    expect(html(emptyPalette)).toBe(
      '<wui-command-palette label="Commands"><dialog><span slot="empty-state">Nothing found</span></dialog></wui-command-palette>',
    );
  });

  it("marks every named slot right in a family's own or forwarded-to element, never the default", () => {
    // The plan elements the consumer writes that take attributes: the own element (`own`) and the
    // ones the consumer's attributes go to (`forward`), in the element or in any of its parts.
    const forwarded = (list: readonly InnerNode[]): Inner[] =>
      list.flatMap((each) =>
        "slot" in each ? [] : [...(each.forward ? [each] : []), ...forwarded(each.children ?? [])],
      );
    const named = Object.values(anatomies).flatMap((anatomy) =>
      [
        ...(anatomy.own ? [anatomy.own] : []),
        ...forwarded(anatomy.inner ?? []),
        ...Object.values(anatomy.parts).flatMap((spec) => forwarded(spec.inner ?? [])),
      ].flatMap((holder) =>
        (holder.children ?? []).flatMap((each) =>
          "slot" in each && each.slot !== "default"
            ? [[anatomy.name, each.slot, holder.tag, holder.optional === true] as const]
            : [],
        ),
      ),
    );
    // What they hold today: a button's icons, a clickable chip's icon, a palette's empty state.
    expect(named).toEqual([
      ["Button", "startIcon", "button", false],
      ["Button", "endIcon", "button", false],
      ["Chip", "icon", "button", true],
      ["CommandPalette", "emptyState", "dialog", false],
    ]);
    for (const [name, slot, holder, optional] of named) {
      const kebab = slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      // An element written only when the example gives it attributes (a chip's button): given one.
      const props = { $slots: { [slot]: "x" }, ...(optional ? { title: "t" } : {}) };
      expect(html(family(name, props, "Text")), `${name} ${slot}`).toMatch(
        new RegExp(`<${holder}[^>]*>[^]*<span slot="${kebab}"[^>]*>x</span>[^]*</${holder}>`),
      );
    }
    expect(html(family("Link", { href: "/docs" }, "Docs"))).toBe(
      '<wui-link><a href="/docs">Docs</a></wui-link>',
    );
  });

  it("leaves unmarked a slot held by a plan element of the consumer's other than the own one", () => {
    // An alert's icon is its `icon` part's; a speed dial's, its trigger's: no `slot` there.
    expect(html(family("Alert", { $slots: { icon: "!" } }, "Saved"))).toBe(
      '<wui-alert><span data-part="icon">!</span><div data-part="body">Saved</div></wui-alert>',
    );
    expect(html(family("SpeedDial", { label: "Quick actions", $slots: { icon: "+" } }))).toBe(
      '<wui-speed-dial label="Quick actions"><button type="button" data-part="trigger">+</button></wui-speed-dial>',
    );
  });

  it("upgraded, a Button's printed icons are in its icon wrappers, hidden, out of its name", async () => {
    const button = mount(html(buttonWithIcons)).querySelector("wui-button > button") as Element;
    await flush();
    const icons = Array.from(button.children);
    expect(
      icons.map((icon) => [icon.className, icon.getAttribute("aria-hidden"), icon.textContent]),
    ).toEqual([
      ["wui-button-icon", "true", "★"],
      ["wui-button-icon", "true", "→"],
    ]);
    expect(button.firstChild).toBe(icons[0]);
    expect(button.lastChild).toBe(icons[1]);
    expect(a11y.nameOf(button)).toBe("Save");
  });

  it("upgraded, a clickable Chip's printed icon is in its icon wrapper, hidden, out of its name", async () => {
    const page = mount(html(clickableChip));
    // A chip is a button where the page listens for its `click` (the fixture's filter chips).
    page.querySelector("wui-chip")?.addEventListener("click", () => {});
    await flush();
    const button = page.querySelector("wui-chip > button") as Element;
    expect(button.classList.contains("wui-chip__action")).toBe(true);
    const icon = button.querySelector(".wui-chip__icon");
    expect([icon?.getAttribute("aria-hidden"), icon?.textContent]).toEqual(["true", "★"]);
    // The icon first, then the label's text as written (as a button's), nothing else made.
    expect(Array.from(button.childNodes)).toEqual([icon, expect.any(Text)]);
    expect(button.lastChild?.textContent).toBe("Starred");
    expect(a11y.nameOf(button)).toBe("Starred");
  });

  it("upgraded, a CommandPalette's printed empty state stands in for its own", async () => {
    const palette = mount(html(emptyPalette)).querySelector(
      "wui-command-palette",
    ) as HTMLElement & {
      items: unknown;
      open: boolean;
    };
    palette.items = [];
    palette.open = true;
    await flush();
    const dialog = palette.querySelector("dialog") as HTMLDialogElement;
    expect(dialog.querySelector('[data-part="empty"]')).toBeNull();
    const given = dialog.querySelector(':scope > [slot="empty-state"]');
    expect(given?.textContent).toBe("Nothing found");
    // Placed where the plan has the empty state: after the list, nothing of it loose in the dialog.
    expect(given?.previousElementSibling?.getAttribute("data-part")).toBe("list");
    expect(
      Array.from(dialog.childNodes).filter(
        (node) => node.nodeType === 3 && node.textContent?.trim(),
      ),
    ).toEqual([]);
  });
});

/*
 * An element reads an `open` written in the HTML off itself only (`render.ts`): the printer writes
 * a root's `open` on the element, never on an element inside it (a palette's `<dialog>`).
 */
describe("markup open", () => {
  const html = (example: Child) => printMarkup(anatomies, example).html;

  it("writes an open CommandPalette's `open` on the element, not on its `<dialog>`", () => {
    expect(html(family("CommandPalette", { label: "Commands", open: true }))).toBe(
      '<wui-command-palette label="Commands" open><dialog></dialog></wui-command-palette>',
    );
  });

  it("writes an open Select's `open` on the element, not on its trigger or content", () => {
    expect(
      html(
        family(
          "Select",
          { open: true },
          part("trigger", {}, part("value", { placeholder: "Fruit" })),
          part("content", {}, part("item", { value: "apple" }, "Apple")),
        ),
      ),
    ).toBe(
      '<wui-select open><button data-part="trigger" type="button"><span data-part="value" data-placeholder="Fruit"></span></button><div data-part="content"><div data-part="item" data-value="apple">Apple</div></div></wui-select>',
    );
  });

  it("writes `open` on the element itself for every family whose root takes it", () => {
    const opening = Object.values(anatomies).filter(
      (anatomy) => anatomy.attributes.open === "open" && anatomy.visual === undefined,
    );
    expect(opening.length).toBeGreaterThan(0);
    for (const anatomy of opening) {
      const page = document.createElement("div");
      page.innerHTML = html(family(anatomy.name, { open: true }));
      expect(
        Array.from(page.querySelectorAll("[open]")).map((each) => each.localName),
        anatomy.name,
      ).toEqual([anatomy.tag]);
    }
  });
});
