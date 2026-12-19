import type { Locator } from "@playwright/test";
import { type Design, expect, type Scene, SHORT, test, VIEWPORT } from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The design's accessibility diagnostics (Diagnostics.tsx): what Core's `inspect` finds on the
 * canvas, on the node's layer row, on the canvas, in its properties panel and in the list of them
 * all; handed to an agent with the design; never moving the canvas. And the workbench itself, built
 * of WeiUI components, has none of its own.
 */

/** A button that holds only an icon's place, with no name, and an input with no label. */
const FLAWED: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["close", "email", "save"] },
    {
      id: "close",
      component: "Button",
      props: { iconOnly: true, variant: "ghost" },
      layout: { align: "start" },
    },
    { id: "email", component: "Input", props: { placeholder: "Email" } },
    { id: "save", component: "Button", children: "Save" },
  ],
};

/** Every problem the entry's list shows, as `code node`. */
async function listed(scene: Scene): Promise<string[]> {
  return scene.diagnosticsList
    .locator("[data-diagnostic]")
    .evaluateAll((items) =>
      items.map(
        (item) => `${item.getAttribute("data-diagnostic")} ${item.getAttribute("data-node")}`,
      ),
    );
}

/**
 * Presses `control` where it is drawn, as a pointer does: not `locator.click`, which first scrolls
 * its target into view, and a popover closes when the page scrolls outside it (as in
 * composer-layout.spec.ts).
 */
async function press(scene: Scene, control: Locator) {
  await expect(control).toBeVisible(SHORT);
  const box = await control.boundingBox(SHORT);
  if (!box) throw new Error(`${control} has no box`);
  await scene.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/**
 * Scrolls the page to its top and returns once the page has said so. An instant scroll moves the
 * page at once, but its `scroll` event comes on a later frame — late in a busy WebKit — and a
 * popover opened before that event closes on it, as on any scroll outside it. Reading `scrollY`
 * does not wait for the event; this does.
 */
async function toTop(scene: Scene) {
  await scene.page.evaluate(
    () =>
      new Promise<void>((done) => {
        if (window.scrollY === 0) return done();
        window.addEventListener("scroll", () => done(), { once: true });
        window.scrollTo({ top: 0, behavior: "instant" });
      }),
  );
}

/** Opens the list from the entry, the page at its top (the bar is above the framed workbench). */
async function openList(scene: Scene) {
  await toTop(scene);
  await press(scene, scene.diagnostics);
  await expect(scene.diagnosticsList).toBeVisible(SHORT);
}

/** Writes `text` into the selected node's text field and leaves it, which commits it. */
async function writeText(scene: Scene, text: string) {
  const field = scene.page.locator("#wc-content");
  await field.fill(text, SHORT);
  await scene.changes(() => field.press("Tab"));
}

test("each problem shows on its layer, on the canvas, in its panel and in the list; a name takes one away, undo brings it back", async ({
  scene,
}) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);

  // The layer rows: a sign and a number, and the count in the row's name.
  for (const id of ["close", "email"]) {
    await expect(scene.layer(id).locator(".wc-layer-issues")).toHaveAttribute("data-issues", "1");
    await expect(scene.layer(id)).toContainText("1 accessibility issue");
  }
  await expect(scene.layer("save").locator(".wc-layer-issues")).toHaveCount(0);
  // The canvas: a mark on the node.
  await expect(scene.page.locator('[data-flagged="close"]')).toHaveText("⚠ 1");
  await expect(scene.page.locator('[data-flagged="email"]')).toHaveText("⚠ 1");
  await expect(scene.page.locator('[data-flagged="save"]')).toHaveCount(0);
  // The properties panel: the code, what it means, how to fix it, its docs.
  const panel = scene.page.locator(".wc-node-diagnostics");
  await scene.select("close");
  await expect(panel.locator('[data-diagnostic="WUI103"]')).toBeVisible(SHORT);
  await expect(panel.getByRole("link", { name: /WUI103 docs/ })).toHaveAttribute(
    "href",
    "/docs/diagnostics#wui103",
  );
  await scene.select("email");
  await expect(panel.locator('[data-diagnostic="WUI104"]')).toBeVisible(SHORT);
  await expect(panel.locator('[data-diagnostic="WUI103"]')).toHaveCount(0);
  await scene.select("save");
  await expect(panel).toHaveCount(0);
  // The list of them all, in the layers' order; opened and closed by keyboard, focus back on the
  // entry (a click does not focus a button in WebKit, so there is nothing to go back to there).
  // The page at its top first: focus would scroll it there, and a scroll closes a popover.
  await toTop(scene);
  await scene.diagnostics.focus(SHORT);
  await scene.page.keyboard.press("Enter");
  await expect(scene.diagnosticsList).toBeVisible(SHORT);
  expect(await listed(scene)).toEqual(["WUI103 close", "WUI104 email"]);
  await scene.page.keyboard.press("Escape");
  await expect(scene.diagnosticsList).toHaveCount(0, SHORT);
  await expect(scene.diagnostics).toBeFocused(SHORT);

  // The button gets a name: its problem goes, everywhere.
  await scene.frame();
  await scene.select("close");
  await writeText(scene, "Close");
  await expect(scene.diagnostics).toHaveAccessibleName("1 accessibility issue", SHORT);
  await expect(scene.page.locator('[data-flagged="close"]')).toHaveCount(0);
  await expect(scene.layer("close").locator(".wc-layer-issues")).toHaveCount(0);
  await expect(panel).toHaveCount(0);
  await expect(scene.page.locator("[data-diagnostics-said]")).toHaveText("1 accessibility issue");

  // Undone, it is back.
  await scene.stage.focus(SHORT);
  await scene.changes(() => scene.page.keyboard.press("ControlOrMeta+z"));
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await expect(scene.page.locator('[data-flagged="close"]')).toHaveText("⚠ 1", SHORT);
  await expect(scene.layer("close").locator(".wc-layer-issues")).toHaveAttribute(
    "data-issues",
    "1",
  );
});

