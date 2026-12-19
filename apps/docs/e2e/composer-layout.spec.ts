import {
  childrenOf,
  type Design,
  expect,
  nodeOf,
  type Point,
  type Scene,
  SHORT,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/** One spacing unit in pixels, at zoom 100 %. */
const UNIT = 4;

const DOC: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["a", "row", "free"] },
    { id: "a", component: "Button", children: "Alpha", layout: { width: 30, align: "start" } },
    {
      id: "row",
      component: "Stack",
      props: { direction: "row", gap: 4 },
      children: ["b", "c"],
      layout: { padding: 2 },
    },
    { id: "b", component: "Button", children: "Beta" },
    { id: "c", component: "Button", children: "Gamma" },
    {
      id: "free",
      component: "Stack",
      props: { gap: 2 },
      children: ["pin", "sib"],
      layout: { height: 50 },
    },
    {
      id: "pin",
      component: "Button",
      children: "Pinned",
      layout: { position: "absolute", inset: { top: 2, start: 2 } },
    },
    { id: "sib", component: "Button", children: "Sibling" },
  ],
};

const by = (point: Point, x: number, y: number): Point => ({ x: point.x + x, y: point.y + y });
const layoutOf = (doc: Design, id: string) => nodeOf(doc, id).layout ?? {};

/**
 * Presses a control of the alignment popover where it is drawn, as a pointer does. Not
 * `locator.click`: that first scrolls its target into view, and in WebKit under load that moved the
 * page by a pixel (a page scroll with no script behind it, recorded between the click's "scrolling
 * into view" and "element is not visible"); the popover closes on a scroll outside it, by design.
 */
