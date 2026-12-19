import { controlledBy, isModal } from "../a11y";
import type { Driver } from "../driver";
import { expectOutsidePressKeepsFocus, expectPageUsable } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Dialog (Modal) holding a Combobox (editable, list autocomplete):
// https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

const ALL = ["New file", "Open file", "Save", "Copy", "Paste", "Find"];

const opener = (t: Driver) => t.getByRole("button", { name: "Open commands" });
const palette = (t: Driver) => t.getByRole("dialog", { name: "Commands" });
const search = (t: Driver) => t.getByRole("combobox", { within: palette(t) });
const commands = (t: Driver) =>
  t.getAllByRole("option", { within: t.getByRole("listbox", { within: palette(t) }) });
const lastCommand = (t: Driver, label: string) =>
  expect.that(
    t
      .getAllByRole("status")
      .some((status) => (status.textContent ?? "").includes(`Last command: ${label}`)),
    `the status reads "Last command: ${label}"`,
  );

/**
 * Opens the palette with a click on its button — or, for a scenario that says where focus returns,
 * with Enter on it, so that the button has focus in every browser (Safari gives a pressed button
 * none); focus goes to the search field.
 */
/**
 * A press on the open modal palette's backdrop: its overlay where it has one (no top layer, the
 * fallback path), else the palette itself, beside its box (its `::backdrop` in the top layer).
 */
async function pressBackdrop(t: Driver) {
  const dialog = palette(t);
  const overlay = dialog.ownerDocument.querySelector(
    '[data-wui-component="command-palette"][data-part="overlay"]',
  );
  if (overlay !== null) await t.click(overlay);
  else await t.clickAt(dialog, { inline: -0.25, block: 0.5 });
}

async function openPalette(t: Driver, by: "click" | "Enter" = "click") {
  await t.mount("command-palette");
  if (by === "click") await t.click(opener(t));
  else {
    await t.tab();
    expect.focused(t, opener(t), "after Tab");
    await t.press("Enter");
  }
  await t.frame();
  expect.focused(t, search(t), "on opening");
}

