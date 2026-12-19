import {
  childrenOf,
  type Design,
  expect,
  nodeOf,
  type Point,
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
    const free = await scene.box("free");
    await scene.drag(await scene.point("pin"), { x: free.x - 120, y: free.y - 120 });
    const layout = layoutOf(await scene.read(), "pin") as { inset?: Record<string, number> };
    expect(layout.inset).toMatchObject({ start: 0, top: 0 });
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

  test("the alignment pad aligns a row's children", async ({ scene }) => {
    await scene.select("row");
    await scene.changes(() =>
      scene.layoutBar.getByRole("button", { name: "Middle center", exact: true }).click(SHORT),
    );
    expect(layoutOf(await scene.read(), "row")).toMatchObject({
      alignItems: "center",
      justify: "center",
    });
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
