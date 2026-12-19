import { nameOf } from "../a11y";
import type { Driver } from "../driver";
import { type ComponentScenarios, defineScenarios, expect } from "../scenario";

// docs/design/ai-components.md §6 (group A: conversation) and §13.

/**
 * The messages, in page order. An `article` has an implicit role the shared accessibility reader
 * does not map (it maps only what earlier scenarios needed), so messages are found by their
 * element; everything asserted of them is still role, name, state and focus.
 */
const articles = (): HTMLElement[] =>
  Array.from(globalThis.document.querySelectorAll<HTMLElement>("article, [role=article]"));
const article = (index: number): HTMLElement => {
  const found = articles().at(index);
  if (found === undefined) throw new Error(`Expected a message at ${index}, found none`);
  return found;
};
const attribute = (element: Element, name: string) => element.getAttribute(name);
/** The announcer writes a batch 100 ms after it is asked: let it. */
const settleAnnouncer = (t: Driver) => t.advance(200);
const said = (t: Driver, part: string, priority?: "polite" | "assertive") =>
  t.announcements({ priority }).filter((text) => text.includes(part));
const click = (t: Driver, name: string) => t.click(t.getByRole("button", { name }));
/** A stream's text reaches the page on the next animation frame. */
const stream = async (t: Driver, ...buttons: string[]) => {
  for (const name of buttons) {
    await click(t, name);
    await t.frame();
  }
};

