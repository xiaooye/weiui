import { isInaccessible, roleOf } from "../a11y";
import type { Driver } from "../driver";
import { expectNamedOnTheComponent } from "../harness";
import { type ComponentScenarios, defineScenarios, expect } from "../scenario";

// The components with no behavior of their own: what each must still be to a reader — its
// content in order, the roles it has (or, for a plain container, that it adds none), and that it
// takes no focus.

/** Whether `first` comes before `second` in the page. */
const before = (first: Element, second: Element) =>
  (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** The elements around `element` that have a role, innermost first, up to the page's body. */
function rolesAround(element: Element): string[] {
  const roles: string[] = [];
  for (let up = element.parentElement; up && up !== up.ownerDocument.body; up = up.parentElement) {
    const role = roleOf(up);
    if (role !== undefined && role !== "generic" && role !== "none" && role !== "presentation")
      roles.push(role);
  }
  return roles;
}

const cardScenarios = defineScenarios("Card", [
  {
    id: "holds-its-content-in-order",
    title: "A card holds its heading, its text and its action, in that order",
    fixture: "card",
    async run(t) {
      await t.mount("card");
      const heading = t.getByRole("heading", { name: "Plan" });
      const action = t.getByRole("button", { name: "Upgrade" });
      expect.text("Everything in Free, plus priority support.", true);
      expect.that(before(heading, action), "the heading comes before the action");
      expect.that(
        before(action, t.getByRole("button", { name: "After" })),
        "the action comes before what follows the card",
      );
    },
  },
  {
    id: "is-a-plain-container",
    title: "A card adds no role around its content, and takes no focus of its own",
    fixture: "card",
    async run(t) {
      await t.mount("card");
      expect.equal(
        rolesAround(t.getByRole("heading", { name: "Plan" })).join(", "),
        "",
        "the roles around the card's heading",
      );
      await t.tab();
      expect.focusedOn(t, "button", "Upgrade", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "second Tab");
    },
  },
  {
    id: "made-a-link-is-one-link",
    // Not by Tab here: WebKit's Tab passes over every link (Safari's setting). Tab to it, its
    // focus ring and its hover are measured in the browser (placement.spec.ts, "card-link").
    title: "A card made a link is one link, named by its text, with no role around it",
    fixture: "card-link",
    async run(t) {
      await t.mount("card-link");
      const name = "Account Profile, password, and sessions";
      expect.names(t.getAllByRole("link"), [name], "the links");
      const link = t.getByRole("link", { name });
      expect.equal(rolesAround(link).join(", "), "", "the roles around the card's link");
      expect.that(before(link, t.getByRole("button", { name: "After" })), "the card comes first");
    },
  },
]);

/** A heading's level: `aria-level`, else its tag's. */
const levelOf = (heading: Element) =>
  Number(heading.getAttribute("aria-level") ?? /^h([1-6])$/.exec(heading.localName)?.[1]);

/** The element nearest around the text `text` reads: the one whose own text node holds it. */
function holderOf(text: string): Element {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode())
    if ((node.textContent ?? "").replace(/\s+/g, " ").trim() === text && node.parentElement)
      return node.parentElement;
  throw new Error(`no text "${text}" in the page`);
}

/** A scenario that holds a plain container to adding no role around `text`. */
const plainContainer = (component: string, fixture: "layout" | "typography", text: string) =>
  defineScenarios(component, [
    {
      id: "is-a-plain-container",
      title: `${component} shows its content and adds no role around it`,
      fixture,
      async run(t) {
        await t.mount(fixture);
        expect.text(text, true);
        expect.equal(rolesAround(holderOf(text)).join(", "), "", `the roles around "${text}"`);
      },
    },
  ]);

