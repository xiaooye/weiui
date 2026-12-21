import {
  childrenOf,
  type Design,
  expect,
  nodeOf,
  parentOf,
  SHORT,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

const DOC: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    {
      id: "root",
      component: "Stack",
      props: { gap: 4 },
      children: ["title", "row", "empty", "bg"],
    },
    { id: "title", component: "Heading", children: "Weekly digest" },
    {
      id: "row",
      component: "Stack",
      props: { direction: "row", gap: 4 },
      children: ["a", "b"],
      // Room inside the row's edge, so a point near a button's edge is not the row's own edge band.
      layout: { padding: 4 },
    },
    { id: "a", component: "Button", children: "Alpha" },
    { id: "b", component: "Button", children: "Beta" },
    { id: "empty", component: "Stack", props: { gap: 4 }, children: [] },
    { id: "bg", component: "ButtonGroup", children: ["x"] },
    { id: "x", component: "Button", children: "Exit" },
  ],
};

/** The ids `after` has that `before` had not. */
const added = (before: Design, after: Design) =>
  after.nodes.filter((node) => !before.nodes.some((old) => old.id === node.id)).map((n) => n.id);

test.beforeEach(async ({ scene }) => {
  await scene.open(DOC);
});

test("a palette entry clicked adds its component into the selected container", async ({
  scene,
  page,
}) => {
  await scene.select("empty");
  await scene.changes(() =>
    page.getByRole("button", { name: "Add Badge", exact: true }).first().click(SHORT),
  );
  const doc = await scene.read();
  const [badge] = added(DOC, doc);
  expect(badge).toBeDefined();
  expect(nodeOf(doc, badge as string).component).toBe("Badge");
  expect(childrenOf(doc, "empty")).toEqual([badge]);
});

test("a palette entry dragged between two children lands between them", async ({ scene, page }) => {
  const from = await scene.entry("Badge");
  const a = await scene.box("a");
  const b = await scene.box("b");
  await scene.drag(
    from,
    { x: (a.x + a.width + b.x) / 2, y: a.y + a.height / 2 },
    {
      // Retried: WebKit may draw the last move a moment after it was sent.
      during: () =>
        expect(page.locator(".wc-drop")).toHaveAttribute("data-drop-target", "row", SHORT),
    },
  );
  const doc = await scene.read();
  const [badge] = added(DOC, doc);
  expect(childrenOf(doc, "row")).toEqual(["a", badge, "b"]);
});

test("a node dragged into another container moves there; undo and redo", async ({ scene }) => {
  await scene.drag(await scene.point("a"), await scene.point("empty"));
  let doc = await scene.read();
  expect(childrenOf(doc, "empty")).toEqual(["a"]);
  expect(childrenOf(doc, "row")).toEqual(["b"]);

  await scene.undo();
  doc = await scene.read();
  expect(childrenOf(doc, "row")).toEqual(["a", "b"]);
  expect(childrenOf(doc, "empty")).toEqual([]);

  await scene.redo();
  doc = await scene.read();
  expect(childrenOf(doc, "empty")).toEqual(["a"]);
});

test("a drop on an element's side makes a row in a column, a column in a row", async ({
  scene,
  page,
}) => {
  // The start edge of the title, in the root column: a new row of the badge and the title.
  const title = await scene.box("title");
  await scene.drag(
    await scene.entry("Badge"),
    { x: title.x + 4, y: title.y + title.height / 2 },
    {
      during: () => expect(page.locator(".wc-half")).toHaveAttribute("data-beside", "row", SHORT),
    },
  );
  let doc = await scene.read();
  const made = parentOf(doc, "title") as string;
  expect(made).not.toBe("root");
  expect(nodeOf(doc, made)).toMatchObject({ component: "Stack", props: { direction: "row" } });
  expect(parentOf(doc, made)).toBe("root");
  const [badge] = childrenOf(doc, made);
  expect(childrenOf(doc, made)).toEqual([badge, "title"]);
  expect(nodeOf(doc, badge as string).component).toBe("Badge");

  // The top edge of a button in the row: a new column of the badge and the button.
  const a = await scene.box("a");
  await scene.drag(
    await scene.entry("Badge"),
    { x: a.x + a.width / 2, y: a.y + 3 },
    {
      during: () =>
        expect(page.locator(".wc-half")).toHaveAttribute("data-beside", "column", SHORT),
    },
  );
  doc = await scene.read();
  const column = parentOf(doc, "a") as string;
  expect(parentOf(doc, column)).toBe("row");
  expect(nodeOf(doc, column).component).toBe("Stack");
  expect(nodeOf(doc, column).props?.direction ?? "column").toBe("column");
  expect(childrenOf(doc, column)).toHaveLength(2);
  expect(childrenOf(doc, column)[1]).toBe("a");
  expect(childrenOf(doc, "row")).toEqual([column, "b"]);
});