const messageListScenarios = defineScenarios("MessageList", [
  {
    id: "log-is-named-and-not-live",
    title: "The conversation is a log, named, that is not itself a live region",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      const log = t.getByRole("log", { name: "Conversation" });
      expect.equal(attribute(log, "aria-live"), "off", "aria-live of the log");
    },
  },
  {
    id: "messages-are-articles-named-by-author",
    title: "Each message is an article named by its author",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      expect.names(articles(), ["You", "Assistant", "You", "Assistant"], "messages");
      expect.text("Call list.sort().", true);
    },
  },
  {
    id: "articles-carry-position",
    title: "Each message says its place; the size is unknown while there is more history",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      expect.equal(
        articles()
          .map(
            (message) =>
              `${attribute(message, "aria-posinset")}/${attribute(message, "aria-setsize")}`,
          )
          .join(" "),
        "1/-1 2/-1 3/-1 4/-1",
        "position and size of each message",
      );
    },
  },
  {
    id: "one-tab-stop-on-latest",
    title: "The list is one Tab stop, on the newest message",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await click(t, "Before");
      await t.tab();
      expect.focused(t, article(3), "Tab into the list");
      await t.tab();
      expect.focusedOn(t, "textbox", "Prompt", "Tab out of the list");
    },
  },
  {
    id: "page-down-and-up-move-between-messages",
    title: "Page Up and Page Down move between messages",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      // Held by element: reading toward the start asks for history, which shifts every index.
      const [, second, third] = articles();
      await click(t, "Before");
      await t.tab();
      await t.press("PageUp");
      expect.focused(t, third as HTMLElement, "Page Up");
      await t.press("PageUp");
      expect.focused(t, second as HTMLElement, "Page Up again");
      await t.press("PageDown");
      expect.focused(t, third as HTMLElement, "Page Down");
      await t.tab({ shift: true });
      await t.tab();
      expect.focused(t, third as HTMLElement, "the message last focused is the list's Tab stop");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End on a message move to the first and the last",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      const [first, , , last] = articles();
      await click(t, "Before");
      await t.tab();
      await t.press("Home");
      expect.focused(t, first as HTMLElement, "Home");
      await t.press("End");
      expect.focused(t, last as HTMLElement, "End");
    },
  },
  {
    id: "ctrl-end-leaves-to-prompt",
    title: "Ctrl+End leaves the list for what follows it, the prompt",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await click(t, "Before");
      await t.tab();
      await t.press("PageUp");
      await t.press("End", { ctrl: true });
      expect.focusedOn(t, "textbox", "Prompt", "Ctrl+End");
      await click(t, "Before");
      await t.tab();
      await t.press("Home", { ctrl: true });
      expect.focusedOn(t, "button", "Before", "Ctrl+Home");
    },
  },
  {
    id: "scrolling-up-shows-jump-to-latest",
    title: "Scrolling away from the newest message offers Jump to latest; coming back hides it",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      expect.absent(t, "button", "Jump to latest");
      const log = t.getByRole("log", { name: "Conversation" });
      await t.scrollTo(log, 600);
      t.getByRole("button", { name: "Jump to latest" });
      await t.scrollTo(log, 0);
      expect.absent(t, "button", "Jump to latest");
    },
  },
  {
    id: "unseen-count-in-jump-button-name",
    title: "Messages that arrive while scrolled away are counted in the button's name",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await t.scrollTo(t.getByRole("log", { name: "Conversation" }), 600);
      // A scroll that far is at the start, where history is asked for. Let it load (1000 ms).
      await t.advance(1100);
      await click(t, "Add reply");
      t.getByRole("button", { name: "Jump to latest, 1 new message" });
      await click(t, "Add reply");
      t.getByRole("button", { name: "Jump to latest, 2 new messages" });
    },
  },
  {
    id: "jump-to-latest-focuses-last-message",
    title: "Jump to latest goes to the newest message, and focus with it",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      const last = article(3);
      await t.scrollTo(t.getByRole("log", { name: "Conversation" }), 600);
      const jump = t.getByRole("button", { name: "Jump to latest" });
      // Focus goes with the button it was on: a browser whose press focuses no button (Safari)
      // leaves it where it was.
      const pressed = t.pressFocus(jump) === jump;
      await t.click(jump);
      if (pressed) expect.focused(t, last, "after Jump to latest");
      expect.absent(t, "button", "Jump to latest");
    },
  },
  {
    id: "history-load-keeps-focus",
    title: "Earlier messages loading above keep focus, and the Tab stop, on the same message",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await click(t, "Before");
      await t.tab();
      await t.press("PageUp");
      const reading = article(2);
      expect.text("Hello", false);
      await t.scrollTo(t.getByRole("log", { name: "Conversation" }), 900);
      await t.advance(1100);
      expect.text("Hello", true);
      expect.focused(t, reading, "after history loaded");
      expect.equal(attribute(reading, "aria-posinset"), "5", "its new place");
      expect.equal(attribute(reading, "tabindex"), "0", "it stays the Tab stop");
      expect.equal(attribute(reading, "aria-setsize"), "6", "size once there is no more history");
    },
  },
  {
    id: "history-load-is-announced",
    title: "Loaded history is announced by count, and the start of the conversation is shown",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await t.scrollTo(t.getByRole("log", { name: "Conversation" }), 900);
      expect.text("Loading earlier messages", true);
      await t.advance(1100);
      await settleAnnouncer(t);
      expect.equal(said(t, "2 earlier messages loaded").length, 1, "times history was announced");
      expect.text("Start of conversation", true);
    },
  },
  {
    id: "loading-history-keeps-the-reading-position",
    title:
      "The loading status shown at the start, and the history that replaces it, move nothing the reader sees",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      const log = t.getByRole("log", { name: "Conversation" });
      // Halfway through what scrolls, where the page lays out (a test DOM lays nothing out).
      const room = log.scrollHeight - log.clientHeight;
      const reading = room > 0 ? Math.floor(room / 2) : 900;
      // The reversed scroller holds its distance from the end while the start grows: what the
      // reader sees stays put unless the list scrolls itself.
      const distance = () => -log.scrollTop;
      const kept = (when: string) =>
        expect.that(
          Math.abs(distance() - reading) <= 1,
          `${when}: the view moved from ${reading} to ${distance()} px from the end`,
        );
      await t.scrollTo(log, reading);
      expect.text("Loading earlier messages", true);
      await t.frame();
      kept("while history loads");
      await t.advance(1100);
      expect.text("Hello", true);
      expect.text("Start of conversation", true);
      await t.frame();
      kept("after history arrived");
    },
  },
  // The announcer's (§13, R13): the MessageList renders it when nothing above does.
  {
    id: "regions-present-at-load",
    title: "The announcer's two live regions are on the page, empty, from the start",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      const polite = t
        .getAllByRole("status")
        .filter((region) => attribute(region, "aria-live") === "polite");
      const assertive = t.getAllByRole("alert");
      expect.equal(polite.length, 1, "polite live regions");
      expect.equal(assertive.length, 1, "assertive live regions");
      expect.equal(`${polite[0]?.textContent}${assertive[0]?.textContent}`, "", "their text");
    },
  },
  {
    id: "same-text-twice-is-said-twice",
    title: "The same text said twice is heard twice",
    fixture: "ai-message-list",
    async run(t) {
      await t.mount("ai-message-list");
      await click(t, "Add reply");
      await settleAnnouncer(t);
      await click(t, "Add reply");
      await settleAnnouncer(t);
      expect.equal(said(t, "Response complete").length, 2, "times it was heard");
    },
  },
  {
    id: "content-before-status-in-one-flush",
    title: "Text and status said together are heard text first",
    fixture: "ai-conversation-sentences",
    async run(t) {
      await t.mount("ai-conversation-sentences");
      await stream(t, "Start response", "Stream");
      await settleAnnouncer(t);
      await stream(t, "Finish");
      await settleAnnouncer(t);
      const both = said(t, "Response complete").find((text) => text.includes("Second sentence."));
      expect.that(both !== undefined, "the end of the text and its status are heard in one flush");
      expect.that(
        (both ?? "").indexOf("Second sentence.") < (both ?? "").indexOf("Response complete"),
        "the text comes before the status",
      );
    },
  },
]);