async function press(scene: Scene, name: string) {
  const control = scene.layoutBar.getByRole("button", { name, exact: true });
  await expect(control).toBeVisible(SHORT);
  const box = await control.boundingBox(SHORT);
  if (!box) throw new Error(`${name} has no box`);
  await scene.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.beforeEach(async ({ scene }) => {
  await scene.open(DOC);
});

test.describe("resize handles", () => {
  test("the end handle sets the width in whole units; one undo restores it", async ({ scene }) => {
    await scene.select("a");
    const before = await scene.box("a");
    expect(before.width).toBeCloseTo(30 * UNIT, 0);
    const end = await scene.handleAt("end");
    await scene.drag(end, by(end, 41, 0));
    const doc = await scene.read();
    const width = layoutOf(doc, "a").width;
    expect(Number.isInteger(width)).toBe(true);
    expect(Math.abs((width as number) - 40)).toBeLessThanOrEqual(1);
    expect((await scene.box("a")).width).toBeCloseTo((width as number) * UNIT, 0);

    // The whole drag, however many moves, is one step of history.
    await scene.undo();
    expect(layoutOf(await scene.read(), "a").width).toBe(30);
  });

  test("the bottom handle sets the height", async ({ scene }) => {
    await scene.select("a");
    const before = await scene.box("a");
    const bottom = await scene.handleAt("bottom");
    await scene.drag(bottom, by(bottom, 0, 40));
    const height = layoutOf(await scene.read(), "a").height;
    expect(Number.isInteger(height)).toBe(true);
    expect(Math.abs((height as number) - (before.height + 40) / UNIT)).toBeLessThanOrEqual(1);
    expect(layoutOf(await scene.read(), "a").width).toBe(30);
  });

  test("dragged past the parent's edge, the width fills it", async ({ scene, page }) => {
    await scene.select("a");
    const root = await scene.box("root");
    const end = await scene.handleAt("end");
    const size = page.viewportSize() as { width: number };
    await scene.drag(end, { x: Math.min(size.width - 10, root.x + root.width + 40), y: end.y });
    expect(layoutOf(await scene.read(), "a").width).toBe("fill");
  });

  test("with Alt held, the width is a percentage of the parent", async ({ scene }) => {
    await scene.select("a");
    const root = await scene.box("root");
    const end = await scene.handleAt("end");
    await scene.drag(end, by(end, 80, 0), { hold: "Alt" });
    const width = layoutOf(await scene.read(), "a").width;
    expect(width).toMatch(/^\d+%$/);
    const percent = Number.parseInt(width as string, 10);
    expect(Math.abs(percent - ((30 * UNIT + 80) / root.width) * 100)).toBeLessThanOrEqual(2);
  });

  test("Escape during a drag cancels it", async ({ scene, page }) => {
    await scene.select("a");
    const end = await scene.handleAt("end");
    await scene.drag(end, by(end, 60, 0), {
      change: false,
      during: async () => {
        await expect(page.locator(".wc-readout")).toBeVisible(SHORT);
        await page.keyboard.press("Escape");
      },
    });
    expect((await scene.box("a")).width).toBeCloseTo(30 * UNIT, 0);
    expect(layoutOf(await scene.read(), "a").width).toBe(30);
  });

  test("on a handle, arrows step the size, Home hugs and End fills; focus stays", async ({
    scene,
    page,
  }) => {
    await scene.select("a");
    await scene.handle("end").focus(SHORT);
    await scene.changes(() => page.keyboard.press("ArrowRight"));
    await scene.changes(() => page.keyboard.press("Shift+ArrowRight"));
    await expect(scene.handle("end")).toBeFocused(SHORT);
    expect(layoutOf(await scene.read(), "a").width).toBe(35);

    await scene.select("a");
    await scene.handle("end").focus(SHORT);
    await scene.changes(() => page.keyboard.press("End"));
    await expect(scene.handle("end")).toBeFocused(SHORT);
    expect(layoutOf(await scene.read(), "a").width).toBe("fill");

    await scene.select("a");
    await scene.handle("end").focus(SHORT);
    await scene.changes(() => page.keyboard.press("Home"));
    expect(layoutOf(await scene.read(), "a").width).toBe("hug");
  });
});

test.describe("free placement", () => {
  test("a freely placed node moves by drag in whole units, its order kept", async ({ scene }) => {
    await scene.select("pin");
    const from = await scene.point("pin");
    await scene.drag(from, by(from, 40, 24));
    const doc = await scene.read();
    const layout = layoutOf(doc, "pin") as { position?: string; inset?: Record<string, number> };
    expect(layout.position).toBe("absolute");
    // The pointer passed the threshold by 8 px each way first; the node follows the pointer.
    expect(Math.abs((layout.inset?.start ?? 0) - (2 + 40 / UNIT))).toBeLessThanOrEqual(1);
    expect(Math.abs((layout.inset?.top ?? 0) - (2 + 24 / UNIT))).toBeLessThanOrEqual(1);
    expect(childrenOf(doc, "free")).toEqual(["pin", "sib"]);
  });

  test("Ctrl + arrows nudge a freely placed node one step, with Shift four", async ({
    scene,
    page,
  }) => {
    await scene.select("pin");
    await scene.stage.focus(SHORT);
    await scene.changes(() => page.keyboard.press("Control+ArrowRight"));
    await scene.changes(() => page.keyboard.press("Control+Shift+ArrowDown"));
    await expect(scene.stage).toBeFocused(SHORT);
    expect(layoutOf(await scene.read(), "pin")).toMatchObject({
      position: "absolute",
      inset: { start: 3, top: 6 },
    });
  });

  test("a freely placed node dragged far out stays inside its parent", async ({ scene }) => {
    await scene.select("pin");
    // The drop point comes from the page as it stands before the drag.
    const target = await scene.box("free");
    await scene.drag(await scene.point("pin"), { x: target.x - 120, y: target.y - 120 });
    const layout = layoutOf(await scene.read(), "pin") as { inset?: Record<string, number> };
    expect(layout.inset).toMatchObject({ start: 0, top: 0 });
    // Both boxes are measured now, after `read` has framed the page again: the page's scroll
    // (the locator click in `select` may move it, `read` puts it back) moves both alike, so a box
    // measured before the drag is not comparable with one measured after.
    const free = await scene.box("free");
    const pin = await scene.box("pin");
    expect(pin.x).toBeGreaterThanOrEqual(free.x - 0.5);
    expect(pin.y).toBeGreaterThanOrEqual(free.y - 0.5);
  });

  test("the properties panel switches flow and free placement without moving the node", async ({
    scene,
  }) => {
    const fields = scene.page.locator(".wc-layout-fields");
    // Measured against its parent: the page above the canvas may change height in between.
    const inRow = async () => {
      const [c, row] = [await scene.box("c"), await scene.box("row")];
      return { x: c.x - row.x, y: c.y - row.y };
    };
    await scene.select("c");
    const before = await inRow();
    await scene.changes(() =>
      fields.getByRole("button", { name: "Placed freely", exact: true }).click(SHORT),
    );
    // Where it was, to the whole spacing unit an inset is written in.
    const placed = await inRow();
    expect(Math.abs(placed.x - before.x)).toBeLessThanOrEqual(UNIT / 2);
    expect(Math.abs(placed.y - before.y)).toBeLessThanOrEqual(UNIT / 2);
    expect(layoutOf(await scene.read(), "c")).toMatchObject({ position: "absolute" });

    await scene.select("c");
    await scene.changes(() =>
      fields.getByRole("button", { name: "In flow", exact: true }).click(SHORT),
    );
    const back = await inRow();
    expect(back.x).toBeCloseTo(before.x, 0);
    expect(back.y).toBeCloseTo(before.y, 0);
    const layout = layoutOf(await scene.read(), "c");
    expect(layout).not.toHaveProperty("position");
    expect(layout).not.toHaveProperty("inset");
  });
});

test.describe("layout bar and fields", () => {
  test("a row becomes a column and a grid, its id and children kept; the root too", async ({
    scene,
  }) => {
    const arrange = async (id: string, name: "Row" | "Column" | "Grid") => {
      await scene.select(id);
      await scene.changes(() =>
        scene.layoutBar.getByRole("button", { name, exact: true }).click(SHORT),
      );
    };
    await arrange("row", "Column");
    let doc = await scene.read();
    expect(nodeOf(doc, "row").component).toBe("Stack");
    expect(nodeOf(doc, "row").props?.direction ?? "column").toBe("column");
    expect(childrenOf(doc, "row")).toEqual(["b", "c"]);

    await arrange("row", "Grid");
    doc = await scene.read();
    expect(nodeOf(doc, "row").component).toBe("Grid");
    expect(childrenOf(doc, "row")).toEqual(["b", "c"]);
    expect(childrenOf(doc, "root")).toEqual(["a", "row", "free"]);

    await arrange("row", "Row");
    doc = await scene.read();
    expect(nodeOf(doc, "row")).toMatchObject({ component: "Stack", props: { direction: "row" } });

    await arrange("root", "Grid");
    doc = await scene.read();
    expect(doc.root).toBe("root");
    expect(nodeOf(doc, "root").component).toBe("Grid");
    expect(childrenOf(doc, "root")).toEqual(["a", "row", "free"]);
    await scene.undo();
    expect(nodeOf(await scene.read(), "root").component).toBe("Stack");
  });

  test("the alignment pad aligns a row's children", async ({ scene, page }) => {
    await scene.select("row");
    // The pad opens from the bar's button, which names the alignment there is now.
    const trigger = scene.layoutBar.getByRole("button", { name: /^Children's alignment: Not set/ });
    await trigger.click(SHORT);
    await expect(
      page.getByRole("dialog", { name: "Children's alignment and padding" }),
    ).toBeVisible(SHORT);
    await scene.changes(() => press(scene, "Middle center"));
    // The row's own props say it, as an agent writes them; its layout keeps only its own box.
    const doc = await scene.read();
    expect(nodeOf(doc, "row").props).toMatchObject({
      alignItems: "center",
      justifyContent: "center",
    });
    expect(layoutOf(doc, "row")).toEqual({ padding: 2 });
    await expect(
      scene.layoutBar.getByRole("button", { name: /^Children's alignment: Middle center/ }),
    ).toBeVisible(SHORT);
  });

  test("the alignment pad opens and closes by keyboard, focus back on its button", async ({
    scene,
    page,
  }) => {
    await scene.select("row");
    const trigger = scene.layoutBar.getByRole("button", { name: /^Children's alignment/ });
    // Tab from the arrangement's buttons to the alignment's: its focus shows.
    await scene.tabTo(scene.layoutBar.getByRole("button", { name: "Row", exact: true }), trigger);
    expect(await scene.focusShown()).toBe("shown");
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: "Children's alignment and padding" });
    await expect(panel).toBeVisible(SHORT);
    // Focus is in the panel, on the pad; an arrow key moves it to the next cell, which shows it.
    const cell = panel.getByRole("button", { name: "Top center", exact: true });
    await scene.pressTo(panel.locator(".wc-pad-cell"), "Tab", 20);
    await scene.pressTo(cell, "ArrowRight", 3);
    expect(await scene.focusShown()).toBe("shown");
    // Measured once the panel has finished opening (it may grow into place as it fades in).
    await panel.evaluate((element) =>
      Promise.all(element.getAnimations({ subtree: true }).map((each) => each.finished)),
    );
    const box = await cell.boundingBox(SHORT);
    expect(box?.width).toBeGreaterThanOrEqual(43.5);
    expect(box?.height).toBeGreaterThanOrEqual(43.5);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0, SHORT);
    await expect(trigger).toBeFocused(SHORT);
  });

  test("a value the engine refuses is explained on its field, the document unchanged", async ({
    scene,
    page,
  }) => {
    await scene.select("a");
    const fields = page.locator(".wc-layout-fields");
    await fields.getByText("Minimum and maximum size", { exact: true }).click(SHORT);
    const input = page.locator("#wc-layout-minWidth");
    await input.fill("999", SHORT);
    await input.press("Enter", SHORT);
    const refusal = page.locator("#wc-layout-minWidth-error");
    await expect(refusal).toBeVisible(SHORT);
    await expect(refusal).toHaveAttribute("role", "alert");
    await expect(refusal).not.toBeEmpty();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    expect(layoutOf(await scene.read(), "a")).not.toHaveProperty("minWidth");
  });
});

/** Every kind of node to choose: a container, a leaf, a grid's child, a freely placed one. */
const KINDS: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["a", "row", "grid", "free"] },
    { id: "a", component: "Button", children: "Alpha" },
    { id: "row", component: "Stack", props: { direction: "row", gap: 4 }, children: ["b", "c"] },
    { id: "b", component: "Button", children: "Beta" },
    { id: "c", component: "Button", children: "Gamma" },
    { id: "grid", component: "Grid", props: { columns: 2 }, children: ["g1", "g2"] },
    { id: "g1", component: "Button", children: "One" },
    { id: "g2", component: "Button", children: "Two" },
    {
      id: "free",
      component: "Stack",
      props: { gap: 2 },
      children: ["pin", "sib"],
      layout: { height: 50 },
    },
    {
      id: "pin",
      component: "Button",
      children: "Pinned",
      layout: { position: "absolute", inset: { top: 2, start: 2 } },
    },
    { id: "sib", component: "Button", children: "Sibling" },
  ],
};

/**
 * The canvas stays where it is on the page while the selection and what the workbench says
 * change: its top edge in page pixels and the page's scroll, within a pixel, at each step and at
 * every frame in between. The page is framed as far down as it goes at 1600 × 1200, so a page
 * that got shorter would show as a scroll the browser had to take back.
 */
test.describe("the canvas stays put", () => {
  const still = async (scene: Scene, start: { top: number; scrollY: number }, what: string) => {
    await scene.settled();
    const now = await scene.boardPlace();
    expect(Math.abs(now.top - start.top), `${what}: the board's top`).toBeLessThanOrEqual(1);
    expect(Math.abs(now.scrollY - start.scrollY), `${what}: the page's scroll`).toBeLessThanOrEqual(
      1,
    );
  };
  const spreadIsFlat = async (scene: Scene) => {
    const spread = await scene.boardSpread();
    expect(spread.frames).toBeGreaterThan(0);
    expect(spread.top, "the board's top over every frame").toBeLessThanOrEqual(1);
    expect(spread.scrollY, "the page's scroll over every frame").toBeLessThanOrEqual(1);
  };

  test("choosing the root, a container, a leaf, a grid's child, a placed node or two", async ({
    scene,
    page,
  }) => {
    await scene.open(KINDS);
    await scene.select("root");
    const start = await scene.boardPlace();
    await scene.watchBoard();
    for (const [what, id] of [
      ["a container", "row"],
      ["a leaf", "a"],
      ["a grid's child", "g1"],
      ["a freely placed node", "pin"],
      ["the grid", "grid"],
      ["the root", "root"],
    ] as const) {
      await scene.select(id);
      await still(scene, start, what);
    }
    await scene.select("b");
    await scene.layer("c").click({ modifiers: ["ControlOrMeta"], ...SHORT });
    await expect.poll(async () => (await scene.selected()).sort(), SHORT).toEqual(["b", "c"]);
    await expect(scene.layoutBar).toContainText("2 selected", SHORT);
    await still(scene, start, "two siblings");
    // Nothing chosen is not a state the workbench reaches: Ctrl on the one chosen keeps it (the
    // bar's line for it is in the unit tests).
    await scene.select("a");
    await scene.layer("a").click({ modifiers: ["ControlOrMeta"], ...SHORT });
    await expect.poll(() => scene.selected(), SHORT).toEqual(["a"]);
    await still(scene, start, "the one chosen, chosen again with Ctrl");
    await scene.select("row");
    await still(scene, start, "a container again");
    await spreadIsFlat(scene);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      VIEWPORT.width,
    );
  });

  test("hovering, dragging and the status line leave the canvas where it is", async ({
    scene,
    page,
  }) => {
    await scene.select("row");
    const start = await scene.boardPlace();
    await scene.watchBoard();
    const over = await scene.point("b");
    await page.mouse.move(over.x, over.y, { steps: 4 });
    await still(scene, start, "a node hovered");
    const from = await scene.point("b");
    await scene.drag(from, await scene.point("c", { inline: 0.8 }), {
      change: false,
      during: () => page.keyboard.press("Escape"),
    });
    await still(scene, start, "a drag, cancelled");
    // Undo and redo each say what they did in the status line.
    await scene.select("row");
    await scene.changes(() =>
      scene.layoutBar.getByRole("button", { name: "Column", exact: true }).click(SHORT),
    );
    // By key: the bar's Undo button is above the framed workbench, and clicking it would scroll.
    await scene.stage.focus(SHORT);
    await scene.changes(() => page.keyboard.press("ControlOrMeta+z"));
    await expect(scene.status).not.toBeEmpty(SHORT);
    await still(scene, start, "the status line");
    await spreadIsFlat(scene);
  });

  test("saving on its own and a refused file leave the canvas where it is", async ({
    scene,
    page,
  }) => {
    // A design of this browser's own, which saves itself as it is edited.
    await scene.start();
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    const start = await scene.boardPlace();
    await scene.watchBoard();
    const button = await scene.entry("Button");
    await scene.changes(() => page.mouse.click(button.x, button.y));
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    await still(scene, start, "saved on its own");

    await page.locator('.wc-docbar input[type="file"]').setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{"),
    });
    const refused = page.locator(".wc-refused[role=alert]");
    await expect(refused).toBeVisible(SHORT);
    await still(scene, start, "a file refused");
    // It is held in view, at the viewport's bottom: closed where it is, nothing scrolled to it.
    await expect(refused).toBeInViewport(SHORT);
    await refused.getByRole("button").click(SHORT);
    await expect(refused).toHaveCount(0, SHORT);
    await still(scene, start, "the refusal closed");
    await spreadIsFlat(scene);
  });
});

