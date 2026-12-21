/*
 * Data that arrives in any order against `open`: a list given by a property (a command palette's
 * `items`, an autocomplete's and a multi-select's `options`) shows what it holds whether it came
 * before the element opened, after, or was replaced while open; a list written as parts (a menu's
 * items, a combobox's) takes a part added while open. And `open` written in the HTML, where no
 * `defaultOpen` reads that attribute (a command palette, a select, a combobox, an autocomplete), is
 * open from the start: before, the attribute was heard before the element was ready, and lost.
 */
import { afterEach, describe, expect, it } from "vitest";
import { anatomies } from "../../scripts/anatomy.generated";
import { family, printMarkup } from "../../scripts/markup";
import type {
  WuiAutoCompleteElement,
  WuiComboboxElement,
  WuiCommandPaletteElement,
  WuiMenuElement,
  WuiMultiSelectElement,
  WuiSelectElement,
} from "../index";
import { elementsFixtures } from "./fixtures";
import { flush, mount } from "./run";

afterEach(() => {
  document.body.replaceChildren();
});

/** The options on the page, as shown: none inside a hidden element. */
const shown = (role: string) =>
  Array.from(document.querySelectorAll(`[role="${role}"]`))
    .filter((each) => each.closest("[hidden]") === null)
    .map((each) => each.textContent?.trim());

const FIRST = [
  { id: "new", label: "New file" },
  { id: "open", label: "Open file" },
  { id: "save", label: "Save" },
];
const SECOND = [
  { id: "close", label: "Close tab" },
  { id: "quit", label: "Quit" },
];
const OPTIONS = [
  { value: "oslo", label: "Oslo" },
  { value: "lima", label: "Lima" },
  { value: "rome", label: "Rome" },
];
const OTHER = [
  { value: "kyiv", label: "Kyiv" },
  { value: "doha", label: "Doha" },
];

type Listed = HTMLElement;

/** The element of `name`, printed with `props`, mounted. */
const make = <T extends Listed>(name: string, props: Record<string, unknown>): T => {
  const { html } = printMarkup(anatomies, family(name, { ...props, $host: { id: "listed" } }));
  return mount(html).querySelector("#listed") as T;
};

/** The three orders, for an element whose list is the property `key`. */
function orders<T extends Listed>(
  what: string,
  create: () => T,
  key: "items" | "options",
  role: string,
  first: readonly Record<string, string>[],
  second: readonly Record<string, string>[],
  open: (element: T) => void = (element) => {
    (element as T & { open: boolean }).open = true;
  },
  waits = false,
) {
  const labels = (list: readonly Record<string, string>[]) => list.map((each) => each.label);
  const give = (element: T, list: readonly Record<string, string>[]) => {
    (element as unknown as Record<string, unknown>)[key] = list;
  };
  describe(`${what}: its ${key} in any order against open`, () => {
    it(`open first, then ${key}: the list shows them`, async () => {
      const element = create();
      await flush();
      // An element that waits for its list renders nothing to open before it: it opens after.
      if (waits) expect(element.querySelector("[aria-expanded]")).toBeNull();
      else open(element);
      await flush();
      give(element, first);
      await flush();
      if (waits) {
        open(element);
        await flush();
      }
      expect(element.hasAttribute("hidden")).toBe(false);
      expect(shown(role)).toEqual(labels(first));
    });

    it(`${key} first, then open: the list shows them`, async () => {
      const element = create();
      give(element, first);
      await flush();
      open(element);
      await flush();
      expect(shown(role)).toEqual(labels(first));
    });

    it(`${key} replaced while open: the list shows the new ones, and only them`, async () => {
      const element = create();
      give(element, first);
      open(element);
      await flush();
      expect(shown(role)).toEqual(labels(first));
      give(element, second);
      await flush();
      expect(shown(role)).toEqual(labels(second));
    });
  });
}

