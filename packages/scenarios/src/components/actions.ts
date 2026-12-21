import { ancestorWithRole, nameOf } from "../a11y";
import type { Driver } from "../driver";
import { expectInspectFindsNothing, expectNamedOnTheComponent } from "../harness";
import { type ComponentScenarios, defineScenarios, expect, focusByKeyboard } from "../scenario";

// WAI-ARIA APG, Button (and toggle button): https://www.w3.org/WAI/ARIA/apg/patterns/button/
// WAI-ARIA APG, Link: https://www.w3.org/WAI/ARIA/apg/patterns/link/
// WAI-ARIA APG, Breadcrumb: https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/
// `aria-current` for the current page of a set of navigation links: WAI-ARIA 1.2, aria-current.

const button = (t: Driver, name: string) => t.getByRole("button", { name });
const textOf = (element: Element) => (element.textContent ?? "").replace(/\s+/g, " ").trim();
const activity = (t: Driver) => textOf(t.getByRole("status", { name: "Activity" }));
/**
 * The "Upload" button, whatever its loading state adds to its name (a scenario of its own holds
 * the name to "Upload").
 */
const upload = (t: Driver) => t.getByRole("button", { name: /Upload$/ });
const isBusy = (element: Element) => element.getAttribute("aria-busy") === "true";
const pressedOf = (element: Element) => element.getAttribute("aria-pressed");
/** `aria-current` of an element, `null` when it is not current. */
function currentOf(element: Element): string | null {
  const value = element.getAttribute("aria-current");
  return value === null || value === "false" ? null : value;
}

/** Of `elements`, the names of those that are the current page. */
const currentNames = (t: Driver, role: string, within: Element) =>
  t
    .getAllByRole(role, { within })
    .filter((element) => currentOf(element) === "page")
    .map(nameOf);