/** A row drawn in reverse and a column drawn in reverse, and a button to drag into them. */
const REVERSED: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["src", "rev", "col"] },
    { id: "src", component: "Button", children: "Source" },
    {
      id: "rev",
      component: "Stack",
      props: { direction: "row-reverse", gap: 4 },
      children: ["p", "q", "r"],
      layout: { padding: 4 },
    },
    { id: "p", component: "Button", children: "Papa" },
    { id: "q", component: "Button", children: "Quebec" },
    { id: "r", component: "Button", children: "Romeo" },
    {
      id: "col",
      component: "Stack",
      props: { direction: "column-reverse", gap: 4 },
      children: ["s", "t"],
      layout: { padding: 4 },
    },
    { id: "s", component: "Button", children: "Sierra" },
    { id: "t", component: "Button", children: "Tango" },
  ],
};

test.describe("reversed containers", () => {
  /** The children of `id` as the canvas draws them: from the inline start, or from the top. */
  const drawn = async (scene: Scene, ids: readonly string[], axis: "x" | "y") => {
    const boxes = await Promise.all(ids.map(async (id) => ({ id, box: await scene.box(id) })));
    return boxes.sort((a, b) => a.box[axis] - b.box[axis]).map((each) => each.id);
  };

  test("the pad's cells are where the children are drawn in a reversed row", async ({
    scene,
    page,
  }) => {
    await scene.open(REVERSED);
    await scene.select("rev");
    const pick = async (cell: string) => {
      const trigger = scene.layoutBar.getByRole("button", { name: /^Children's alignment/ });
      if (!(await page.getByRole("dialog", { name: "Children's alignment and padding" }).count()))
        await trigger.click(SHORT);
      await scene.changes(() => press(scene, cell));
    };
    // Unset, a reversed row packs its children at its end (the right); the start cell, at the left.
    await pick("Middle start");
    const row = await scene.box("rev");
    let left = await scene.box("r");
    let right = await scene.box("p");
    expect(left.x - row.x, "the first drawn child is at the row's start").toBeLessThan(40);
    expect(row.x + row.width - (right.x + right.width)).toBeGreaterThan(100);
    await pick("Middle end");
    left = await scene.box("r");
    right = await scene.box("p");
    expect(row.x + row.width - (right.x + right.width), "the last at its end").toBeLessThan(40);
    expect(left.x - row.x).toBeGreaterThan(100);
    expect(nodeOf(await scene.read(), "rev").props).toMatchObject({
      direction: "row-reverse",
      justifyContent: "end",
      alignItems: "center",
    });
  });

  // Where the line is drawn while dragging is where the node is drawn after the drop: the
  // document's order is the drawn order turned around.
  for (const [where, between, expected] of [
    ["between two children", ["r", "q"], ["r", "src", "q", "p"]],
    ["before the first drawn", [undefined, "r"], ["src", "r", "q", "p"]],
    ["after the last drawn", ["p", undefined], ["r", "q", "p", "src"]],
  ] as const) {
    test(`a drop in a reversed row ${where} lands where its line is`, async ({ scene, page }) => {
      await scene.open(REVERSED);
      const [first, second] = between;
      const a = first ? await scene.box(first) : undefined;
      const b = second ? await scene.box(second) : undefined;
      const y = ((a ?? b) as { y: number; height: number }).y + ((a ?? b)?.height ?? 0) / 2;
      const x = a && b ? (a.x + a.width + b.x) / 2 : a ? a.x + a.width * 0.8 : (b?.x ?? 0) + 4;
      let line: { x: number; width: number } | null = null;
      await scene.drag(
        await scene.point("src"),
        { x, y },
        {
          during: async () => {
            await expect(page.locator(".wc-drop")).toHaveAttribute(
              "data-drop-target",
              "rev",
              SHORT,
            );
            // Where the line ends up: it glides from where it was drawn last.
            line = await page.locator(".wc-line").evaluate((element) =>
              Promise.all(element.getAnimations().map((each) => each.finished)).then(() => {
                const box = element.getBoundingClientRect();
                return { x: box.x, width: box.width };
              }),
            );
          },
        },
      );
      const lineAt = line as { x: number; width: number } | null;
      expect(lineAt, "a line was drawn").not.toBeNull();
      const middle = (lineAt?.x ?? 0) + (lineAt?.width ?? 0) / 2;
      // The line was between the neighbours (or at the edge of the only one) it names…
      if (a) expect(middle).toBeGreaterThanOrEqual(a.x + a.width - 2);
      if (b) expect(middle).toBeLessThanOrEqual(b.x + 2);
      // …and the node is drawn there, the document holding it in the reversed order.
      const doc = await scene.read();
      expect(await drawn(scene, childrenOf(doc, "rev"), "x")).toEqual(expected);
      expect(childrenOf(doc, "rev")).toEqual([...expected].reverse());
    });
  }

  test("a drop between two children of a reversed column lands between them", async ({
    scene,
    page,
  }) => {
    await scene.open(REVERSED);
    // Tango is drawn above Sierra.
    const top = await scene.box("t");
    const bottom = await scene.box("s");
    await scene.drag(
      await scene.point("src"),
      { x: top.x + top.width / 2, y: (top.y + top.height + bottom.y) / 2 },
      {
        during: () =>
          expect(page.locator(".wc-drop")).toHaveAttribute("data-drop-target", "col", SHORT),
      },
    );
    const doc = await scene.read();
    expect(await drawn(scene, childrenOf(doc, "col"), "y")).toEqual(["t", "src", "s"]);
    expect(childrenOf(doc, "col")).toEqual(["s", "src", "t"]);
  });
});

/** A column of buttons taller than the canvas's view. */
const TALL: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    {
      id: "root",
      component: "Stack",
      props: { gap: 4 },
      children: Array.from({ length: 16 }, (_, i) => `n${i}`),
    },
    ...Array.from({ length: 16 }, (_, i) => ({
      id: `n${i}`,
      component: "Button",
      children: `Item ${i}`,
      layout: { height: 25 },
    })),
  ],
};