test("right after an edit the list is not empty, and no mark goes while the change is checked again", async ({
  scene,
}) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await expect(scene.page.locator(".wc-diagnostics")).not.toHaveAttribute("aria-busy", /./, SHORT);
  await scene.select("save");
  await scene.watchDiagnostics(["close", "email"]);
  // The check waits for an idle moment; held back, the change stays "being checked" until the
  // list has been read, however fast the browser is.
  await scene.holdIdle();
  // An edit that changes no problem (the save button's text): a new revision to check.
  const field = scene.page.locator("#wc-content");
  await field.fill("Save it", SHORT);
  await field.press("Tab");
  const busy = scene.page.locator(".wc-diagnostics");
  await expect(busy).toHaveAttribute("aria-busy", "true", SHORT);
  // The list at once, by keyboard, the page at its top first (as in the first test).
  await toTop(scene);
  await scene.diagnostics.focus(SHORT);
  await scene.page.keyboard.press("Enter");
  await expect(scene.diagnosticsList).toBeVisible(SHORT);
  expect(
    await listed(scene),
    JSON.stringify((await scene.diagnosticsFrames()).map((f) => [f.busy, f.listed, f.scrollY])),
  ).toEqual(["WUI103 close", "WUI104 email"]);
  await expect(busy).toHaveAttribute("aria-busy", "true");
  // The new result comes, and replaces the last one with the same.
  await scene.releaseIdle();
  await expect(busy).not.toHaveAttribute("aria-busy", /./, SHORT);
  expect(
    await listed(scene),
    JSON.stringify((await scene.diagnosticsFrames()).map((f) => [f.busy, f.listed, f.scrollY])),
  ).toEqual(["WUI103 close", "WUI104 email"]);
  // Recorded until a frame after the check.
  await expect.poll(async () => (await scene.diagnosticsFrames()).at(-1)?.busy, SHORT).toBe(false);
  const frames = await scene.diagnosticsFrames();
  // The list was open while the change was being checked, and held both problems then.
  expect(frames.some((frame) => frame.busy && frame.listed === 2)).toBe(true);
  // In every frame, checking or not: the count, both marks, both layer numbers; the list, when
  // open, never empty.
  for (const [index, frame] of frames.entries())
    expect(
      { count: frame.count, marks: frame.marks, layers: frame.layers, listed: frame.listed ?? 2 },
      `frame ${index} of ${frames.length} (${frame.busy ? "checking" : "checked"})`,
    ).toEqual({ count: "2", marks: ["⚠ 1", "⚠ 1"], layers: ["1", "1"], listed: 2 });
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues");
  await scene.page.keyboard.press("Escape");
  await expect(scene.diagnosticsList).toHaveCount(0, SHORT);
});

test("a folded branch says how many problems are inside it", async ({ scene }) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await expect(scene.layer("root").locator("[data-inside]")).toHaveCount(0);
  await scene.layer("root").locator(".wc-twisty").click(SHORT);
  await expect(scene.layer("root").locator("[data-inside]")).toHaveAttribute("data-inside", "2");
  await expect(scene.layer("root")).toContainText("2 accessibility issues inside");
});

test("a problem in the list selects its node", async ({ scene }) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await openList(scene);
  await press(scene, scene.diagnosticsList.locator('[data-node="email"]'));
  await expect(scene.diagnosticsList).toHaveCount(0, SHORT);
  await expect(scene.page.locator('[data-layer-item="email"]')).toHaveAttribute(
    "aria-selected",
    "true",
    SHORT,
  );
  await expect(scene.selection).toHaveAttribute("data-selected", "email", SHORT);
});

test("Go to the field puts focus on the field that fixes the problem", async ({ scene }) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await scene.select("email");
  await scene.page.locator('[data-fill="wc-field-label"]').click(SHORT);
  await expect(scene.page.locator("#wc-field-label")).toBeFocused(SHORT);
  await scene.select("close");
  await scene.page.locator('[data-fill="wc-content"]').click(SHORT);
  await expect(scene.page.locator("#wc-content")).toBeFocused(SHORT);
});