const stackScenarios = defineScenarios("Stack", [
  ...plainContainer("Stack", "layout", "Left").scenarios,
  {
    id: "reversed-items-keep-written-order",
    title:
      "A reversed stack draws its items the other way, but leaves them in the order written: the order reading and Tab follow",
    fixture: "stack-layout",
    async run(t) {
      await t.mount("stack-layout");
      const first = holderOf("R1");
      expect.that(
        (first.compareDocumentPosition(holderOf("R2")) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
        "R2 comes after R1 in the page",
      );
      expect.equal(rolesAround(first).join(", "), "", 'the roles around "R1"');
    },
  },
]);

const gridScenarios = defineScenarios("Grid", [
  ...plainContainer("Grid", "layout", "Revenue").scenarios,
  {
    id: "placed-items-keep-written-order",
    title:
      "A grid that places its items by column, or an item by its area, draws them elsewhere, but leaves them in the order written: the order reading and Tab follow",
    fixture: "grid-layout",
    async run(t) {
      await t.mount("grid-layout");
      const follows = (before: string, after: string) =>
        (holderOf(before).compareDocumentPosition(holderOf(after)) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
        0;
      expect.that(follows("O1", "O2") && follows("O2", "O3"), "O1, O2, O3 in the page in order");
      expect.that(follows("N1", "N2"), "N2 (the head area) comes after N1 in the page");
      expect.equal(rolesAround(holderOf("N1")).join(", "), "", 'the roles around "N1"');
    },
  },
]);

const headingScenarios = defineScenarios("Heading", [
  {
    id: "level-one-named-by-its-text",
    title: "A heading of level 1 is a heading of that level, named by its text",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      expect.equal(levelOf(t.getByRole("heading", { name: "Release notes" })), 1, "its level");
    },
  },
  {
    id: "level-two-named-by-its-text",
    title: "A heading of level 2 is a heading of that level, named by its text",
    fixture: "layout",
    async run(t) {
      await t.mount("layout");
      expect.equal(levelOf(t.getByRole("heading", { name: "Dashboard" })), 2, "its level");
    },
  },
]);

const dividerScenarios = defineScenarios("Divider", [
  {
    id: "is-a-separator",
    title: "A divider is a separator between what comes before and after it",
    fixture: "layout",
    async run(t) {
      await t.mount("layout");
      const divider = t.getByRole("separator");
      expect.that(
        before(t.getByRole("heading", { name: "Dashboard" }), divider),
        "the heading comes before the divider",
      );
      expect.that(before(divider, holderOf("Revenue")), "the divider comes before the grid");
    },
  },
]);

const spacerScenarios = defineScenarios("Spacer", [
  {
    id: "is-hidden-and-keeps-order",
    title: "A spacer is nothing to a reader, and what it parts stays in order",
    fixture: "layout",
    async run(t) {
      await t.mount("layout");
      const left = holderOf("Left");
      const right = t.getByRole("button", { name: "Right" });
      expect.that(before(left, right), "Left comes before Right");
      const between = Array.from(document.body.querySelectorAll("*")).filter(
        (each) => before(left, each) && before(each, right) && !each.contains(right),
      );
      expect.that(between.length > 0, "something stands between them");
      expect.that(between.every(isInaccessible), "what stands between them is hidden");
    },
  },
]);

const textScenarios = defineScenarios("Text", [
  {
    id: "reads-as-plain-text",
    title: "Text is read as written, in an element with no role beyond a paragraph's",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      expect.text("Version 2.0 is out.", true);
      const holder = holderOf("Version 2.0 is out.");
      expect.equal(holder.localName, "p", "the element the text is in");
      expect.equal(rolesAround(holder).join(", "), "", "the roles around it");
    },
  },
]);

const codeScenarios = defineScenarios("Code", [
  {
    id: "is-code",
    title: "Inline code is a `code` element holding its text",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      expect.equal(holderOf("npm install").localName, "code", "the element the code is in");
    },
  },
  {
    id: "inline-code-stays-in-its-line",
    title: "Inline code is part of the paragraph it is written in",
    fixture: "code-forms",
    async run(t) {
      await t.mount("code-forms");
      const code = holderOf("npm install");
      expect.equal(code.localName, "code", "the element the code is in");
      const paragraph = code.closest("p");
      expect.equal(
        (paragraph?.textContent ?? "").replace(/\s+/g, " ").trim(),
        "Run npm install first.",
        "the paragraph around the code",
      );
      expect.that(code.closest("pre") === null, "inline code is in no pre");
    },
  },
  {
    id: "block-is-preformatted-code",
    title:
      "A block of code is a `code` element in a `pre`: its lines stay lines, and one `code` holds them all",
    fixture: "code-forms",
    async run(t) {
      await t.mount("code-forms");
      const pre = document.querySelector("pre");
      if (pre === null) throw new Error("Expected a pre element for the block of code, found none");
      const inside = pre.querySelectorAll("code");
      expect.equal(inside.length, 1, "code elements in the pre");
      expect.equal(inside[0]?.parentElement, pre, "the parent of the code element");
      expect.equal(
        (inside[0]?.textContent ?? "").trim(),
        "pnpm add @weiui/core\npnpm build",
        "the text of the block, line break and all",
      );
      expect.equal(rolesAround(pre).join(", "), "", "the roles around the block");
      expect.that(
        pre.classList.contains("wui-code-block"),
        `the pre is styled as a block of code (wui-code-block); its classes are "${pre.className}"`,
      );
      // The block is no stop of its own: Tab goes by it to what follows.
      await t.tab();
      expect.focusedOn(t, "button", "After", "after Tab");
    },
  },
]);