test.describe("choosing a node from the layers scrolls the canvas, not the page", () => {
  /** How far the board is scrolled, and whether `id`'s box is inside its view. */
  const boardView = (scene: Scene, id: string) =>
    scene.page.evaluate((node) => {
      const board = document.querySelector(".wc-board") as HTMLElement;
      const element = document.querySelector(`.wc-design [data-genui-node="${node}"]`);
      if (!element) throw new Error(`No node ${node}`);
      const view = board.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return {
        scrollTop: board.scrollTop,
        inView: box.top >= view.top - 1 && box.bottom <= view.top + board.clientHeight + 1,
        scrollY: window.scrollY,
      };
    }, id);

  test("a node below the canvas's view is scrolled into it; the page does not move", async ({
    scene,
  }) => {
    await scene.openTall(TALL);
    await scene.select("n0");
    const before = await boardView(scene, "n15");
    expect(before.inView, "the last item starts out of the canvas's view").toBe(false);
    // The row is brought into the layers panel's view first, so the click itself scrolls nothing.
    await scene.layer("n15").scrollIntoViewIfNeeded(SHORT);
    const start = await scene.boardPlace();
    await scene.watchBoard();
    await scene.select("n15");
    await scene.settled();
    const after = await boardView(scene, "n15");
    expect(after.scrollTop).toBeGreaterThan(before.scrollTop);
    expect(after.inView).toBe(true);
    expect(Math.abs(after.scrollY - start.scrollY)).toBeLessThanOrEqual(1);
    const spread = await scene.boardSpread();
    expect(spread.frames).toBeGreaterThan(0);
    expect(spread.scrollY, "the page's scroll over every frame").toBeLessThanOrEqual(1);
  });

  test("with the page scrolled down, choosing a node leaves the page where it is", async ({
    scene,
    page,
  }) => {
    await scene.openTall(TALL);
    await scene.layer("n3").scrollIntoViewIfNeeded(SHORT);
    await page.evaluate(() => window.scrollBy({ top: 120, behavior: "instant" }));
    await scene.layer("n3").scrollIntoViewIfNeeded(SHORT);
    const start = await scene.boardPlace();
    expect(start.scrollY).toBeGreaterThan(0);
    await scene.watchBoard();
    await scene.select("n3");
    await scene.settled();
    const now = await scene.boardPlace();
    expect(Math.abs(now.scrollY - start.scrollY)).toBeLessThanOrEqual(1);
    const spread = await scene.boardSpread();
    expect(spread.scrollY, "the page's scroll over every frame").toBeLessThanOrEqual(1);
  });
});