const messageScenarios = defineScenarios("Message", [
  {
    id: "streaming-message-is-busy",
    title: "A message that is streaming is busy; once complete it is not",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Start response");
      expect.equal(attribute(article(2), "aria-busy"), "true", "aria-busy while streaming");
      await stream(t, "Stream", "Finish");
      expect.equal(attribute(article(2), "aria-busy"), null, "aria-busy once complete");
    },
  },
  {
    id: "status-text-for-error-and-stopped",
    title: "A stopped or failed message says so in visible text",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Start response");
      await click(t, "Stop");
      expect.that(
        article(2).textContent?.includes("Stopped") === true,
        "a stopped message says so",
      );
      await click(t, "Start response");
      await click(t, "Fail");
      expect.that(
        article(3).textContent?.includes("Response failed") === true,
        "a failed message says so",
      );
    },
  },
  {
    id: "actions-group-named",
    title: "A message's actions are a group named Message actions",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      const group = t.getByRole("group", { name: "Message actions" });
      expect.that(article(1).contains(group), "the group is inside the assistant's message");
      expect.that(
        group.contains(t.getByRole("button", { name: "Copy message" })),
        "the actions are in the group",
      );
    },
  },
  {
    id: "user-message-is-not-announced",
    title: "Sending a message announces nothing",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Send");
      await settleAnnouncer(t);
      expect.equal(t.announcements().join(" | "), "", "what was announced");
      expect.equal(nameOf(article(2)), "You", "the new message");
    },
  },
  {
    id: "hydration-announces-nothing",
    title: "Messages rendered from history announce nothing",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await t.advance(2000);
      expect.equal(t.announcements().join(" | "), "", "what was announced");
    },
  },
]);

