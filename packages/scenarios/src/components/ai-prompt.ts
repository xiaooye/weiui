import { activeDescendantOf, autocompleteOf, controlledBy, popupOf, roleOf } from "../a11y";
import type { Driver } from "../driver";
import { type ComponentScenarios, defineScenarios, expect } from "../scenario";

// docs/design/ai-components.md §7 (group B: prompt input) and §13. The prompt's textarea stays a
// `textbox` throughout (D10); sending never happens while an input method composes (D12).

const BUSY = "A response is in progress. Wait for it, or stop it";
const HINT = "Enter to send, Shift+Enter for a new line";
/** Longer than the announcer's batch (100 ms) and the trigger's settling (500 ms). */
const SETTLE = 700;

const message = (t: Driver) => t.getByRole("textbox", { name: "Message" });
const sent = (t: Driver) =>
  t
    .getAllByRole("listitem", { within: t.getByRole("list", { name: "Sent" }) })
    .map((item) => item.textContent ?? "");
const said = async (t: Driver) => {
  await t.advance(SETTLE);
  return t.announcements();
};
const heard = (announcements: readonly string[], text: string) =>
  announcements.some((each) => each.includes(text));

/** Mounts `fixture` and puts focus in the textarea. */
async function focusMessage(t: Driver, fixture: string) {
  await t.mount(fixture);
  await t.click(message(t));
  expect.focused(t, message(t), "after a click in the textarea");
}

const file = (name: string, type: string, size = 64) =>
  new globalThis.File([new Uint8Array(size)], name, { type });

