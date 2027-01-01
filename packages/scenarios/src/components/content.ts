import { type ComponentScenarios, defineScenarios, expect } from "../scenario";

// Lists and shelves, cards of things to read, watch and hear, and what shows them: what each is to
// a reader and to the keyboard. How they are laid out, and what scrolls, a page alone can show.

/** The scenarios of the content group, one `defineScenarios` per component. */
export const contentScenarios: readonly ComponentScenarios[] = [
  defineScenarios("AppShell", [
    {
      id: "navigation-says-where",
      title:
        "The navigation is a landmark whose links say which page is the current one, and the page's content is its main region",
      fixture: "app-shell",
      async run(t) {
        await t.mount("app-shell");
        expect.that(t.queryByRole("navigation") !== null, "there is a navigation");
        expect.equal(
          t.getByRole("link", { name: "Home" }).getAttribute("aria-current"),
          "page",
          "the current page",
        );
        expect.equal(
          t.getByRole("link", { name: "Music" }).getAttribute("aria-current"),
          null,
          "another page",
        );
        expect.that(
          t.getByRole("main").textContent?.includes("Low water is at ten.") === true,
          "the main region holds the page",
        );
      },
    },
    {
      id: "skip-link-comes-first",
      title: "The first Tab goes to a link past the navigation",
      fixture: "app-shell",
      async run(t) {
        await t.mount("app-shell");
        await t.tab();
        expect.focusedOn(t, "link", "Skip to content", "first Tab");
      },
    },
  ]),
  defineScenarios("AppShellNotice", [
    {
      id: "undo-in-tab-order",
      title: "A notice is a status, and its button is reached with Tab",
      fixture: "app-shell-notice",
      async run(t) {
        await t.mount("app-shell-notice");
        expect.that(t.queryByRole("status") !== null, "the notice is a status");
        await t.tab({ times: 2 });
        expect.focusedOn(t, "button", "Undo", "after the button before it");
      },
    },
  ]),
  defineScenarios("Collapse", [
    {
      id: "closed-is-out-of-reach",
      title:
        "What an open one holds is in the tab order; what a closed one holds is not on the page to anyone",
      fixture: "collapse",
      async run(t) {
        await t.mount("collapse");
        expect.equal(
          t.queryByRole("button", { name: "Hidden" }),
          null,
          "what the closed one holds",
        );
        await t.tab();
        expect.focusedOn(t, "button", "Shown", "first Tab");
        await t.tab();
        expect.focusedOn(t, "button", "After", "second Tab");
      },
    },
  ]),
  defineScenarios("CommentThread", [
    {
      id: "folds-its-replies",
      title: "The comments are a list, and the button of one hides the replies to it",
      fixture: "comment-thread",
      async run(t) {
        await t.mount("comment-thread");
        const comments = () => t.getAllByRole("listitem").length;
        expect.that(
          t.queryByRole("list", { name: "Comments" }) !== null,
          "the comments are a list",
        );
        expect.equal(comments(), 3, "the comments listed at first");
        await t.click(t.getByRole("button", { name: "Hide replies" }));
        await t.frame();
        expect.equal(comments(), 2, "the comments listed without the reply");
      },
    },
  ]),
  defineScenarios("FeedCard", [
    {
      id: "one-link-named-by-its-title",
      title: "A feed card is one link, named by its title",
      fixture: "feed-card",
      async run(t) {
        await t.mount("feed-card");
        expect.equal(t.getAllByRole("link").length, 1, "how many links there are");
        await t.tab();
        expect.focusedOn(t, "link", "The harbour freezes over", "first Tab");
        expect.equal(t.focused()?.getAttribute("href"), "#harbour", "where it leads");
        await t.tab();
        expect.focusedOn(t, "button", "After", "second Tab");
      },
    },
  ]),
  defineScenarios("HeroCard", [
    {
      id: "says-its-title-and-progress",
      title: "A hero card has its title as a heading, and says how far along it is in words",
      fixture: "hero-card",
      async run(t) {
        await t.mount("hero-card");
        t.getByRole("heading", { name: "Harbour lights" });
        expect.equal(
          t.getByRole("progressbar").getAttribute("aria-valuetext"),
          "12 minutes left",
          "its progress",
        );
      },
    },
  ]),
  defineScenarios("IconTile", [
    {
      id: "takes-no-focus",
      title: "An icon tile is no control: Tab passes over it",
      fixture: "icon-tile",
      async run(t) {
        await t.mount("icon-tile");
        await t.tab();
        expect.focusedOn(t, "button", "After", "first Tab");
      },
    },
  ]),
  defineScenarios("Image", [
    {
      id: "named-by-its-text",
      title: "An image is named by its alternative text",
      fixture: "image",
      async run(t) {
        await t.mount("image");
        t.getByRole("img", { name: "A lake at dusk" });
      },
    },
  ]),
  defineScenarios("List", [
    {
      id: "holds-its-items",
      title: "A list is named, and holds its items as list items",
      fixture: "list",
      async run(t) {
        await t.mount("list");
        expect.that(t.queryByRole("list", { name: "Recent" }) !== null, "the list has its name");
        expect.equal(t.getAllByRole("listitem").length, 3, "how many items it holds");
      },
    },
  ]),
  defineScenarios("ListItem", [
    {
      id: "one-tab-stop-each",
      title: "A list item is one link named by its title, and says when it is the current one",
      fixture: "list",
      async run(t) {
        await t.mount("list");
        for (const name of ["Harbour lights", "Tide tables", "Sea charts"]) {
          await t.tab();
          expect.focusedOn(t, "link", name, "in turn");
        }
        await t.tab();
        expect.focusedOn(t, "button", "After", "after the list");
        expect.equal(
          t.getByRole("link", { name: "Tide tables" }).getAttribute("aria-current"),
          "true",
          "the current item",
        );
        expect.equal(
          t.getByRole("link", { name: "Sea charts" }).getAttribute("aria-current"),
          null,
          "another item",
        );
      },
    },
  ]),
  defineScenarios("ListGroup", [
    {
      id: "a-list-named-by-its-label",
      title: "A list group is a list named by its label",
      fixture: "list-group",
      async run(t) {
        await t.mount("list-group");
        expect.that(
          t.queryByRole("list", { name: "Playback" }) !== null,
          "the list has the label's name",
        );
        expect.equal(t.getAllByRole("listitem").length, 2, "how many items it holds");
      },
    },
  ]),
  defineScenarios("Lyrics", [
    {
      id: "marks-the-line-that-is-sung",
      title: "The line that is sung at that time is marked as the current one",
      fixture: "lyrics",
      async run(t) {
        await t.mount("lyrics");
        const current = Array.from(document.querySelectorAll('[aria-current="true"]'));
        expect.equal(
          current.map((line) => line.textContent?.trim()).join(),
          "Only the lamps move",
          "the current line",
        );
      },
    },
  ]),
  defineScenarios("MediaBar", [
    {
      id: "says-its-place-as-a-time",
      title:
        "A media bar says how far it is as minutes and seconds, and its buttons keep their own press",
      fixture: "media-bar",
      async run(t) {
        await t.mount("media-bar");
        expect.equal(
          t.getByRole("progressbar").getAttribute("aria-valuetext"),
          "0:30",
          "how far it is",
        );
        await t.tab();
        expect.focusedOn(t, "button", "Play", "first Tab");
      },
    },
  ]),
  defineScenarios("MediaViewer", [
    {
      id: "next-shows-the-next-picture",
      title: "The button for the next picture shows it, and the count says so",
      fixture: "media-viewer",
      async run(t) {
        await t.mount("media-viewer");
        t.getByRole("img", { name: "The harbour at dawn" });
        await t.click(t.getByRole("button", { name: "Next" }));
        await t.frame();
        t.getByRole("img", { name: "Boats in the ice" });
        expect.text("2 / 2", true);
      },
    },
  ]),
  defineScenarios("PagedText", [
    {
      id: "holds-its-chapter",
      title: "A paged text is named, and holds its chapter's heading and paragraphs",
      fixture: "paged-text",
      async run(t) {
        await t.mount("paged-text");
        expect.that(
          t.queryByRole("group", { name: "Harbour lights" }) !== null,
          "the text has its name",
        );
        t.getByRole("heading", { name: "Fog" });
        expect.text("It froze in one night.", true);
      },
    },
  ]),
  defineScenarios("PlayingMark", [
    {
      id: "says-nothing",
      title: "A playing mark is a drawing alone: it says nothing, and Tab passes over it",
      fixture: "playing-mark",
      async run(t) {
        await t.mount("playing-mark");
        await t.tab();
        expect.focusedOn(t, "button", "After", "first Tab");
      },
    },
  ]),
  defineScenarios("PosterCard", [
    {
      id: "one-link-and-its-progress",
      title: "A poster card is one link named by its title, and says how far along it is",
      fixture: "poster-card",
      async run(t) {
        await t.mount("poster-card");
        expect.equal(
          t.getByRole("progressbar").getAttribute("aria-valuenow"),
          "40",
          "how far along it is",
        );
        await t.tab();
        expect.focusedOn(t, "link", "Harbour lights", "first Tab");
        await t.tab();
        expect.focusedOn(t, "button", "After", "second Tab");
      },
    },
  ]),
  defineScenarios("Prose", [
    {
      id: "keeps-its-headings",
      title: "Prose leaves its headings and paragraphs what they are",
      fixture: "prose",
      async run(t) {
        await t.mount("prose");
        t.getByRole("heading", { name: "Low water" });
        expect.text("By ten the last boat is in.", true);
      },
    },
  ]),
  defineScenarios("ReaderProgress", [
    {
      id: "says-how-far",
      title: "A reader progress with nobody to seek says how far the reader is, and is no control",
      fixture: "reader-progress",
      async run(t) {
        await t.mount("reader-progress");
        expect.equal(
          t.getByRole("progressbar").getAttribute("aria-valuetext"),
          "42%",
          "how far the reader is",
        );
        expect.equal(t.queryByRole("slider"), null, "a slider");
      },
    },
  ]),
  defineScenarios("ScrollArea", [
    {
      id: "a-named-region",
      title: "A scroll area is a region with its name, around what it holds",
      fixture: "scroll-area",
      async run(t) {
        await t.mount("scroll-area");
        const area = t.getByRole("region", { name: "Seasons" });
        expect.that(
          area.contains(t.getByRole("link", { name: "Summer" })),
          "the region holds its links",
        );
      },
    },
  ]),
  defineScenarios("Shelf", [
    {
      id: "a-section-folds",
      title:
        "The heading of a section that folds is a button, which takes the section's entries away",
      fixture: "shelf",
      async run(t) {
        await t.mount("shelf");
        const trigger = () => t.getByRole("button", { name: "On the desk 1" });
        expect.expanded(trigger(), true);
        expect.text("Ice", true);
        await t.click(trigger());
        await t.frame();
        expect.expanded(trigger(), false);
        expect.text("Ice", false);
      },
    },
  ]),
  defineScenarios("Sparkline", [
    {
      id: "an-image-that-says-its-values",
      title: "A sparkline is an image whose name says its first, last and lowest value",
      fixture: "sparkline",
      async run(t) {
        await t.mount("sparkline");
        t.getByRole("img", { name: "Price. From 12 to 10, lowest 9" });
      },
    },
  ]),
  defineScenarios("TimePicker", [
    {
      id: "clears-its-time",
      title: "The button that clears it empties the field",
      fixture: "time-picker",
      async run(t) {
        await t.mount("time-picker");
        const field = t.getByRole("textbox", { name: "Starts at" }) as HTMLInputElement;
        expect.that(field.value !== "", "the field holds a time at first");
        await t.click(t.getByRole("button", { name: "Clear time" }));
        expect.value(field, "");
      },
    },
  ]),
  defineScenarios("VirtualList", [
    {
      id: "says-how-many-rows",
      title:
        "Its rows are list items that say their place among all of them, though only some are on the page",
      fixture: "virtual-list",
      async run(t) {
        await t.mount("virtual-list");
        const rows = t.getAllByRole("listitem");
        expect.that(rows.length < 1000, "not every row is on the page");
        expect.equal(rows[0]?.getAttribute("aria-setsize"), "1000", "how many there are");
        expect.equal(rows[0]?.getAttribute("aria-posinset"), "1", "the place of the first");
      },
    },
  ]),
];
