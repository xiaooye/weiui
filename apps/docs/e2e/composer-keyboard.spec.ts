import {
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

const DOC: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["title", "row", "panel"] },
    { id: "title", component: "Heading", children: "Weekly digest" },
    { id: "row", component: "Stack", props: { direction: "row", gap: 4 }, children: ["a", "b"] },
    { id: "a", component: "Button", children: "Alpha" },
    { id: "b", component: "Button", children: "Beta" },
    { id: "panel", component: "Stack", props: { gap: 2 }, children: ["p1"] },
    { id: "p1", component: "Text", children: "Inside the panel" },
  ],
};

/** Into the canvas by Tab, from the design-width field before it. */
async function enterCanvas(scene: Scene) {
  await scene.tabTo(scene.page.getByLabel("Width in pixels", { exact: true }), scene.stage);
}

/** Presses `key` on the focused canvas and checks what is selected and that focus stays shown. */
async function press(scene: Scene, key: string, selected: string) {
  await scene.page.keyboard.press(key);
  await expect(scene.selection).toHaveAttribute("data-selected", selected, SHORT);
  await expect(scene.stage).toBeFocused(SHORT);
  expect(await scene.focusShown()).toBe("shown");
}

test.beforeEach(async ({ scene }) => {
  await scene.open(DOC);
});

test("arrows walk the tree on the canvas, focus staying there and shown", async ({ scene }) => {
  await scene.select("root");
  await enterCanvas(scene);
  expect(await scene.focusShown()).toBe("shown");
  await press(scene, "ArrowRight", "title");
  await press(scene, "ArrowDown", "row");
  await press(scene, "ArrowRight", "a");
  await press(scene, "ArrowDown", "b");
  await press(scene, "ArrowUp", "a");
  await press(scene, "ArrowLeft", "row");
  await press(scene, "ArrowDown", "panel");
  // Past the last sibling nothing changes.
  await press(scene, "ArrowDown", "panel");
});

test("Alt + arrows move a node out of, along and into containers", async ({ scene, page }) => {
  await scene.select("b");
  await enterCanvas(scene);
  const move = async (key: string) => {
    await scene.changes(() => page.keyboard.press(key));
    await expect(scene.stage).toBeFocused(SHORT);
    expect(await scene.focusShown()).toBe("shown");
    await expect(scene.selection).toHaveAttribute("data-selected", "b", SHORT);
  };
  // Out to the parent: just after the row.
  await move("Alt+ArrowLeft");
  expect(await scene.treeChildren("root")).toEqual(["title", "row", "b", "panel"]);
  // Along: before the row.
  await move("Alt+ArrowUp");
  expect(await scene.treeChildren("root")).toEqual(["title", "b", "row", "panel"]);
  // Into the container before it: the end of the row.
  await move("Alt+ArrowDown");
  await move("Alt+ArrowRight");
  expect(await scene.treeChildren("row")).toEqual(["a", "b"]);
  // Out again, and into the container after it.
  await move("Alt+ArrowLeft");
  await move("Alt+Shift+ArrowRight");
  const doc = await scene.read();
  expect(childrenOf(doc, "panel")).toContain("b");
  expect(childrenOf(doc, "row")).toEqual(["a"]);
  expect(childrenOf(doc, "root")).toEqual(["title", "row", "panel"]);
});

test("a move that cannot happen is said, the document unchanged", async ({ scene, page }) => {
  await scene.select("title");
  await enterCanvas(scene);
  // The first child of the root has nothing before it to move into.
  const before = await scene.fingerprint();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(scene.status).toHaveText(
    "Alt + → needs a container just before this node that takes it.",
    SHORT,
  );
  expect(await scene.fingerprint()).toBe(before);
  await expect(scene.stage).toBeFocused(SHORT);
});

test("F2 edits the text: Enter keeps it, Escape drops it, focus comes back", async ({
  scene,
  page,
}) => {
  await scene.select("a");
  await enterCanvas(scene);
  const editor = page.getByRole("textbox", { name: "Edit the text of Button", exact: true });

  await page.keyboard.press("F2");
  await expect(editor).toBeFocused(SHORT);
  await expect(editor).toHaveValue("Alpha");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Gamma");
  await scene.changes(() => page.keyboard.press("Enter"));
  await expect(editor).toHaveCount(0, SHORT);
  await expect(scene.stage).toBeFocused(SHORT);

  await page.keyboard.press("F2");
  await expect(editor).toBeFocused(SHORT);
  await page.keyboard.type(" and more");
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0, SHORT);
  await expect(scene.stage).toBeFocused(SHORT);
  expect(nodeOf(await scene.read(), "a").children).toBe("Gamma");
});

test("Delete removes the selection; Ctrl + Z undoes, Ctrl + Y and Ctrl + Shift + Z redo", async ({
  scene,
  page,
}) => {
  await scene.select("a");
  await enterCanvas(scene);
  // Shift + ↓ adds the next sibling to the selection.
  await page.keyboard.press("Shift+ArrowDown");
  await expect.poll(() => scene.selected(), SHORT).toEqual(expect.arrayContaining(["a", "b"]));

  await scene.changes(() => page.keyboard.press("Delete"));
  expect(await scene.treeChildren("row")).toEqual([]);
  // Focus is not lost to the page with the nodes it was on.
  await expect(scene.stage).toBeFocused(SHORT);
  expect(await scene.focusShown()).toBe("shown");

  await scene.changes(() => page.keyboard.press("ControlOrMeta+z"));
  expect(await scene.treeChildren("row")).toEqual(["a", "b"]);
  await scene.changes(() => page.keyboard.press("ControlOrMeta+y"));
  expect(await scene.treeChildren("row")).toEqual([]);
  await scene.changes(() => page.keyboard.press("ControlOrMeta+z"));
  expect(await scene.treeChildren("row")).toEqual(["a", "b"]);
  await scene.changes(() => page.keyboard.press("ControlOrMeta+Shift+z"));
  await expect(scene.stage).toBeFocused(SHORT);

  const doc = await scene.read();
  expect(childrenOf(doc, "row")).toEqual([]);
  expect(doc.nodes.map((node) => node.id)).not.toContain("a");
});

test("the command palette runs a command by name", async ({ scene, page }) => {
  await scene.select("title");
  await enterCanvas(scene);
  await page.keyboard.press("ControlOrMeta+k");
  const search = page.getByPlaceholder("Type a command", { exact: true });
  await expect(search).toBeFocused(SHORT);
  await page.keyboard.type("Wrap in row");
  await scene.changes(() => page.keyboard.press("Enter"));
  const doc = await scene.read();
  const [first] = childrenOf(doc, "root");
  expect(nodeOf(doc, first as string)).toMatchObject({
    component: "Stack",
    props: { direction: "row" },
    children: ["title"],
  });
});