const kbdScenarios = defineScenarios("Kbd", [
  {
    id: "is-a-key",
    title: "A key is a `kbd` element holding its text",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      expect.equal(holderOf("Esc").localName, "kbd", "the element the key is in");
    },
  },
  {
    id: "shortcut-replaces-content",
    title: "A key given a shortcut shows the shortcut, read key by key, instead of its content",
    fixture: "kbd-shortcut",
    async run(t) {
      await t.mount("kbd-shortcut");
      const keys = Array.from(document.querySelectorAll("kbd")).filter((each) =>
        each.classList.contains("wui-kbd"),
      );
      expect.equal(keys.length, 1, "keys on the page");
      const shown = (keys[0]?.textContent ?? "").replace(/\s+/g, " ").trim();
      expect.that(/S/.test(shown), `the key shows the shortcut; it reads "${shown}"`);
      expect.that(
        !shown.includes("Save"),
        `the key shows no content beside it; it reads "${shown}"`,
      );
      expect.text("Save", false);
    },
  },
]);

const labelScenarios = defineScenarios("Label", [
  {
    id: "names-its-control",
    title: "A label is a `label` element that names its control, without its required mark",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      const input = t.getByRole("textbox", { name: "Email" });
      const label = holderOf("Email");
      expect.equal(label.localName, "label", "the element the label is");
      expect.that((label as HTMLLabelElement).control === input, "the label is its input's");
    },
  },
]);

const visuallyHiddenScenarios = defineScenarios("VisuallyHidden", [
  {
    id: "is-read-not-shown",
    title: "Visually hidden text is part of its link's name",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      t.getByRole("link", { name: "Docs (opens the documentation)" });
    },
  },
]);

const spinnerScenarios = defineScenarios("Spinner", [
  {
    id: "is-a-named-status",
    title: "A spinner is a status, named by its label or, with none, by the strings table",
    fixture: "status",
    async run(t) {
      await t.mount("status");
      expect.names(t.getAllByRole("status"), ["Loading", "Saving"], "the spinners");
    },
  },
]);

const valueNow = (bar: Element) => bar.getAttribute("aria-valuenow");

const progressBarScenarios = defineScenarios("ProgressBar", [
  {
    id: "is-a-named-progressbar-with-its-value",
    title:
      "A progress bar is named, and says how far along it is; an indeterminate one gives no value",
    fixture: "status",
    async run(t) {
      await t.mount("status");
      const upload = t.getByRole("progressbar", { name: "Upload" });
      expect.equal(valueNow(upload), "40", "aria-valuenow of Upload");
      expect.equal(upload.getAttribute("aria-valuemin"), "0", "aria-valuemin of Upload");
      expect.equal(upload.getAttribute("aria-valuemax"), "100", "aria-valuemax of Upload");
      expect.equal(
        valueNow(t.getByRole("progressbar", { name: "Sync" })),
        null,
        "aria-valuenow of Sync",
      );
    },
  },
]);

const skeletonScenarios = defineScenarios("Skeleton", [
  {
    id: "placeholders-are-hidden-content-is-not",
    title:
      "A skeleton's placeholders are hidden from a reader; with `visible` off its content shows",
    fixture: "status",
    async run(t) {
      await t.mount("status");
      const lines = Array.from(document.body.querySelectorAll(".wui-skeleton"));
      expect.equal(lines.length, 3, "the placeholders in the page");
      expect.that(lines.every(isInaccessible), "every placeholder is hidden from a reader");
      expect.text("Loaded", true);
    },
  },
]);

const emptyStateScenarios = defineScenarios("EmptyState", [
  {
    id: "titled-with-description-and-action",
    title: "An empty state has its title as a heading, its description, and its action after them",
    fixture: "status",
    async run(t) {
      await t.mount("status");
      const title = t.getByRole("heading", { name: "No results" });
      expect.text("Try another search.", true);
      expect.that(
        before(title, t.getByRole("button", { name: "Clear filters" })),
        "the title comes before the action",
      );
    },
  },
]);

