import { type Design, expect, type Scene, SHORT, test, VIEWPORT } from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * Folder sync: the open design kept as a file in a folder, written after each change with the
 * diagnostics of that revision, and read back when an agent changes it.
 *
 * No driver can work the browser's native folder window, so the page's `showDirectoryPicker` is
 * replaced by one that hands over the origin's private file system (OPFS) — a real directory
 * handle — and the test plays the agent by writing that file from the page. The Composer offers
 * the entry wherever `showDirectoryPicker` exists, so the stand-in alone does not make a browser
 * able to sync: it needs to let a page write an OPFS file whole (`createWritable`).
 *
 * Measured (Playwright's builds, Windows, 2026-12-19): Chromium and Firefox write OPFS files with
 * `createWritable`, and every test runs in full there. Playwright's WebKit has no
 * `navigator.storage.getDirectory` at all (OPFS is missing, `createWritable` with it); there each
 * test checks, without the stand-in, that the entry is absent and the rest of the menu unchanged.
 */

/** An icon button with a name (no problem) and a button with text. */
const SYNCED: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["close", "save"] },
    {
      id: "close",
      component: "Button",
      props: { iconOnly: true, variant: "ghost" },
      children: "Close",
    },
    { id: "save", component: "Button", children: "Save" },
  ],
};
/** The agent's edit: another text on one button, the icon button's name taken away (WUI103). */
const EDITED: Design = {
  ...SYNCED,
  nodes: SYNCED.nodes.map((node) =>
    node.id === "save"
      ? { ...node, children: "Send" }
      : node.id === "close"
        ? { id: node.id, component: node.component, props: node.props }
        : node,
  ),
};
const START = "Sync to a folder…";
const FILE = "Untitled.json";

/** The design file in the folder, read by the engine. */
async function fileOf(scene: Scene) {
  const { parseDesign, revisionOf } = await import("@weiui/composer-engine");
  const text = await scene.folderText(FILE);
  const read = text === null ? undefined : parseDesign(text);
  const handoff = read?.diagnostics?.ok ? read.diagnostics.handoff : undefined;
  return {
    text,
    design: read?.design,
    revision: read?.design ? revisionOf(read.design.document) : undefined,
    handoff,
  };
}
/** `design` as a design file the agent writes (named `name`), and its revision. */
async function agentFile(design: Design, name = "Untitled") {
  const { designJson, parseDesign, revisionOf } = await import("@weiui/composer-engine");
  const read = parseDesign(JSON.stringify(design));
  if (!read.design) throw new Error("The fixture does not read");
  return {
    text: designJson({ name, document: read.design.document }),
    revision: revisionOf(read.design.document),
  };
}
/** The names of the design menu's items, in order; the menu is closed again. */
async function menuItems(scene: Scene): Promise<string[]> {
  await scene.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
  await expect(scene.page.getByRole("menuitem").first()).toBeVisible(SHORT);
  const names = await scene.page
    .getByRole("menu")
    .locator('[role="menuitem"], [role="menuitemradio"]')
    .evaluateAll((items) =>
      items.map((item) =>
        Array.from(item.childNodes)
          .filter(
            (child) => !(child instanceof Element && child.getAttribute("aria-hidden") === "true"),
          )
          .map((child) => child.textContent ?? "")
          .join("")
          .replace(/\s+/g, " ")
          .trim(),
      ),
    );
  await scene.page.keyboard.press("Escape");
  await expect(scene.page.getByRole("menu")).toHaveCount(0, SHORT);
  return names;
}
/** Where node `id` is on the page (not in the viewport: the page may scroll), and the board's top. */
async function placeOf(scene: Scene, id: string) {
  const box = await scene.box(id);
  const { top, scrollY } = await scene.boardPlace();
  // To a tenth of a pixel: Firefox gives the same place a few millionths apart after a scroll.
  const tenth = (value: number) => Math.round(value * 10) / 10;
  return {
    board: tenth(top),
    x: tenth(box.x),
    y: tenth(box.y + scrollY),
    width: tenth(box.width),
    height: tenth(box.height),
  };
}
/** The sync line of the save slot. */
const syncLine = (scene: Scene) => scene.page.locator(".wc-docbar .wc-save .wc-sync-line");