test("Copy for agent carries the diagnostics of the revision it copies", async ({ scene }) => {
  await scene.openCopy(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await scene.catchClipboard();
  await scene.menu("Copy for agent");
  const text = await scene.copied();
  const revision = text.match(/revision ([0-9a-f]{16})\b/)?.[1];
  expect(revision, "the revision in the note").toBeDefined();
  const line = text.split("\n").find((each) => each.startsWith('{"revision"'));
  expect(line, "the diagnostics' line").toBeDefined();
  const handed = JSON.parse(line as string) as {
    revision: string;
    diagnostics: { code: string; nodeId: string; component: string; part: string; docs: string }[];
  };
  expect(handed.revision).toBe(revision);
  expect(handed.diagnostics.map((each) => `${each.code} ${each.nodeId} ${each.component}`)).toEqual(
    ["WUI103 close Button", "WUI104 email Input"],
  );
  expect(handed.diagnostics[0]?.docs).toBe("/docs/diagnostics#wui103");
  // The link is still the last thing, and still opens the design.
  expect(text.trimEnd()).toMatch(/\/composer#design=\S+$/);
});

test("the canvas stays put as problems come and go", async ({ scene }) => {
  await scene.open(FLAWED);
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await scene.select("email");
  const start = await scene.boardPlace();
  await scene.watchBoard();
  const still = async (what: string) => {
    await scene.settled();
    const now = await scene.boardPlace();
    expect(Math.abs(now.top - start.top), `${what}: the board's top`).toBeLessThanOrEqual(1);
    expect(Math.abs(now.scrollY - start.scrollY), `${what}: the page's scroll`).toBeLessThanOrEqual(
      1,
    );
  };
  // Gone: the input gets its label.
  const label = scene.page.locator("#wc-field-label");
  await label.fill("Email", SHORT);
  await scene.changes(() => label.press("Enter"));
  await expect(scene.diagnostics).toHaveAccessibleName("1 accessibility issue", SHORT);
  await expect(scene.page.locator(".wc-node-diagnostics")).toHaveCount(0, SHORT);
  await still("a problem gone");
  // Back: undone by key (the bar's Undo is above the framed workbench; a click would scroll).
  await scene.stage.focus(SHORT);
  await scene.changes(() => scene.page.keyboard.press("ControlOrMeta+z"));
  await expect(scene.diagnostics).toHaveAccessibleName("2 accessibility issues", SHORT);
  await expect(scene.page.locator(".wc-node-diagnostics")).toBeVisible(SHORT);
  await still("a problem back");
  const spread = await scene.boardSpread();
  expect(spread.frames).toBeGreaterThan(0);
  expect(spread.top, "the board's top over every frame").toBeLessThanOrEqual(1);
  expect(spread.scrollY, "the page's scroll over every frame").toBeLessThanOrEqual(1);
});

test.describe("the workbench itself", () => {
  /** Core's problems on the page that no design node holds: the workbench's own. */
  const own = async (scene: Scene) => (await scene.inspect()).filter((each) => each.node === null);

  test("has no problem of its own: blank, a template, the alignment panel, the design menu", async ({
    scene,
  }) => {
    const { catalog, templateDocument } = await import("@weiui/composer-engine");
    await scene.start();
    await scene.menu("New blank design");
    await expect(scene.diagnostics).toHaveAccessibleName("No accessibility issues", SHORT);
    expect(await own(scene), "blank").toEqual([]);

    const login = JSON.parse(JSON.stringify(templateDocument("login", "en"))) as Design;
    await scene.open(login);
    await expect(scene.diagnostics).not.toHaveAccessibleName("Checking accessibility", SHORT);
    expect(await own(scene), "the Sign in template").toEqual([]);
    // The template's own problems are the design's: listed by the workbench as Core finds them.
    const designs = (await scene.inspect()).filter((each) => each.node !== null);
    await expect(scene.diagnostics).toHaveAttribute("data-count", String(designs.length), SHORT);

    const container = login.nodes.find(
      (node) => (Reflect.get(catalog, node.component) as { flow?: unknown })?.flow !== undefined,
    );
    if (!container) throw new Error("The Sign in template has no container");
    await scene.select(container.id);
    await toTop(scene);
    await press(scene, scene.page.locator("#wc-bar-align"));
    await expect(scene.page.locator(".wc-align-pop")).toBeVisible(SHORT);
    expect(await own(scene), "the alignment panel open").toEqual([]);
    await scene.page.keyboard.press("Escape");
    await expect(scene.page.locator(".wc-align-pop")).toHaveCount(0, SHORT);

    await press(scene, scene.page.locator('.wc-docbar button[aria-haspopup="menu"]'));
    await expect(scene.page.getByRole("menu")).toBeVisible(SHORT);
    expect(await own(scene), "the design menu open").toEqual([]);
    await scene.page.keyboard.press("Escape");

    await openList(scene);
    expect(await own(scene), "the diagnostics list open").toEqual([]);
  });
});