const promptInputScenarios = defineScenarios("PromptInput", [
  {
    id: "textarea-named-and-described-by-hint",
    title: "The prompt is a textbox named by its label and described by how to send",
    fixture: "ai-prompt",
    async run(t) {
      await t.mount("ai-prompt");
      const textarea = message(t);
      expect.equal(roleOf(textarea), "textbox", "role of the textarea");
      expect.description(textarea, HINT);
      expect.name(t.getByRole("button", { name: "Send message" }), "Send message");
    },
  },
  {
    id: "enter-sends",
    title: "Enter sends the text and empties the textarea",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("Hello");
      await t.press("Enter");
      expect.equal(sent(t).join("|"), "Hello", "what was sent");
      expect.value(message(t), "");
    },
  },
  {
    id: "shift-enter-adds-newline",
    title: "Shift+Enter sends nothing: the textarea takes a new line, as a browser's does",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("Line one");
      await t.press("Enter", { shift: true });
      expect.equal(sent(t).length, 0, "messages sent");
      expect.value(message(t), "Line one\n");
      expect.focused(t, message(t), "after Shift+Enter");
    },
  },
  {
    id: "mod-enter-sends",
    title: "Ctrl+Enter and Cmd+Enter send too",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("With control");
      await t.press("Enter", { ctrl: true });
      expect.equal(sent(t).join("|"), "With control", "what Ctrl+Enter sent");
      await t.click(t.getByRole("button", { name: "Finish response" }));
      await t.click(message(t));
      await t.type("With command");
      await t.press("Enter", { meta: true });
      expect.equal(sent(t).join("|"), "With control|With command", "what Cmd+Enter sent");
    },
  },
  {
    id: "enter-while-composing-does-not-send",
    title:
      "The Enter that commits an input method's text sends nothing, in Chrome's order and in Safari's (compositionend first, keyCode 229); the next Enter sends",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.compose("にほんご");
      expect.equal(sent(t).length, 0, "messages sent by the committing Enter");
      expect.value(message(t), "にほんご");
      await t.compose("です", { endBeforeKeydown: true });
      expect.equal(sent(t).length, 0, "messages sent by Safari's committing Enter");
      expect.value(message(t), "にほんごです");
      await t.press("Enter");
      expect.equal(sent(t).join("|"), "にほんごです", "what the next Enter sent");
    },
  },
  {
    id: "blank-prompt-does-not-send",
    title: "A prompt of only spaces sends nothing, and Send says it is unavailable",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      expect.disabled(t.getByRole("button", { name: "Send message" }), true);
      await t.type("   ");
      await t.press("Enter");
      expect.equal(sent(t).length, 0, "messages sent");
      expect.disabled(t.getByRole("button", { name: "Send message" }), true);
      await t.type("x");
      expect.disabled(t.getByRole("button", { name: "Send message" }), false);
    },
  },
  {
    id: "send-becomes-stop-keeping-focus",
    title:
      "Clicking Send sends, and the same focused button becomes Stop while the response streams",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("Hello");
      const button = t.getByRole("button", { name: "Send message" });
      await t.click(button);
      expect.equal(sent(t).join("|"), "Hello", "what was sent");
      expect.name(button, "Stop response");
      expect.focusedByPress(t, button, "after sending");
      await t.click(t.getByRole("button", { name: "Finish response" }));
      expect.name(button, "Send message");
    },
  },
  {
    id: "stop-click-stops",
    title: "Clicking Stop stops the response; the button is Send again and keeps focus",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("Hello");
      await t.press("Enter");
      await t.click(t.getByRole("button", { name: "Stop response" }));
      expect.text("Stopped", true);
      expect.focusedByPress(t, t.getByRole("button", { name: "Send message" }), "after stopping");
    },
  },
  {
    id: "typing-allowed-while-streaming",
    title: "While a response streams the textarea stays enabled and takes typing",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("First");
      await t.press("Enter");
      expect.disabled(message(t), false);
      await t.type("Second draft");
      expect.value(message(t), "Second draft");
      expect.focused(t, message(t), "while streaming");
    },
  },
  {
    id: "enter-while-streaming-explains",
    title: "Enter while a response streams sends nothing, keeps the draft and says why, once",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("First");
      await t.press("Enter");
      await t.type("Second");
      await t.press("Enter");
      await t.press("Enter");
      expect.equal(sent(t).join("|"), "First", "what was sent");
      expect.value(message(t), "Second");
      const announcements = await said(t);
      expect.equal(
        announcements.filter((each) => each.includes(BUSY)).length,
        1,
        "times the busy explanation was said",
      );
    },
  },
  {
    id: "focus-stays-in-textarea-after-send",
    title: "After sending with Enter, focus stays in the textarea",
    fixture: "ai-prompt",
    async run(t) {
      await focusMessage(t, "ai-prompt");
      await t.type("Hello");
      await t.press("Enter");
      expect.focused(t, message(t), "after sending");
    },
  },
  {
    id: "submits-without-a-handler",
    title:
      "A prompt given no onSubmit renders and takes typing; Enter and Send each send at once and empty the textarea, as a form without a handler does",
    fixture: "ai-prompt-unhandled",
    async run(t) {
      await focusMessage(t, "ai-prompt-unhandled");
      expect.description(message(t), HINT);
      await t.type("Hello");
      expect.value(message(t), "Hello");
      await t.press("Enter");
      expect.value(message(t), "");
      expect.focused(t, message(t), "after sending with Enter");
      await t.type("Again");
      const button = t.getByRole("button", { name: "Send message" });
      expect.disabled(button, false);
      await t.click(button);
      expect.value(message(t), "");
      expect.name(button, "Send message");
    },
  },
  {
    id: "a-replaced-handler-is-the-one-called",
    title:
      "An onSubmit the page replaces while the prompt stays mounted is the one a send calls, Enter or Send alike; the one it replaced is called no more",
    fixture: "ai-prompt-replaced-handler",
    async run(t) {
      await focusMessage(t, "ai-prompt-replaced-handler");
      await t.type("Before");
      await t.press("Enter");
      expect.equal(sent(t).join("|"), "first: Before", "what the first handler took");
      await t.click(t.getByRole("button", { name: "Replace handler" }));
      await t.click(message(t));
      await t.type("After");
      await t.press("Enter");
      expect.equal(
        sent(t).join("|"),
        "first: Before|second: After",
        "what was sent after the handler was replaced",
      );
      await t.type("Again");
      await t.click(t.getByRole("button", { name: "Send message" }));
      expect.equal(
        sent(t).join("|"),
        "first: Before|second: After|second: Again",
        "what Send sent after the handler was replaced",
      );
    },
  },
]);