/** The design menu of a link's copy, as it is without folder sync. */
const ITEMS = [
  "New blank design",
  "New from template: Sign in",
  "New from template: Settings",
  "New from template: Conversation",
  "Duplicate design",
  "Theme…",
  "Download file",
  "Import file…",
  "Copy share link",
  "Copy for agent",
  "Delete design…",
];

/**
 * Opens `SYNCED` with the stand-in picker, where the browser can write the folder. Where it cannot
 * (WebKit, measured: see the top of this file) the page keeps its own `window`, with no
 * `showDirectoryPicker`: the entry is not there, the rest of the menu is as it was, and the test has
 * nothing more to run (false).
 */
async function openSynced(scene: Scene): Promise<boolean> {
  await scene.open(SYNCED);
  if (!(await scene.folderWritable())) {
    expect(await menuItems(scene)).toEqual(ITEMS);
    return false;
  }
  await scene.fakeFolderPicker();
  await scene.page.goto("about:blank");
  await scene.open(SYNCED);
  return true;
}
async function startSync(scene: Scene) {
  await scene.menu(START);
  await expect(syncLine(scene)).toHaveText(`Synced to ${FILE}`, SHORT);
  await expect(scene.status).toContainText(`Syncing to ${FILE}`, SHORT);
}

test("the entry is there only where the browser has a folder picker; the rest of the menu is the same", async ({
  scene,
  browserName,
}) => {
  await scene.page.addInitScript(() => {
    Reflect.deleteProperty(Window.prototype, "showDirectoryPicker");
    Reflect.deleteProperty(window, "showDirectoryPicker");
  });
  await scene.open(SYNCED);
  const without = await menuItems(scene);
  expect(without).toEqual(ITEMS);
  await scene.fakeFolderPicker();
  // A load of its own (the same address with another fragment would not run the page's scripts).
  await scene.page.goto("about:blank");
  await scene.open(SYNCED);
  const offered = await menuItems(scene);
  expect(offered.filter((name) => name !== START)).toEqual(without);
  // Next to Download file, with what it does and for how long in its description.
  expect(offered[offered.indexOf("Download file") + 1], offered.join(" | ")).toBe(START);
  await scene.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
  const item = scene.page.getByRole("menuitem", { name: START, exact: true });
  await expect(item).toHaveAccessibleDescription(/a reload ends it/, SHORT);
  await scene.page.keyboard.press("Escape");
  // Cancelling the picker changes nothing.
  await scene.page.evaluate(() =>
    Reflect.set(window, "showDirectoryPicker", () =>
      Promise.reject(new DOMException("The user aborted a request.", "AbortError")),
    ),
  );
  const before = await scene.saveState.textContent();
  await scene.menu(START);
  await expect(scene.saveState).toHaveText(before ?? "", SHORT);
  await expect(syncLine(scene)).toHaveCount(0);
  test.info().annotations.push({ type: "browser", description: browserName });
});

test("starting writes the design, the same revision with its diagnostics; the canvas does not move", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  const { revision } = await agentFile(SYNCED);
  const before = await placeOf(scene, "save");
  await startSync(scene);
  await expect.poll(async () => (await fileOf(scene)).handoff?.revision, SHORT).toBe(revision);
  const file = await fileOf(scene);
  expect(file.revision).toBe(revision);
  expect(file.handoff?.diagnostics).toEqual([]);
  expect(await placeOf(scene, "save")).toEqual(before);
  // The slot's two lines keep it as tall as it was; its whole text is its own.
  await expect(syncLine(scene)).toHaveAttribute("title", `Synced to ${FILE}`);
  // Stopped (a longer line): still nothing moves.
  await scene.page.getByRole("button", { name: "Stop syncing", exact: true }).click(SHORT);
  await expect(syncLine(scene)).toHaveText("Sync stopped: you stopped it", SHORT);
  await expect(scene.page.locator('.wc-docbar button[aria-haspopup="menu"]')).toBeFocused();
  expect(await placeOf(scene, "save")).toEqual(before);
});