orders(
  "CommandPalette",
  () => make<WuiCommandPaletteElement & Listed>("CommandPalette", { label: "Commands" }),
  "items",
  "option",
  FIRST,
  SECOND,
);
orders(
  "AutoComplete",
  () => make<WuiAutoCompleteElement & Listed>("AutoComplete", { label: "City" }),
  "options",
  "option",
  OPTIONS,
  OTHER,
);
orders(
  "MultiSelect",
  () => make<WuiMultiSelectElement & Listed>("MultiSelect", { label: "Cities" }),
  "options",
  "option",
  OPTIONS,
  OTHER,
  // It has no `open` property: it opens as a person opens it, by its trigger, which it renders
  // once its required `options` are given.
  (element) => (element.querySelector("[aria-expanded]") as HTMLElement).click(),
  true,
);

describe("CommandPalette: open before it has items, as a page may set it", () => {
  it("written open (the attribute), then items: the list shows them and the element is shown", async () => {
    const palette = mount(
      '<wui-command-palette id="listed" label="Commands" open></wui-command-palette>',
    ).querySelector("#listed") as WuiCommandPaletteElement;
    await flush();
    palette.items = FIRST;
    await flush();
    expect(palette.open).toBe(true);
    expect(palette.hasAttribute("hidden")).toBe(false);
    expect(shown("option")).toEqual(FIRST.map((each) => each.label));
  });

  it("opened before it is in the page, then put in, then items: the list shows them", async () => {
    const palette = document.createElement("wui-command-palette") as WuiCommandPaletteElement;
    palette.setAttribute("label", "Commands");
    palette.open = true;
    document.body.append(palette);
    await flush();
    palette.items = FIRST;
    await flush();
    expect(palette.hasAttribute("hidden")).toBe(false);
    expect(shown("option")).toEqual(FIRST.map((each) => each.label));
  });
});

describe("`open` written in the HTML, where no `defaultOpen` reads it: open from the start", () => {
  /** The fixture's first element of `tag`, written open. */
  const opened = (name: string, tag: string) => {
    const { html, properties } = elementsFixtures[name as keyof typeof elementsFixtures];
    return mount(html.replace(`<${tag}`, `<${tag} open`), properties).querySelector(tag) as Listed &
      WuiSelectElement;
  };

  it("Select: open, its options shown", async () => {
    const select = opened("select", "wui-select");
    await flush();
    expect(select.open).toBe(true);
    expect(shown("option").length).toBeGreaterThan(0);
  });

  it("Combobox: open, its options shown", async () => {
    const combobox = opened("combobox", "wui-combobox");
    await flush();
    expect(combobox.open).toBe(true);
    expect(shown("option").length).toBeGreaterThan(0);
  });

  it("AutoComplete: open, its options shown once given", async () => {
    const { html } = printMarkup(
      anatomies,
      family("AutoComplete", { label: "City", $host: { id: "listed" } }),
    );
    const autocomplete = mount(
      html.replace("<wui-auto-complete", "<wui-auto-complete open"),
    ).querySelector("#listed") as WuiAutoCompleteElement;
    await flush();
    autocomplete.options = OPTIONS;
    await flush();
    expect(autocomplete.open).toBe(true);
    expect(shown("option")).toEqual(OPTIONS.map((each) => each.label));
  });
});

describe("a list written as parts: a part added while open", () => {
  it("Menu: an item added to the open menu is a menu item, shown", async () => {
    const menu = mount(elementsFixtures["menu-open-initially"].html).querySelector(
      "wui-menu",
    ) as WuiMenuElement;
    await flush();
    expect(shown("menuitem")).toEqual(["Copy", "Paste"]);
    menu
      .querySelector('[data-part="content"]')
      ?.insertAdjacentHTML("beforeend", '<div data-part="item">Cut</div>');
    await flush();
    expect(shown("menuitem")).toEqual(["Copy", "Paste", "Cut"]);
  });

  it("Combobox: an item added to the open list is an option, shown", async () => {
    const { html, properties } = elementsFixtures.combobox;
    const combobox = mount(html, properties).querySelector("wui-combobox") as WuiComboboxElement;
    combobox.open = true;
    await flush();
    const before = shown("option");
    expect(before.length).toBeGreaterThan(0);
    combobox
      .querySelector('[data-part="content"]')
      ?.insertAdjacentHTML(
        "beforeend",
        '<div data-part="item" data-value="elderberry">Elderberry</div>',
      );
    await flush();
    expect(shown("option")).toEqual([...before, "Elderberry"]);
  });
});