const attachmentsScenarios = defineScenarios("PromptAttachments", [
  {
    id: "pick-button-named",
    title: 'The picker is a button named "Attach files"',
    fixture: "ai-prompt-attachments",
    async run(t) {
      await t.mount("ai-prompt-attachments");
      const pick = t.getByRole("button", { name: "Attach files" });
      expect.disabled(pick, false);
      expect.absent(t, "list", "Attachments");
    },
  },
  {
    id: "paste-file-attaches",
    title: "A pasted file is attached and announced; pasted text goes into the textarea",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([file("photo.png", "image/png")]);
      const list = t.getByRole("list", { name: "Attachments" });
      expect.equal(t.getAllByRole("listitem", { within: list }).length, 1, "attachments");
      expect.value(message(t), "");
      expect.that(heard(await said(t), "photo.png attached"), 'expected "photo.png attached" said');
      await t.paste("some words");
      expect.value(message(t), "some words");
      expect.equal(
        t.getAllByRole("listitem", { within: list }).length,
        1,
        "attachments after text",
      );
    },
  },
  {
    id: "drop-file-attaches",
    title: "A file dropped on the prompt is attached and announced",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await t.mount("ai-prompt-attachments");
      await t.drop(message(t), [file("notes.txt", "text/plain")]);
      const list = t.getByRole("list", { name: "Attachments" });
      expect.equal(t.getAllByRole("listitem", { within: list }).length, 1, "attachments");
      expect.that(heard(await said(t), "notes.txt attached"), 'expected "notes.txt attached" said');
    },
  },
  {
    id: "rejected-file-says-why",
    title: "A file turned away is announced with its reason, shown as text, and not attached",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([file("setup.exe", "application/x-msdownload")]);
      await t.paste([file("huge.png", "image/png", 2 * 1024 * 1024)]);
      expect.absent(t, "list", "Attachments");
      const announcements = await said(t);
      expect.that(
        heard(announcements, "setup.exe is not a supported file type"),
        `expected the type rejection said, heard [${announcements.join(" | ")}]`,
      );
      expect.that(
        heard(announcements, "huge.png is larger than 1 MB"),
        `expected the size rejection said, heard [${announcements.join(" | ")}]`,
      );
      expect.text("huge.png is larger than 1 MB", true);
    },
  },
  {
    id: "progress-reads-percent",
    title: "An uploading file has a progress bar named by the file that reads its percentage",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([file("photo.png", "image/png")]);
      const bar = t.getByRole("progressbar", { name: "photo.png" });
      expect.equal(bar.getAttribute("aria-valuenow"), "40", "aria-valuenow");
      expect.equal(
        bar.getAttribute("aria-valuetext"),
        "Uploading photo.png, 40%",
        "aria-valuetext",
      );
    },
  },
  {
    id: "failed-upload-reads-error-and-offers-retry",
    title:
      "A failed upload is announced with its error, the item is described by it, and Retry starts it again with focus kept on the item",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([file("photo.png", "image/png")]);
      await t.click(t.getByRole("button", { name: "Fail uploads" }));
      const announcements = await said(t);
      expect.that(
        heard(announcements, "photo.png failed to upload: Network lost"),
        `expected the failure said, heard [${announcements.join(" | ")}]`,
      );
      const list = t.getByRole("list", { name: "Attachments" });
      const [item] = t.getAllByRole("listitem", { within: list });
      expect.that(item !== undefined, "expected the attachment still listed");
      if (item !== undefined) expect.description(item, "Network lost");
      expect.absent(t, "progressbar");
      const retry = t.getByRole("button", { name: "Retry photo.png" });
      // Focus is kept from going with Retry: a browser whose press focuses no button (Safari)
      // never put it there.
      const pressed = t.pressFocus(retry) === retry;
      await t.click(retry);
      t.getByRole("progressbar", { name: "photo.png" });
      expect.absent(t, "button", "Retry photo.png");
      if (pressed) expect.focusedOn(t, "button", "Remove photo.png", "after Retry went");
    },
  },
  {
    id: "remove-button-named-per-file",
    title: 'Each attachment has its own "Remove {name}" button',
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([file("a.png", "image/png"), file("b.txt", "text/plain")]);
      expect.names(
        t.getAllByRole("button", { name: /^Remove / }),
        ["Remove a.png", "Remove b.txt"],
        "the remove buttons",
      );
    },
  },
  {
    id: "remove-moves-focus-to-neighbour",
    title:
      "Removing an attachment moves focus to the next one's Remove, else the previous one's, else Attach files",
    fixture: "ai-prompt-attachments",
    async run(t) {
      await focusMessage(t, "ai-prompt-attachments");
      await t.paste([
        file("a.png", "image/png"),
        file("b.png", "image/png"),
        file("c.png", "image/png"),
      ]);
      await t.click(t.getByRole("button", { name: "Remove b.png" }));
      expect.focusedOn(t, "button", "Remove c.png", "after removing the middle one");
      await t.press("Enter");
      expect.focusedOn(t, "button", "Remove a.png", "after removing the last one");
      await t.press("Enter");
      expect.focusedOn(t, "button", "Attach files", "after removing the only one");
      expect.absent(t, "list", "Attachments");
      expect.that(heard(await said(t), "a.png removed"), 'expected "a.png removed" said');
    },
  },
]);