test("a change on the canvas follows into the file, with that revision's diagnostics", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  await scene.select("save");
  const field = scene.page.locator("#wc-content");
  await field.fill("Store", SHORT);
  await field.press("Tab");
  await expect
    .poll(async () => {
      const file = await fileOf(scene);
      const save = file.design?.document.nodes.find((node) => node.id === "save");
      return save?.children === "Store" && file.handoff?.revision === file.revision;
    }, SHORT)
    .toBe(true);
});

test("an agent's edit is drawn, said, and written back with its revision's diagnostics", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  const { text, revision } = await agentFile(EDITED);
  const begun = Date.now();
  await scene.writeFolder(FILE, text);
  await expect.poll(() => scene.designText(), { timeout: 5000, intervals: [25] }).toContain("Send");
  const drawn = Date.now();
  await expect(scene.status).toHaveText(
    `${FILE} changed in the folder: loaded it. Undo goes back.`,
  );
  await expect
    .poll(async () => (await fileOf(scene)).handoff?.revision, { timeout: 5000, intervals: [25] })
    .toBe(revision);
  const written = Date.now();
  const file = await fileOf(scene);
  expect(file.revision).toBe(revision);
  expect(file.handoff?.diagnostics?.map((each) => `${each.code} ${each.nodeId}`)).toEqual([
    "WUI103 close",
  ]);
  expect(await syncLine(scene).textContent()).toBe(`Synced to ${FILE}`);
  test.info().annotations.push({
    type: "timing",
    description: `file changed → drawn ${drawn - begun} ms → written back with diagnostics ${written - begun} ms`,
  });
  // One step: Undo puts the design back as it was.
  await scene.undo();
  await expect.poll(() => scene.designText(), SHORT).not.toContain("Send");
});

test("a file that does not read leaves the design as it is and says why; once it reads, syncing goes on", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  const shown = await scene.designText();
  await scene.writeFolder(FILE, '{ "format": "weiui-composer", "version": 1, "name": ');
  await expect(syncLine(scene)).toHaveText(`${FILE} does not read: not synced`, SHORT);
  await expect(scene.page.locator(".wc-file-refused")).toBeVisible(SHORT);
  await expect(scene.status).toContainText("does not read", SHORT);
  expect(await scene.designText()).toBe(shown);
  // Not written over meanwhile.
  await scene.page.waitForTimeout(1500);
  expect(await scene.folderText(FILE)).toContain('"name": ');
  const { text } = await agentFile(EDITED);
  await scene.writeFolder(FILE, text);
  await expect(syncLine(scene)).toHaveText(`Synced to ${FILE}`, SHORT);
  await expect.poll(() => scene.designText(), SHORT).toContain("Send");
  await expect(scene.page.locator(".wc-file-refused")).toHaveCount(0);
});

test("once stopped, a change no longer goes to the file; a deleted file stops it", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  await expect.poll(async () => (await fileOf(scene)).handoff !== undefined, SHORT).toBe(true);
  await scene.menu("Stop syncing to the folder");
  await expect(syncLine(scene)).toHaveText("Sync stopped: you stopped it", SHORT);
  const kept = await scene.folderText(FILE);
  await scene.select("save");
  const field = scene.page.locator("#wc-content");
  await field.fill("Store", SHORT);
  await field.press("Tab");
  await scene.page.waitForTimeout(2500);
  expect(await scene.folderText(FILE)).toBe(kept);

  // Again, on a folder without the file; then the agent deletes it.
  await scene.removeFolderFile(FILE);
  await startSync(scene);
  await expect.poll(() => scene.folderText(FILE), SHORT).not.toBeNull();
  await scene.removeFolderFile(FILE);
  await expect(syncLine(scene)).toHaveText("Sync stopped: the file was deleted", SHORT);
  await expect(scene.status).toHaveText(`Stopped syncing to ${FILE}: the file was deleted.`, SHORT);
});

