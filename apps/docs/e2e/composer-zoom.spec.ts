import {
  type Box,
  childrenOf,
  type Design,
  expect,
  nodeOf,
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
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["a", "row", "empty"] },
    { id: "a", component: "Button", children: "Alpha", layout: { width: 30, align: "start" } },
    {
      id: "row",
      component: "Stack",
      props: { direction: "row", gap: 4 },
      children: ["b", "c"],
      layout: { padding: 4 },
    },
    { id: "b", component: "Button", children: "Beta" },
    { id: "c", component: "Button", children: "Gamma" },
    { id: "empty", component: "Stack", props: { gap: 4 }, children: [] },
  ],
};

/** The zoom the bar shows, in percent. */
const zoomOf = async (scene: Scene) =>
  Number(await scene.page.locator(".wc-viewbar [data-zoom]").getAttribute("data-zoom", SHORT));
const zoomButton = (scene: Scene, name: "Zoom in" | "Zoom out") =>
  scene.page.locator(".wc-viewbar").getByRole("button", { name, exact: true });
/** The design's frame as drawn: its width is the design width times the zoom. */
const frame = async (scene: Scene) => {
  await scene.settled();
  return (await scene.page.locator(".wc-frame").boundingBox(SHORT)) as Box;
};

async function zoomTo(scene: Scene, percent: number) {
  const current = await zoomOf(scene);
  const button = zoomButton(scene, percent < current ? "Zoom out" : "Zoom in");
  for (let step = 0; step < 8 && (await zoomOf(scene)) !== percent; step++) {
    const before = await zoomOf(scene);
    await button.click(SHORT);
    await expect.poll(() => zoomOf(scene), SHORT).not.toBe(before);
  }
  expect(await zoomOf(scene)).toBe(percent);
  await scene.frame();
}

test.beforeEach(async ({ scene }) => {
  await scene.open(DOC);
});

test("the zoom buttons, Ctrl + wheel and Ctrl + 0 scale the canvas", async ({ scene, page }) => {
  expect(await zoomOf(scene)).toBe(100);
  // A set width: one that fits the board would be refitted at each zoom.
  await page
    .locator(".wc-viewbar")
    .getByRole("button", { name: "Phone 390", exact: true })
    .click(SHORT);
  await expect.poll(async () => Math.round((await frame(scene)).width), SHORT).toBe(390);
  const full = await frame(scene);

  await zoomTo(scene, 50);
  expect((await frame(scene)).width).toBeCloseTo(full.width / 2, 0);
  await zoomTo(scene, 125);
  expect((await frame(scene)).width).toBeCloseTo(full.width * 1.25, 0);
  await page
    .locator(".wc-viewbar")
    .getByRole("button", { name: "Zoom 125%, press for 100%", exact: true })
    .click(SHORT);
  await expect.poll(() => zoomOf(scene), SHORT).toBe(100);

  // Ctrl + wheel over the board zooms in where the pointer is; the page does not zoom.
  const a = await scene.point("a");
  await page.mouse.move(a.x, a.y);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -200);
  await page.keyboard.up("Control");
  await expect.poll(() => zoomOf(scene), SHORT).toBeGreaterThan(100);
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);

  await scene.stage.focus(SHORT);
  await page.keyboard.press("Control+0");
  await expect.poll(() => zoomOf(scene), SHORT).toBe(100);
});

test("at 50 % a node dragged into a container lands there, the outline on it", async ({
  scene,
}) => {
  // The outline keeps the same screen margin around the node at any zoom, centred on it.
  const margin = async () => {
    await scene.select("b");
    const b = await scene.box("b");
    const outline = (await scene.selection.boundingBox(SHORT)) as Box;
    expect(Math.abs(outline.x + outline.width / 2 - (b.x + b.width / 2))).toBeLessThanOrEqual(1);
    expect(Math.abs(outline.y + outline.height / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(1);
    return { width: outline.width - b.width, height: outline.height - b.height };
  };
  const full = await margin();
  await zoomTo(scene, 50);
  const half = await margin();
  expect(Math.abs(half.width - full.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(half.height - full.height)).toBeLessThanOrEqual(1);

  await scene.drag(await scene.point("b"), await scene.point("empty"));
  const doc = await scene.read();
  expect(childrenOf(doc, "empty")).toEqual(["b"]);
  expect(childrenOf(doc, "row")).toEqual(["c"]);
});

test("at 50 % a palette entry dropped between two children lands between them", async ({
  scene,
  page,
}) => {
  await zoomTo(scene, 50);
  const from = await scene.entry("Badge");
  const b = await scene.box("b");
  const c = await scene.box("c");
  await scene.drag(
    from,
    { x: (b.x + b.width + c.x) / 2, y: b.y + b.height / 2 },
    {
      during: () =>
        expect(page.locator(".wc-drop")).toHaveAttribute("data-drop-target", "row", SHORT),
    },
  );
  const doc = await scene.read();
  const row = childrenOf(doc, "row");
  expect(row).toHaveLength(3);
  expect([row[0], row[2]]).toEqual(["b", "c"]);
  expect(nodeOf(doc, row[1] as string).component).toBe("Badge");
});

test("at 50 % a handle's screen pixels count double", async ({ scene }) => {
  await zoomTo(scene, 50);
  await scene.select("a");
  expect((await scene.box("a")).width).toBeCloseTo(30 * UNIT * 0.5, 0);
  // A node this small on screen keeps its corner handles only.
  const end = await scene.handleAt("bottom-end");
  // 40 screen pixels at 50 % are 80 design pixels: 20 units more.
  await scene.drag(end, { x: end.x + 40, y: end.y });
  const width = nodeOf(await scene.read(), "a").layout?.width as number;
  expect(Number.isInteger(width)).toBe(true);
  expect(Math.abs(width - 50)).toBeLessThanOrEqual(1);
});

test("the design width follows the device buttons, the field and the width handle", async ({
  scene,
  page,
}) => {
  const bar = page.locator(".wc-viewbar");
  const width = (name: string) => bar.getByRole("button", { name, exact: true });

  await width("Phone 390").click(SHORT);
  await expect(width("Phone 390")).toHaveAttribute("aria-pressed", "true", SHORT);
  await expect.poll(async () => Math.round((await frame(scene)).width), SHORT).toBe(390);

  await width("Tablet 820").click(SHORT);
  await expect.poll(async () => Math.round((await frame(scene)).width), SHORT).toBe(820);
  await expect(width("Phone 390")).toHaveAttribute("aria-pressed", "false", SHORT);

  const field = page.getByLabel("Width in pixels", { exact: true });
  await field.fill("500", SHORT);
  await field.press("Enter", SHORT);
  await expect.poll(async () => Math.round((await frame(scene)).width), SHORT).toBe(500);

  // The handle at the canvas's end: arrows step by 10, and at 50 % a drag counts double.
  const handle = page.locator(".wc-resize");
  await handle.focus(SHORT);
  await page.keyboard.press("ArrowRight");
  await expect(handle).toHaveAttribute("aria-label", "Width of the design: Width 510 px", SHORT);
  await zoomTo(scene, 50);
  await scene.frame();
  const grip = (await handle.boundingBox(SHORT)) as Box;
  const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  await scene.drag(from, { x: from.x + 50, y: from.y }, { change: false });
  await expect(handle).toHaveAttribute("aria-label", "Width of the design: Width 610 px", SHORT);
  expect((await frame(scene)).width).toBeCloseTo(610 * 0.5, 0);

  await width("Fit").click(SHORT);
  await expect(width("Fit")).toHaveAttribute("aria-pressed", "true", SHORT);
});