/** Mounts the trigger fixture and types `text` into the prompt. */
async function typeInTrigger(t: Driver, text: string) {
  await focusMessage(t, "ai-prompt-trigger");
  await t.type(text);
}
const optionNames = (t: Driver, listbox: string) =>
  t
    .getAllByRole("option", { within: t.getByRole("listbox", { name: listbox }) })
    .map((option) => option.textContent ?? "");

const triggerScenarios = defineScenarios("PromptTrigger", [
  {
    id: "slash-at-start-opens-commands",
    title: 'A "/" at the start of the prompt opens the listbox "Commands"',
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "/");
      const options = t.getAllByRole("option", {
        within: t.getByRole("listbox", { name: "Commands" }),
      });
      expect.equal(options.length, 3, "commands");
      expect.focused(t, message(t), "with the list open");
    },
  },
  {
    id: "slash-mid-text-does-not-open",
    title: 'A "/" after other text opens nothing',
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Ask /");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "at-opens-mentions",
    title: 'An "@" at a word start opens the listbox "People"; one inside a word does not',
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "me@");
      expect.absent(t, "listbox");
      await t.type(" Hi @");
      t.getByRole("listbox", { name: "People" });
      expect.that(
        optionNames(t, "People").join("|") === "Ada Lovelace|Alan Turing|Grace Hopper",
        `expected every person offered, got ${optionNames(t, "People").join(", ")}`,
      );
    },
  },
  {
    id: "textbox-points-at-listbox-while-open",
    title:
      "The textarea stays a textbox: it says it pops up a listbox, controls it and points at the highlighted option while open, and at nothing once closed",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "/");
      const textarea = message(t);
      expect.equal(roleOf(textarea), "textbox", "role of the textarea");
      expect.equal(popupOf(textarea), "listbox", "aria-haspopup");
      expect.equal(autocompleteOf(textarea), "list", "aria-autocomplete");
      const listbox = t.getByRole("listbox", { name: "Commands" });
      expect.that(
        controlledBy(textarea).includes(listbox),
        "expected aria-controls to name the listbox",
      );
      expect.activeOn(t, "option", "summarize", "on open");
      expect.description(
        t.getByRole("option", { name: "summarize" }),
        "Summarize the conversation",
      );
      await t.press("Escape");
      expect.equal(activeDescendantOf(message(t)), null, "aria-activedescendant once closed");
      expect.equal(controlledBy(message(t)).length, 0, "elements controlled once closed");
    },
  },
  {
    id: "arrows-move-active-option",
    title:
      "ArrowDown and ArrowUp move the highlighted option, wrapping; focus stays in the textarea",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @");
      expect.activeOn(t, "option", "Ada Lovelace", "on open");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Alan Turing", "ArrowDown");
      await t.press("ArrowUp");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Grace Hopper", "ArrowUp past the first");
      expect.focused(t, message(t), "while moving");
    },
  },
  {
    id: "enter-inserts-and-does-not-send",
    title: "Enter writes the highlighted command over what was typed and sends nothing",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "/sum");
      await t.press("Enter");
      expect.value(message(t), "/summarize ");
      expect.absent(t, "listbox");
      expect.equal(sent(t).length, 0, "messages sent");
      expect.focused(t, message(t), "after choosing");
      await t.type("this");
      expect.value(message(t), "/summarize this");
    },
  },
  {
    id: "tab-inserts",
    title: "Tab writes the highlighted mention and keeps focus in the textarea",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Thanks @gr");
      await t.press("Tab");
      expect.value(message(t), "Thanks @Grace Hopper ");
      expect.focused(t, message(t), "after Tab");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "escape-closes-and-keeps-text",
    title:
      "Escape closes the list, keeps the text, and the same mention does not reopen as typing goes on",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @al");
      await t.press("Escape");
      expect.absent(t, "listbox");
      expect.value(message(t), "Hi @al");
      await t.type("an");
      expect.absent(t, "listbox");
      expect.focused(t, message(t), "after Escape");
    },
  },
  {
    id: "space-closes-mentions",
    title: "A space closes the mention list and is typed",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @al");
      await t.press(" ");
      expect.absent(t, "listbox");
      expect.value(message(t), "Hi @al ");
    },
  },
  {
    id: "backspace-over-trigger-closes",
    title: "Deleting the trigger character closes the list",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @");
      t.getByRole("listbox", { name: "People" });
      await t.press("Backspace");
      expect.absent(t, "listbox");
      expect.value(message(t), "Hi ");
    },
  },
  {
    id: "result-count-announced",
    title: "Once typing settles, the number of results is announced, and again as it changes",
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @a");
      let announcements = await said(t);
      expect.that(
        heard(announcements, "3 results"),
        `expected "3 results" said, heard [${announcements.join(" | ")}]`,
      );
      await t.type("l");
      announcements = await said(t);
      expect.that(
        heard(announcements, "1 result"),
        `expected "1 result" said, heard [${announcements.join(" | ")}]`,
      );
    },
  },
  {
    id: "no-matches-shown",
    title: 'A query nothing matches shows "No matches" and leaves the listbox empty',
    fixture: "ai-prompt-trigger",
    async run(t) {
      await typeInTrigger(t, "Hi @zz");
      const listbox = t.getByRole("listbox", { name: "People" });
      expect.equal(t.getAllByRole("option", { within: listbox }).length, 0, "options");
      expect.text("No matches", true);
      await t.press("Enter");
      expect.absent(t, "listbox");
      expect.equal(sent(t).length, 0, "messages sent by Enter on an empty list");
    },
  },
]);