const buttonScenarios = defineScenarios("Button", [
  {
    id: "click-activates",
    title: "A click activates a button",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.click(button(t, "Save"));
      expect.equal(activity(t), "Saves: 1, uploads: 0", "the activity");
    },
  },
  {
    id: "press-moved-off-does-not-activate",
    title:
      "A press that leaves the button before it is released does nothing; one released on it activates (WCAG 2.5.2)",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.pointerDown(button(t, "Save"));
      expect.equal(activity(t), "Saves: 0, uploads: 0", "the activity while the button is held");
      await t.unhover();
      await t.pointerUp();
      expect.equal(activity(t), "Saves: 0, uploads: 0", "the activity after a release off it");
      await t.pointerDown(button(t, "Save"));
      await t.pointerUp();
      expect.equal(activity(t), "Saves: 1, uploads: 0", "the activity after a release on it");
    },
  },
  {
    id: "enter-and-space-activate",
    title: "Enter and Space on the focused button activate it, and focus stays on it",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.tab();
      expect.focused(t, button(t, "Save"), "after Tab");
      await t.press("Enter");
      expect.equal(activity(t), "Saves: 1, uploads: 0", "the activity after Enter");
      await t.press(" ");
      expect.equal(activity(t), "Saves: 2, uploads: 0", "the activity after Space");
      expect.focused(t, button(t, "Save"), "after activating");
    },
  },
  {
    id: "toggle-reads-pressed",
    title: "A toggle button reads not pressed, then pressed and not pressed as it is activated",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      const bold = button(t, "Bold");
      expect.equal(pressedOf(bold), "false", "aria-pressed of Bold");
      await t.click(bold);
      expect.equal(pressedOf(button(t, "Bold")), "true", "aria-pressed after a click");
      await focusByKeyboard(t, bold);
      await t.press(" ");
      expect.equal(pressedOf(button(t, "Bold")), "false", "aria-pressed after Space");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled button says so, ignores a click and is left out of the tab order",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      const remove = button(t, "Delete");
      expect.disabled(remove, true);
      // Tab first: a click sets where a browser's next Tab starts from, on the button clicked.
      await t.tab({ times: 2 });
      expect.focusedOn(t, "button", "Bold", "Tab to Bold");
      await t.tab();
      expect.focused(t, upload(t), "Tab from Bold, over the disabled Delete");
      await t.click(remove);
      expect.equal(activity(t), "Saves: 0, uploads: 0", "the activity");
    },
  },
  {
    id: "loading-says-busy-and-ignores-activation",
    title: "A loading button reads busy and unavailable, and ignores its activation until done",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      expect.that(!isBusy(upload(t)), "Upload is not busy before it is pressed");
      await t.click(upload(t));
      expect.equal(activity(t), "Saves: 0, uploads: 1", "the activity after a click");
      expect.that(isBusy(upload(t)), "Upload reads busy while loading");
      expect.disabled(upload(t), true);
      await t.click(upload(t));
      expect.equal(activity(t), "Saves: 0, uploads: 1", "the activity after a click while loading");
      await t.click(button(t, "Finish upload"));
      expect.that(!isBusy(upload(t)), "Upload is no longer busy once done");
      expect.disabled(upload(t), false);
      await t.click(upload(t));
      expect.equal(activity(t), "Saves: 0, uploads: 2", "the activity once done");
    },
  },
  {
    id: "loading-keeps-its-name",
    title:
      "While loading, the button keeps its name: what it says is not replaced by the spinner's",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.click(upload(t));
      expect.name(upload(t), "Upload");
    },
  },
  {
    id: "loading-keeps-focus-reachable",
    title:
      "A button that starts loading by keyboard stays in the tab order, so focus is not lost and can come back to it",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.tab({ times: 3 });
      expect.focused(t, upload(t), "Tab to Upload");
      await t.press("Enter");
      expect.focused(t, upload(t), "after Enter starts loading");
      await t.tab();
      expect.focusedOn(t, "button", "Finish upload", "Tab from the loading button");
      await t.tab({ shift: true });
      expect.focused(t, upload(t), "Shift+Tab back to the loading button");
    },
  },
  {
    id: "loading-is-announced",
    title: "Starting to load is said through a live region that was already on the page",
    fixture: "button",
    async run(t) {
      await t.mount("button");
      await t.click(upload(t));
      await t.frame();
      expect.that(
        t.spoken().some((text) => /loading|uploading|busy/i.test(text)),
        `the loading state is announced (heard: ${JSON.stringify(t.spoken())})`,
      );
    },
  },
  {
    id: "icons-are-not-in-the-name",
    title:
      "A button's start and end icons are decoration: its name is its text alone, and an icon-only button's is its label",
    fixture: "button-icons",
    async run(t) {
      await t.mount("button-icons");
      expect.name(t.getByRole("button", { name: /Save/ }), "Save");
      expect.name(button(t, "Close"), "Close");
      for (const name of ["Close in column", "Close in row", "Close in grid"])
        expect.name(button(t, name), name);
      expectInspectFindsNothing(t, "on buttons named by their text or their label");
    },
  },
  {
    id: "inspect-reports-icon-only-left-unnamed",
    title:
      "With its label taken off, an icon-only button has no name (its icon is not read), and `inspect` reports WUI103 on it",
    fixture: "button-icons",
    async run(t) {
      await t.mount("button-icons");
      const close = button(t, "Close");
      // The wrong structure, made on the rendered page: an icon-only button with no label.
      close.removeAttribute("aria-label");
      try {
        expect.name(close, "");
        const found = t.inspect();
        expect.equal(
          found.map((each) => `${each.code} ${each.component}.${each.part}`).join(", "),
          "WUI103 Button.root",
          "what inspect finds on an icon-only button with no label",
        );
        expect.that(found[0]?.element === close, "WUI103 is reported on the button");
      } finally {
        close.setAttribute("aria-label", "Close");
      }
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: the button has it, and nothing around it has it again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "button", "Close");
    },
  },
]);