const timelineScenarios = defineScenarios("Timeline", [
  {
    id: "is-a-list-of-its-items-in-order",
    title: "A timeline is a list of its items in order, each with its title, description and time",
    fixture: "timeline",
    async run(t) {
      await t.mount("timeline");
      const list = t.getByRole("list");
      const items = t.getAllByRole("listitem", { within: list });
      expect.equal(items.length, 3, "the items of the list");
      const reads = (item: Element | undefined) => (item?.textContent ?? "").replace(/\s+/g, " ");
      expect.that(
        reads(items[0]).includes("Ordered") && reads(items[0]).includes("9:00"),
        "the first item reads Ordered, 9:00",
      );
      expect.that(
        reads(items[1]).includes("Shipped") && reads(items[1]).includes("Left the warehouse."),
        "the second item reads Shipped, Left the warehouse.",
      );
      expect.that(reads(items[2]).includes("Delivered"), "the third item reads Delivered");
    },
  },
]);

const search = (t: Driver) => t.getByRole("searchbox", { name: "Search products" });

const searchInputScenarios = defineScenarios("SearchInput", [
  {
    id: "is-a-named-searchbox",
    title: "A search input is a search box named by its label; its magnifier adds nothing to it",
    fixture: "search-input",
    async run(t) {
      await t.mount("search-input");
      expect.value(search(t), "");
      await t.tab();
      expect.focused(t, search(t), "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "second Tab, with nothing to clear");
    },
  },
  {
    id: "clearable-by-default",
    title: "It offers its clear button while it holds text, which empties it and returns focus",
    fixture: "search-input",
    async run(t) {
      await t.mount("search-input");
      expect.absent(t, "button", "Clear input");
      await t.tab();
      await t.type("lamp");
      expect.value(search(t), "lamp");
      await t.click(t.getByRole("button", { name: "Clear input" }));
      expect.value(search(t), "");
      expect.focused(t, search(t), "after clearing");
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: the search box has it, and nothing around it has it again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "searchbox", "Find");
    },
  },
]);

const badgeScenarios = defineScenarios("Badge", [
  {
    id: "reads-as-its-text",
    title: "A badge is read as its text, with no role of its own",
    fixture: "typography",
    async run(t) {
      await t.mount("typography");
      expect.text("New", true);
      expect.equal(roleOf(holderOf("New")), undefined, "the role of the badge");
    },
  },
]);

// A portal has no behavior of its own either: what it must be is where its content is.
const portalScenarios = defineScenarios("Portal", [
  {
    id: "renders-in-the-page-body-by-default",
    title:
      "With no container given, its content is at the end of the page's body, out of where it is written",
    fixture: "portal",
    async run(t) {
      await t.mount("portal");
      const content = holderOf("In body");
      expect.that(content.parentElement === document.body, "the content is a child of the body");
      expect.that(
        !t.getByRole("region", { name: "Origin" }).contains(content),
        "the content is not where it was written",
      );
    },
  },
  {
    id: "renders-in-its-container",
    title: "Its content is inside the container it is given",
    fixture: "portal",
    async run(t) {
      await t.mount("portal");
      expect.that(
        holderOf("In target").parentElement === t.getByRole("region", { name: "Target" }),
        "the content is a child of the container",
      );
    },
  },
  {
    id: "disabled-renders-in-place",
    title: "Disabled, its content stays where it is written",
    fixture: "portal",
    async run(t) {
      await t.mount("portal");
      expect.that(
        t.getByRole("region", { name: "Origin" }).contains(holderOf("In place")),
        "the content is where it was written",
      );
    },
  },
]);

/** The scenarios of the display group, one `defineScenarios` per component. */
export const displayScenarios: readonly ComponentScenarios[] = [
  plainContainer("AspectRatio", "layout", "Chart area"),
  badgeScenarios,
  cardScenarios,
  codeScenarios,
  plainContainer("Container", "layout", "Chart area"),
  dividerScenarios,
  emptyStateScenarios,
  gridScenarios,
  headingScenarios,
  kbdScenarios,
  labelScenarios,
  portalScenarios,
  progressBarScenarios,
  searchInputScenarios,
  skeletonScenarios,
  spacerScenarios,
  spinnerScenarios,
  stackScenarios,
  textScenarios,
  timelineScenarios,
  visuallyHiddenScenarios,
];