const suggestionsScenarios = defineScenarios("PromptSuggestions", [
  {
    id: "group-named",
    title: 'The suggestions are a group named "Suggestions" of buttons, each a Tab stop',
    fixture: "ai-prompt-suggestions",
    async run(t) {
      await t.mount("ai-prompt-suggestions");
      const group = t.getByRole("group", { name: "Suggestions" });
      expect.names(
        t.getAllByRole("button", { within: group }),
        ["Plan a trip", "Explain a concept"],
        "the suggestions",
      );
      await t.click(message(t));
      await t.tab();
      await t.tab();
      expect.focusedOn(t, "button", "Explain a concept", "Tab, Tab from the textarea");
    },
  },
  {
    id: "click-fills-prompt-and-focuses-it",
    title:
      "Clicking a suggestion writes it into the prompt and focuses the textarea; nothing is sent",
    fixture: "ai-prompt-suggestions",
    async run(t) {
      await focusMessage(t, "ai-prompt-suggestions");
      await t.type("draft");
      await t.click(t.getByRole("button", { name: "Plan a trip" }));
      expect.value(message(t), "Plan a trip");
      expect.focused(t, message(t), "after the suggestion");
      expect.equal(sent(t).length, 0, "messages sent");
    },
  },
  {
    id: "click-sends-in-send-mode",
    title: "In send mode, clicking a suggestion sends it and leaves the draft alone",
    fixture: "ai-prompt-suggestions-send",
    async run(t) {
      await focusMessage(t, "ai-prompt-suggestions-send");
      await t.type("my draft");
      await t.click(t.getByRole("button", { name: "Explain a concept" }));
      expect.equal(sent(t).join("|"), "Explain a concept", "what was sent");
      expect.value(message(t), "my draft");
    },
  },
]);

/**
 * Group B's behavior scenarios (docs/design/ai-components.md §13), one `defineScenarios` per
 * component, by the specification's name; spread into `behaviorScenarios`.
 */
export const aiPromptScenarios: readonly ComponentScenarios[] = [
  promptInputScenarios,
  attachmentsScenarios,
  triggerScenarios,
  suggestionsScenarios,
];