export const commandPaletteScenarios = defineScenarios("CommandPalette", [
  {
    id: "closed-initially",
    title: "Before it is opened, no palette is in the accessibility tree",
    fixture: "command-palette",
    async run(t) {
      await t.mount("command-palette");
      opener(t);
      expect.absent(t, "dialog");
      expect.absent(t, "listbox");
      lastCommand(t, "none");
    },
  },
  {
    id: "opens-with-focus-in-search",
    title:
      "A click opens a modal dialog named by its label; focus is in its search field, an expanded combobox controlling the list, with the first command active",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      expect.that(isModal(palette(t)), "the palette is modal (aria-modal)");
      const field = search(t);
      expect.value(field, "");
      expect.expanded(field, true);
      expect.that(
        controlledBy(field).includes(t.getByRole("listbox", { within: palette(t) })),
        "the search field controls the list",
      );
      expect.activeOn(t, "option", "New file", "on opening");
    },
  },
  {
    id: "shortcut-toggles",
    title: "Ctrl+K opens the palette with focus in its search field, and closes it again",
    fixture: "command-palette",
    async run(t) {
      await t.mount("command-palette");
      await t.press("k", { mod: true });
      await t.frame();
      expect.focused(t, search(t), "after Ctrl+K");
      await t.press("k", { mod: true });
      expect.absent(t, "dialog");
    },
  },
  {
    id: "not-modal",
    title:
      "Not modal, the open palette leaves the page behind usable — not aria-modal, still scrolling, not inert, its button clicked — and Escape or a press outside closes it",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      await t.press("k", { mod: true });
      await t.frame();
      expect.focused(t, search(t), "after Ctrl+K");
      expectPageUsable(t, palette(t));
      await t.press("Escape");
      expect.absent(t, "dialog");
      await t.press("k", { mod: true });
      await t.frame();
      await t.click(t.getByRole("button", { name: "Behind" }));
      expect.text("Behind pressed: 1", true);
      expect.absent(t, "dialog");
    },
  },
  {
    id: "outside-press-keeps-focus-where-pressed",
    title:
      "Not modal, a press outside closes the palette and leaves focus where the press put it: it is not taken back to what had focus as it opened",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      // Focus on the drawer's trigger as the palette opens: where it would go back to.
      await t.tab({ times: 2 });
      expect.focusedOn(t, "button", "Filters", "before the palette opens");
      const from = t.getByRole("button", { name: "Filters" });
      await expectOutsidePressKeepsFocus(t, from, () => t.press("k", { mod: true }), "dialog");
    },
  },
  {
    id: "interact-outside-asked",
    title:
      "A press on the backdrop of the open palette, modal, asks `onInteractOutside` once and closes it, unless that prevents it — the backdrop's own click included",
    fixture: "overlays-interact-outside",
    async run(t) {
      await t.mount("overlays-interact-outside");
      const open = async () => {
        await t.press("k", { mod: true });
        await t.frame();
        expect.that(isModal(palette(t)), "the palette is modal (aria-modal)");
      };
      await open();
      await pressBackdrop(t);
      expect.text("Outside presses: 1", true);
      expect.absent(t, "dialog");
      await t.click(t.getByRole("checkbox", { name: "Keep open" }));
      await open();
      await pressBackdrop(t);
      expect.text("Outside presses: 2", true);
      palette(t);
    },
  },
  {
    id: "commands-under-headings",
    title: "With nothing searched, the commands are listed in groups named by their headings",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      const file = t.getByRole("group", { name: "File", within: palette(t) });
      const edit = t.getByRole("group", { name: "Edit", within: palette(t) });
      // The commands' names have a scenario of their own: here, which group holds which.
      const fileCommands = t.getAllByRole("option", { within: file });
      expect.equal(fileCommands.length, 3, 'how many commands are under "File"');
      expect.names(
        fileCommands.slice(0, 2),
        ["New file", "Open file"],
        'the first commands under "File"',
      );
      expect.names(
        t.getAllByRole("option", { within: edit }),
        ["Copy", "Paste", "Find"],
        'the commands under "Edit"',
      );
    },
  },
  {
    id: "commands-named-by-their-labels",
    title:
      "Each command is named by its label alone, a shortcut shown beside it not read into its name",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      expect.names(commands(t), ALL, "the commands");
    },
  },
  {
    id: "commands-arriving-after-open-are-listed",
    title:
      "Commands that arrive after the palette has opened are listed, every one of them, in the open palette",
    fixture: "command-palette-late",
    async run(t) {
      await t.mount("command-palette-late");
      await t.frame();
      expect.that(isModal(palette(t)), "the open palette is a modal dialog");
      expect.names(commands(t), ALL, "the commands, arrived after it opened");
    },
  },
  {
    id: "typing-filters-and-activates-first",
    title:
      'Typing leaves only the matching commands, the first active; with none left, the list reads "No results found."',
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      await t.type("fin");
      expect.names(commands(t), ["Find"], 'the commands matching "fin"');
      expect.activeOn(t, "option", "Find", 'after "fin"');
      await t.type("zz");
      expect.absent(t, "option");
      expect.text("No results found.", true);
      expect.focused(t, search(t), "while typing");
    },
  },
  {
    id: "arrows-move-past-disabled",
    title:
      "ArrowDown and ArrowUp move the active command, passing over a disabled one and stopping at the ends",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "New file", "ArrowUp on the first command");
      for (let step = 0; step < 3; step += 1) await t.press("ArrowDown");
      expect.activeOn(t, "option", "Copy", "ArrowDown across the headings");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Find", "ArrowDown over the disabled Paste");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Find", "ArrowDown on the last command");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Copy", "ArrowUp over the disabled Paste");
      expect.focused(t, search(t), "after the arrows");
    },
  },
  {
    id: "enter-runs-and-returns-focus",
    title: "Enter runs the active command, closes the palette and returns focus to what opened it",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t, "Enter");
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.absent(t, "dialog");
      lastCommand(t, "Open file");
      expect.focused(t, opener(t), "after running a command");
    },
  },
  {
    id: "click-runs",
    title: "A click on a command runs it and closes the palette",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      await t.click(t.getByRole("option", { name: "Copy" }));
      expect.absent(t, "dialog");
      lastCommand(t, "Copy");
    },
  },
  {
    id: "disabled-command-is-inert",
    title: "A disabled command says so, and a click on it runs nothing and keeps the palette open",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      const paste = t.getByRole("option", { name: "Paste" });
      expect.disabled(paste, true);
      await t.click(paste);
      palette(t);
      // The page's status is outside the modal palette, out of the accessibility tree while it is
      // open: it is read once the palette is closed.
      await t.press("Escape");
      lastCommand(t, "none");
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape closes the palette, runs nothing and returns focus to what opened it",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t, "Enter");
      await t.press("ArrowDown");
      await t.press("Escape");
      expect.absent(t, "dialog");
      lastCommand(t, "none");
      expect.focused(t, opener(t), "after Escape");
    },
  },
  {
    id: "escape-returns-focus-to-a-button-the-press-left-unfocused",
    title:
      "Opened from a button of the page by a press that gives it no focus (Safari), Escape returns focus to that button",
    fixture: "command-palette",
    async run(t) {
      // As Safari presses: a pointer gives a button no focus.
      await t.mount("command-palette", { pressFocus: "safari" });
      const trigger = opener(t);
      expect.equal(t.pressFocus(trigger), null, "the element a press on the trigger focuses");
      await t.click(trigger);
      t.getByRole("dialog");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "command-shortcut-runs-while-open",
    title: "A command's own shortcut runs it while the palette is open, and only then",
    fixture: "command-palette",
    async run(t) {
      await t.mount("command-palette");
      await t.tab();
      await t.press("s", { mod: true });
      lastCommand(t, "none");
      await t.press("Enter");
      await t.frame();
      await t.press("s", { mod: true });
      expect.absent(t, "dialog");
      lastCommand(t, "Save");
    },
  },
  {
    id: "tab-stays-inside",
    title: "Tab and Shift+Tab keep focus inside the palette",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      await t.tab();
      expect.focusWithin(t, palette(t), "after Tab");
      await t.tab({ shift: true });
      expect.focusWithin(t, palette(t), "after Shift+Tab");
    },
  },
  {
    id: "reopens-blank",
    title:
      "Opened again, the palette starts with a blank search, every command and the first active",
    fixture: "command-palette",
    async run(t) {
      await openPalette(t);
      await t.type("cop");
      await t.press("Escape");
      await t.click(opener(t));
      await t.frame();
      expect.value(search(t), "");
      expect.equal(commands(t).length, ALL.length, "how many commands are listed");
      expect.activeOn(t, "option", "New file", "on opening again");
    },
  },
  {
    id: "loading-is-announced",
    title:
      'While its commands load, the list reads busy, holds no command and politely says "Loading…"',
    fixture: "command-palette-loading",
    async run(t) {
      await t.mount("command-palette-loading");
      await t.click(opener(t));
      await t.frame();
      const list = t.getByRole("listbox", { within: palette(t) });
      expect.equal(list.getAttribute("aria-busy"), "true", "aria-busy of the list");
      expect.absent(t, "option");
      expect.that(
        t.spoken({ priority: "polite" }).includes("Loading…"),
        'a polite live region said "Loading…"',
      );
    },
  },
]);