test("a file with another design at the start asks which to keep; opening another design stops syncing", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  const { text, revision } = await agentFile(EDITED);
  await scene.writeFolder(FILE, text);
  await scene.menu(START);
  const dialog = scene.page.getByRole("dialog");
  await expect(dialog).toContainText(`${FILE} holds another version`, SHORT);
  await dialog.getByRole("button", { name: "Use the file's version", exact: true }).click(SHORT);
  await expect(dialog).toHaveCount(0, SHORT);
  await expect.poll(() => scene.designText(), SHORT).toContain("Send");
  await expect(syncLine(scene)).toHaveText(`Synced to ${FILE}`, SHORT);
  await expect.poll(async () => (await fileOf(scene)).handoff?.revision, SHORT).toBe(revision);

  await scene.menu("New blank design");
  await expect(scene.status).toHaveText(
    `New design “Untitled” Stopped syncing to ${FILE}: another design was opened.`,
    SHORT,
  );
  // The stop was said with what opened the new design; nothing of it stays on that one.
  await expect(syncLine(scene)).toHaveCount(0, SHORT);
  // The design the file holds is not written over by the new one.
  await scene.page.waitForTimeout(1500);
  expect((await fileOf(scene)).revision).toBe(revision);
});

test("an agent that changes only the design's name: the workbench takes it, and Undo gives it back", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  await expect(scene.nameField).toHaveValue("Untitled", SHORT);
  const shown = await scene.designText();
  // The same document, so the same revision: only the name is the agent's.
  const { text, revision } = await agentFile(SYNCED, "Renamed by the agent");
  await scene.writeFolder(FILE, text);
  await expect(scene.nameField).toHaveValue("Renamed by the agent", SHORT);
  await expect(scene.status).toHaveText(
    `${FILE} changed in the folder: loaded it. Undo goes back.`,
    SHORT,
  );
  expect(await scene.designText()).toBe(shown);
  // Written back under the agent's name, with this revision's diagnostics.
  await expect
    .poll(async () => {
      const file = await fileOf(scene);
      return `${file.design?.name} ${file.handoff?.revision}`;
    }, SHORT)
    .toBe(`Renamed by the agent ${revision}`);
  expect(await syncLine(scene).textContent()).toBe(`Synced to ${FILE}`);

  // One step that Undo takes back, name and all (the document is the same, so no layer changes).
  const undo = scene.bar.getByRole("button", { name: "Undo", exact: true });
  await undo.click(SHORT);
  await expect(scene.nameField).toHaveValue("Untitled", SHORT);
  // The person's undo is a change here: it goes to the file.
  await expect.poll(async () => (await fileOf(scene)).design?.name, SHORT).toBe("Untitled");
  await scene.bar.getByRole("button", { name: "Redo", exact: true }).click(SHORT);
  await expect(scene.nameField).toHaveValue("Renamed by the agent", SHORT);
});

test("switching designs while syncing says the stop in the announcement; no stopped line stays", async ({
  scene,
}) => {
  if (!(await openSynced(scene))) return;
  await startSync(scene);
  await scene.menu("New from template: Settings");
  await expect(scene.status).toContainText(
    `Stopped syncing to ${FILE}: another design was opened.`,
    SHORT,
  );
  await expect(syncLine(scene)).toHaveCount(0, SHORT);

  // A stop for any other reason stays with the design it is about…
  await scene.menu(START);
  await expect(syncLine(scene)).toHaveText(/^Synced to .+\.json$/, SHORT);
  await scene.menu("Stop syncing to the folder");
  await expect(syncLine(scene)).toHaveText("Sync stopped: you stopped it", SHORT);
  // …until another design opens.
  await scene.menu("New blank design");
  await expect(scene.nameField).toHaveValue("Untitled", SHORT);
  await expect(syncLine(scene)).toHaveCount(0, SHORT);
});