test.describe("the alignment popover gives the page back as it closes", () => {
  /** The page's scroll, after two frames (a focus given back moves it within one). */
  const scrollAfterFrames = (scene: Scene) =>
    scene.page.evaluate(
      () =>
        new Promise<number>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.scrollY))),
        ),
    );

  test("closed by a scroll of the page, the page stays where it was scrolled; Esc gives focus back", async ({
    scene,
    page,
  }) => {
    await scene.openTall(TALL);
    await scene.select("root");
    const trigger = scene.layoutBar.getByRole("button", { name: /^Children's alignment/ });
    const panel = page.getByRole("dialog", { name: "Children's alignment and padding" });
    await trigger.click(SHORT);
    await expect(panel).toBeVisible(SHORT);
    const opened = await scrollAfterFrames(scene);
    expect(opened, "the page starts scrolled down").toBeGreaterThanOrEqual(40);

    // The page scrolled halfway back to its top, as a wheel or a scroll bar does: the popover
    // closes on it, and the page stays where that scroll left it — not back at the top, not back
    // where it was when the popover opened.
    const scrolled = await page.evaluate(
      (by) => {
        window.scrollBy({ top: -by, behavior: "instant" });
        return window.scrollY;
      },
      Math.round(opened / 2),
    );
    expect(scrolled).toBeGreaterThan(0);
    expect(scrolled).toBeLessThan(opened);
    await expect(panel).toHaveCount(0, SHORT);
    const after = await scrollAfterFrames(scene);
    test.info().annotations.push({
      type: "scrollY",
      description: `opened ${opened}, scrolled to ${scrolled}, after closing ${after}`,
    });
    expect(
      Math.abs(after - scrolled),
      `scrollY ${opened} → ${scrolled} → ${after}`,
    ).toBeLessThanOrEqual(1);

    // Opened with the pointer (placed by the drawn box, so no auto-scroll moves the page) and
    // closed with Esc: focus is back on the button even where the pointer gives the button no
    // focus (WebKit gives the nearest focusable ancestor), because Core returns focus to the
    // control the last pointer press was on.
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    const box = await trigger.boundingBox(SHORT);
    if (!box) throw new Error("the alignment button has no box");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(panel).toBeVisible(SHORT);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0, SHORT);
    await expect(trigger).toBeFocused(SHORT);

    // Opened again from the button, by keyboard, and closed with Esc: focus is back on the button,
    // the page still in place.
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible(SHORT);
    const before = await scrollAfterFrames(scene);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0, SHORT);
    await expect(trigger).toBeFocused(SHORT);
    expect(Math.abs((await scrollAfterFrames(scene)) - before)).toBeLessThanOrEqual(1);
  });
});