test("a container that refuses the drop says why and keeps its children", async ({
  scene,
  page,
}) => {
  await scene.drag(await scene.entry("Badge"), await scene.point("x"), {
    during: async () => {
      await expect(scene.status).toContainText(
        "ButtonGroup does not take it: ButtonGroup does not hold Badge.",
        SHORT,
      );
      // The drop goes to the nearest container around it that takes it.
      await expect(page.locator(".wc-drop")).toHaveAttribute("data-drop-target", "root", SHORT);
    },
  });
  const doc = await scene.read();
  expect(childrenOf(doc, "bg")).toEqual(["x"]);
  const [badge] = added(DOC, doc);
  expect(parentOf(doc, badge as string)).toBe("root");
});

test("a selection of siblings wraps in a row, a column or a grid, and unwraps", async ({
  scene,
  page,
}) => {
  await scene.select("a");
  await scene.layer("b").click({ modifiers: ["Shift"], ...SHORT });
  await expect.poll(() => scene.selected(), SHORT).toEqual(expect.arrayContaining(["a", "b"]));

  // By the layout bar's button.
  await scene.changes(() =>
    scene.layoutBar.getByRole("button", { name: /^Wrap in column/ }).click(SHORT),
  );
  let doc = await scene.read();
  const column = parentOf(doc, "a") as string;
  expect(childrenOf(doc, "row")).toEqual([column]);
  expect(childrenOf(doc, column)).toEqual(["a", "b"]);
  expect(nodeOf(doc, column).component).toBe("Stack");
  expect(nodeOf(doc, column).props?.direction ?? "column").toBe("column");

  // By the keyboard, on the wrapper's row in the layer tree: Alt+U unwraps, Alt+G and Alt+R wrap.
  await scene.select(column);
  await scene.changes(() => page.keyboard.press("Alt+KeyU"));
  doc = await scene.read();
  expect(childrenOf(doc, "row")).toEqual(["a", "b"]);

  await scene.select("a");
  await scene.layer("b").click({ modifiers: ["Shift"], ...SHORT });
  await scene.changes(() => page.keyboard.press("Alt+KeyG"));
  doc = await scene.read();
  const grid = parentOf(doc, "a") as string;
  expect(nodeOf(doc, grid).component).toBe("Grid");
  expect(childrenOf(doc, grid)).toEqual(["a", "b"]);
  expect(childrenOf(doc, "row")).toEqual([grid]);

  // The Unwrap button, then Alt+C.
  await scene.select(grid);
  await scene.changes(() => scene.layoutBar.getByRole("button", { name: /^Unwrap/ }).click(SHORT));
  await scene.select("a");
  await scene.layer("b").click({ modifiers: ["Shift"], ...SHORT });
  await scene.changes(() => page.keyboard.press("Alt+KeyC"));
  doc = await scene.read();
  const wrapped = parentOf(doc, "a") as string;
  expect(wrapped).not.toBe("row");
  expect(nodeOf(doc, wrapped).component).toBe("Stack");
  expect(nodeOf(doc, wrapped).props?.direction ?? "column").toBe("column");
  expect(childrenOf(doc, wrapped)).toEqual(["a", "b"]);

  await scene.select("title");
  await scene.changes(() => page.keyboard.press("Alt+KeyR"));
  doc = await scene.read();
  const row = parentOf(doc, "title") as string;
  expect(nodeOf(doc, row)).toMatchObject({ component: "Stack", props: { direction: "row" } });
  expect(childrenOf(doc, "root")[0]).toBe(row);

  await scene.undo();
  doc = await scene.read();
  expect(parentOf(doc, "title")).toBe("root");
});