const buttonGroupScenarios = defineScenarios("ButtonGroup", [
  {
    id: "named-group-of-buttons",
    title: "A group named by its label, holding its buttons in order; a disabled one says so",
    fixture: "button-group",
    async run(t) {
      await t.mount("button-group");
      const group = t.getByRole("group", { name: "History" });
      expect.names(
        t.getAllByRole("button", { within: group }),
        ["Undo", "Redo", "Repeat"],
        "the buttons of the group",
      );
      expect.disabled(button(t, "Redo"), true);
    },
  },
  {
    id: "tab-visits-each-enabled-button",
    title: "Tab visits every enabled button of the group in turn, then leaves it",
    fixture: "button-group",
    async run(t) {
      await t.mount("button-group");
      await t.tab();
      expect.focusedOn(t, "button", "Undo", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Repeat", "second Tab, over the disabled Redo");
      await t.tab();
      expect.focusedOn(t, "button", "After", "third Tab");
    },
  },
  {
    id: "arrows-do-not-move-focus",
    title: "The arrow keys do not move focus: a button group is not a toolbar",
    fixture: "button-group",
    async run(t) {
      await t.mount("button-group");
      await t.tab();
      await t.press("ArrowRight");
      expect.focusedOn(t, "button", "Undo", "after ArrowRight");
    },
  },
]);

const linkScenarios = defineScenarios("Link", [
  {
    id: "named-by-its-text",
    title: "Each link is named by its text alone; an external link's icon adds nothing to its name",
    fixture: "link",
    async run(t) {
      await t.mount("link");
      expect.names(t.getAllByRole("link"), ["Details", "Docs", "Home"], "the links");
    },
  },
  {
    id: "enter-follows",
    title: "Enter on the focused link follows it; Space does not",
    fixture: "link",
    async run(t) {
      await t.mount("link");
      const followed = () => textOf(t.getByRole("status", { name: "Followed" }));
      await t.tab();
      expect.focusedOn(t, "link", "Details", "after Tab");
      await t.press(" ");
      expect.equal(followed(), "none", "what was followed after Space");
      await t.press("Enter");
      expect.equal(followed(), "Details", "what was followed after Enter");
    },
  },
  {
    id: "current-page-says-so",
    title: "The link to the current page reads current page, and only it",
    fixture: "link",
    async run(t) {
      await t.mount("link");
      expect.equal(
        currentOf(t.getByRole("link", { name: "Home" })),
        "page",
        "aria-current of Home",
      );
      expect.equal(
        currentOf(t.getByRole("link", { name: "Details" })),
        null,
        "aria-current of Details",
      );
    },
  },
]);

const breadcrumbScenarios = defineScenarios("Breadcrumb", [
  {
    id: "navigation-with-a-list-of-items",
    title:
      'A navigation named "Breadcrumb" holding a list of the trail in order: links to the pages above, then the current page',
    fixture: "breadcrumb",
    async run(t) {
      await t.mount("breadcrumb");
      const nav = t.getByRole("navigation", { name: "Breadcrumb" });
      const list = t.getByRole("list", { within: nav });
      expect.equal(
        t
          .getAllByRole("listitem", { within: list })
          .map(textOf)
          .join(" | ")
          .replace(/[/›>»]\s*/g, "")
          .trim(),
        ["Home", "Products", "Laptop"].join(" | "),
        "the items of the trail",
      );
      expect.names(t.getAllByRole("link", { within: list }), ["Home", "Products"], "the links");
    },
  },
  {
    id: "separators-are-not-read",
    title: "The separators drawn between the items are left out of the accessibility tree",
    fixture: "breadcrumb",
    async run(t) {
      await t.mount("breadcrumb");
      for (const separator of ["/", "›", ">", "»"]) expect.text(separator, false);
    },
  },
  {
    id: "current-page-says-so",
    title:
      "The current page reads current page (on its item, or its link when it is one), and only it",
    fixture: "breadcrumb",
    async run(t) {
      await t.mount("breadcrumb");
      const list = t.getByRole("list", {
        within: t.getByRole("navigation", { name: "Breadcrumb" }),
      });
      const current = t
        .getAllByRole("listitem", { within: list })
        .filter(
          (item) =>
            currentOf(item) === "page" ||
            t.getAllByRole("link", { within: item }).some((link) => currentOf(link) === "page"),
        )
        .map(textOf);
      expect.equal(current.join(", "), "Laptop", "the items that read current page");
    },
  },
  {
    id: "collapsed-items-say-so",
    title:
      'With more items than it shows, the trail keeps the first and the last ones and puts an item named "More items" in place of the rest',
    fixture: "breadcrumb-collapsed",
    async run(t) {
      await t.mount("breadcrumb-collapsed");
      const nav = t.getByRole("navigation", { name: "Breadcrumb" });
      expect.names(t.getAllByRole("link", { within: nav }), ["Home", "Laptops"], "the links shown");
      t.getByRole("listitem", { name: "More items", within: nav });
      expect.text("Products", false);
      expect.text("Computers", false);
      expect.text("Ultrabook", true);
    },
  },
]);

/** The scenarios of a set of navigation buttons of which one is the current page. */
function currentPageScenarios(
  component: string,
  fixture: "bottom-nav" | "app-bar",
  navigation: string,
  items: readonly [string, string, string],
) {
  const [first, second, third] = items;
  const nav = (t: Driver) => t.getByRole("navigation", { name: navigation });
  return defineScenarios(component, [
    {
      id: "navigation-of-items",
      title: `A navigation named "${navigation}" of buttons named by their labels, the first the current page`,
      fixture,
      async run(t) {
        await t.mount(fixture);
        expect.names(t.getAllByRole("button", { within: nav(t) }), [...items], "the items");
        expect.equal(currentNames(t, "button", nav(t)).join(", "), first, "the current page");
      },
    },
    {
      id: "click-makes-current",
      title: "A click on an item makes it the current page, and no other",
      fixture,
      async run(t) {
        await t.mount(fixture);
        await t.click(button(t, second));
        expect.equal(currentNames(t, "button", nav(t)).join(", "), second, "the current page");
      },
    },
    {
      id: "keyboard-makes-current",
      title: "Tab reaches each item in turn, and Enter or Space makes the focused one current",
      fixture,
      async run(t) {
        await t.mount(fixture);
        await t.tab();
        expect.focusedOn(t, "button", first, "Tab to the first item");
        await t.tab();
        expect.focusedOn(t, "button", second, "Tab to the second item");
        await t.press("Enter");
        expect.equal(currentNames(t, "button", nav(t)).join(", "), second, "current after Enter");
        await t.tab();
        await t.press(" ");
        expect.equal(currentNames(t, "button", nav(t)).join(", "), third, "current after Space");
        expect.focusedOn(t, "button", third, "after Space");
      },
    },
  ]);
}

const bottomNavScenarios = currentPageScenarios("BottomNav", "bottom-nav", "Bottom navigation", [
  "Home",
  "Search",
  "Profile",
]);

const appBarScenarios = defineScenarios("AppBar", [
  {
    id: "banner-with-navigation",
    title:
      'The app bar is the page\'s banner landmark, holding its brand and the navigation "Main"',
    fixture: "app-bar",
    async run(t) {
      await t.mount("app-bar");
      const banner = t.getByRole("banner");
      expect.that((banner.textContent ?? "").includes("Acme"), "the banner holds the brand Acme");
      const nav = t.getByRole("navigation", { name: "Main" });
      expect.that(ancestorWithRole(nav, "banner") === banner, "the navigation is in the banner");
    },
  },
  ...currentPageScenarios("AppBar", "app-bar", "Main", ["Overview", "Pricing", "Blog"]).scenarios,
]);

const removeButtons = (t: Driver) => t.getAllByRole("button", { name: /^Remove\b/ });

const chipScenarios = defineScenarios("Chip", [
  {
    id: "removable-chips-offer-a-remove-button",
    title:
      "Each enabled removable chip offers a remove button; a disabled one offers none that works",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const enabled = removeButtons(t).filter((each) => !(each as HTMLButtonElement).disabled);
      expect.equal(enabled.length, 2, "the enabled remove buttons (Design, Research)");
      expect.text("Archived", true);
    },
  },
  {
    id: "remove-button-names-its-chip",
    title: "Each remove button's name says which chip it removes",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const names = removeButtons(t).map((each) => JSON.stringify(nameOf(each)));
      for (const chip of ["Design", "Research"])
        expect.that(
          removeButtons(t).some((each) => nameOf(each).includes(chip)),
          `a remove button names the chip "${chip}" (they are named ${names.join(", ")})`,
        );
    },
  },
  {
    id: "remove-takes-the-chip-away",
    title: "A click on a chip's remove button takes that chip away, and only it",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const [design] = removeButtons(t);
      if (design === undefined) throw new Error("no remove button");
      await t.click(design);
      expect.text("Design", false);
      expect.text("Research", true);
      expect.equal(
        removeButtons(t).filter((each) => !(each as HTMLButtonElement).disabled).length,
        1,
        "the enabled remove buttons left",
      );
    },
  },
  {
    id: "remove-by-keyboard-keeps-focus-on-the-page",
    title:
      "Removing a chip with Enter on its focused remove button takes it away and leaves focus on the page, not lost with the chip",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      await t.tab();
      const focused = t.focused();
      expect.that(
        focused !== null && /^Remove\b/.test(nameOf(focused)),
        "Tab reaches the first remove button",
      );
      await t.press("Enter");
      expect.text("Design", false);
      expect.that(t.focused() !== null, "focus is still on something on the page");
    },
  },
  {
    id: "filter-chip-toggles-pressed",
    title: "A filter chip is a toggle button: a click, Enter or Space toggles its pressed state",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const vegan = () => button(t, "Vegan");
      expect.equal(pressedOf(vegan()), "false", "aria-pressed of Vegan");
      await t.click(vegan());
      expect.equal(pressedOf(vegan()), "true", "after a click");
      await focusByKeyboard(t, vegan());
      await t.press("Enter");
      expect.equal(pressedOf(vegan()), "false", "after Enter");
      await t.press(" ");
      expect.equal(pressedOf(vegan()), "true", "after Space");
      expect.focused(t, vegan(), "after toggling");
    },
  },
  {
    id: "disabled-filter-chip-is-inert",
    title: "A disabled filter chip says so, ignores a click and is left out of the tab order",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const gluten = button(t, "Gluten-free");
      expect.disabled(gluten, true);
      const before = pressedOf(gluten);
      await t.click(gluten);
      expect.equal(pressedOf(button(t, "Gluten-free")), before, "aria-pressed after a click");
      await t.click(button(t, "Vegan"));
      await t.tab();
      expect.equal(
        t.focused() === button(t, "Gluten-free"),
        false,
        "the disabled chip was focused by Tab",
      );
    },
  },
  {
    id: "filter-chip-icon-is-in-its-button",
    title:
      "A filter chip's icon is decoration inside its button: in the chip's icon box, before the text, hidden from assistive technology, so the button is named by its text alone",
    fixture: "chip",
    async run(t) {
      await t.mount("chip");
      const starred = button(t, "Starred");
      expect.name(starred, "Starred");
      const icon = starred.querySelector(".wui-chip__icon");
      expect.that(icon !== null, "the button holds the chip's icon box (.wui-chip__icon)");
      if (icon === null) return;
      expect.equal(icon.textContent?.trim(), "★", "the icon box's content");
      expect.equal(icon.getAttribute("aria-hidden"), "true", "aria-hidden of the icon box");
      const text = starred.textContent ?? "";
      expect.that(
        text.indexOf("★") >= 0 && text.indexOf("★") < text.indexOf("Starred"),
        `the icon comes before the text (the button reads ${JSON.stringify(text)})`,
      );
      expect.equal(pressedOf(starred), "false", "aria-pressed of Starred");
      await t.click(starred);
      expect.equal(pressedOf(button(t, "Starred")), "true", "after a click");
      expect.that(
        button(t, "Starred").querySelector(".wui-chip__icon") !== null,
        "the icon box is still in the button after a click",
      );
    },
  },
]);

/** The scenarios of the actions group. */
export const actionsScenarios: readonly ComponentScenarios[] = [
  appBarScenarios,
  bottomNavScenarios,
  breadcrumbScenarios,
  buttonScenarios,
  buttonGroupScenarios,
  chipScenarios,
  linkScenarios,
];