const streamingTextScenarios = defineScenarios("StreamingText", [
  {
    id: "status-mode-says-responding-then-complete",
    title: "By default a response is announced as Responding, then Response complete",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Start response");
      await settleAnnouncer(t);
      expect.equal(t.announcements().join(" | "), "Responding", "when it starts");
      await stream(t, "Stream", "Finish");
      await settleAnnouncer(t);
      expect.equal(
        t.announcements().join(" | "),
        "Responding | Response complete",
        "when it ends; never the text",
      );
    },
  },
  {
    id: "stopped-says-stopped",
    title: "A stopped response is announced as stopped",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Start response");
      await click(t, "Stop");
      await settleAnnouncer(t);
      expect.equal(said(t, "Response stopped").length, 1, "times Response stopped was heard");
    },
  },
  {
    id: "error-is-assertive-with-reason",
    title: "A failed response is announced assertively, with why",
    fixture: "ai-conversation",
    async run(t) {
      await t.mount("ai-conversation");
      await click(t, "Start response");
      await click(t, "Fail");
      await settleAnnouncer(t);
      expect.equal(
        said(t, "Response failed: Network lost", "assertive").length,
        1,
        "assertive announcements of the failure",
      );
    },
  },
  {
    id: "sentences-mode-says-whole-sentences-only",
    title: "In sentences mode the text is heard a whole sentence at a time",
    fixture: "ai-conversation-sentences",
    async run(t) {
      await t.mount("ai-conversation-sentences");
      await stream(t, "Start response", "Stream");
      await t.advance(2000);
      expect.equal(said(t, "First sentence.").length, 1, "times the first sentence was heard");
      expect.equal(said(t, "Second sen").length, 0, "times the half sentence was heard");
      await stream(t, "Finish");
      await settleAnnouncer(t);
      expect.equal(said(t, "Second sentence.").length, 1, "times the second sentence was heard");
      expect.equal(said(t, "First sentence.").length, 1, "the first is not heard again");
    },
  },
  {
    id: "complete-mode-says-text-once",
    title: "In complete mode the whole text is heard once, when it ends",
    fixture: "ai-conversation-complete",
    async run(t) {
      await t.mount("ai-conversation-complete");
      await stream(t, "Start response", "Stream");
      await t.advance(3000);
      expect.equal(said(t, "First sentence.").length, 0, "text heard before it ends");
      await stream(t, "Finish");
      await settleAnnouncer(t);
      expect.equal(
        said(t, "First sentence. Second sentence.").length,
        1,
        "times the whole text was heard",
      );
    },
  },
  {
    id: "open-fence-renders-as-code",
    title: "A code fence still streaming is already code, without its backticks",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      t.getByRole("button", { name: "Copy code" });
      expect.text("print('hi')", true);
      expect.text("```", false);
    },
  },
  {
    id: "partial-link-is-not-a-link",
    title: "A link whose address is still streaming is text, not a link",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      expect.text("the guide", true);
      expect.absent(t, "link", "the guide");
      expect.text("https://exa", false);
    },
  },
  {
    id: "unsafe-link-is-text",
    title: "A link to a javascript: address is its text alone",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      expect.text("click me", true);
      expect.absent(t, "link", "click me");
      expect.text("javascript:", false);
    },
  },
  {
    id: "external-link-says-new-tab",
    title: "A link to another site opens a new tab and says so in its name",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      const link = t.getByRole("link", { name: "the docs (opens in a new tab)" });
      expect.equal(attribute(link, "target"), "_blank", "target");
      expect.that(
        (attribute(link, "rel") ?? "").split(" ").includes("noopener"),
        "the new tab cannot reach this page",
      );
    },
  },
  {
    id: "raw-html-is-text",
    title: "HTML in the text is shown as text, never rendered",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      expect.text("<b>bold</b> and <script>alert(1)</script>", true);
    },
  },
  {
    id: "image-is-text-by-default",
    title: "An image is its description as text, and nothing is loaded",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      expect.text("Image: A chart", true);
      expect.absent(t, "img");
    },
  },
  {
    id: "headings-are-offset",
    title: "A top-level Markdown heading is a level-3 heading on the page",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      const heading = t.getByRole("heading", { name: "Title" });
      expect.equal(heading.localName, "h3", "the heading's level");
    },
  },
  {
    id: "user-text-is-literal",
    title: "A user's text is shown as typed, Markdown and all",
    fixture: "ai-streaming-text",
    async run(t) {
      await t.mount("ai-streaming-text");
      expect.text("**not bold**", true);
      expect.text("# not a heading", true);
      expect.absent(t, "heading", "not a heading");
    },
  },
]);

const codeBlockScenarios = defineScenarios("CodeBlock", [
  {
    id: "copy-button-named-and-announces-copied",
    title: "Copy is named Copy code; copying says Copied, and the name follows what it shows",
    fixture: "ai-code-block",
    async run(t) {
      await t.mount("ai-code-block");
      const copy = t.getByRole("button", { name: "Copy code" });
      await t.click(copy);
      await settleAnnouncer(t);
      expect.equal(said(t, "Copied").length, 1, "times Copied was heard");
      expect.equal(copy.textContent, "Copied", "the visible label");
      expect.name(copy, "Copied");
    },
  },
  {
    id: "wrap-is-a-pressed-toggle",
    title: "Wrap lines is a toggle button",
    fixture: "ai-code-block",
    async run(t) {
      await t.mount("ai-code-block");
      const wrap = t.getByRole("button", { name: "Wrap lines" });
      expect.equal(attribute(wrap, "aria-pressed"), "false", "pressed before");
      await t.click(wrap);
      expect.equal(attribute(wrap, "aria-pressed"), "true", "pressed after a click");
    },
  },
  {
    id: "overflowing-code-is-a-focusable-named-region",
    title: "Code wider than its box is a region named by its language, reached with Tab",
    fixture: "ai-code-block",
    async run(t) {
      await t.mount("ai-code-block");
      const region = t.getByRole("region", { name: "typescript code" });
      await click(t, "Copy code");
      await t.tab({ times: 2 });
      expect.focused(t, region, "Tab after Copy code and Wrap lines");
      await t.click(t.getByRole("button", { name: "Wrap lines" }));
      expect.absent(t, "region", "typescript code");
    },
  },
  {
    id: "language-shown",
    title: "The code's language is shown",
    fixture: "ai-code-block",
    async run(t) {
      await t.mount("ai-code-block");
      expect.text("typescript", true);
    },
  },
]);

/**
 * Group A's behavior scenarios (docs/design/ai-components.md §13), one `defineScenarios` per
 * component, by the specification's name; spread into `behaviorScenarios`.
 */
export const aiConversationScenarios: readonly ComponentScenarios[] = [
  messageListScenarios,
  messageScenarios,
  streamingTextScenarios,
  codeBlockScenarios,
];
