import { type Design, expect, nodeOf, SHORT, test, VIEWPORT } from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * A prop that holds rows (a table's data and columns, a chart's data) is written as JSON in the
 * properties panel: a multi-line field labelled by the prop's name, with Apply beside it;
 * Ctrl + Enter applies too. Text that is no JSON is refused by the panel, a value the engine
 * refuses with the engine's words; either way the document stays as it was.
 */

const ROWS = [{ name: "Ada", role: "Engineer" }];
const DOC: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["table"] },
    {
      id: "table",
      component: "DataTable",
      props: {
        data: ROWS,
        columns: [
          { accessorKey: "name", header: "Name" },
          { accessorKey: "role", header: "Role" },
        ],
      },
    },
  ],
};

test.beforeEach(async ({ scene }) => {
  await scene.open(DOC);
  await scene.select("table");
});

test("good rows change the document and the canvas, by Apply or Ctrl + Enter; undo takes them back", async ({
  scene,
  page,
}) => {
  const field = page.getByRole("textbox", { name: "data", exact: true });
  await expect(field).toHaveClass(/\bwc-rows\b/);
  expect(JSON.parse(await field.inputValue())).toEqual(ROWS);
  await expect(scene.page.locator(".wc-design")).not.toContainText("Grace");

  const two = [...ROWS, { name: "Grace", role: "Admiral" }];
  await field.fill(JSON.stringify(two));
  await scene.changes(() =>
    page.getByRole("button", { name: "Apply data", exact: true }).click(SHORT),
  );
  await expect(scene.page.locator(".wc-design")).toContainText("Admiral", SHORT);
  expect(nodeOf(await scene.read(), "table").props?.data).toEqual(two);

  // Ctrl + Enter in the field applies as well.
  await scene.select("table");
  const three = [...two, { name: "Alan", role: "Mathematician" }];
  await field.fill(JSON.stringify(three));
  await scene.changes(() => field.press("ControlOrMeta+Enter"));
  await expect(scene.page.locator(".wc-design")).toContainText("Mathematician", SHORT);
  expect(nodeOf(await scene.read(), "table").props?.data).toEqual(three);

  await scene.undo();
  await scene.undo();
  await expect(scene.page.locator(".wc-design")).not.toContainText("Grace");
  expect(nodeOf(await scene.read(), "table").props?.data).toEqual(ROWS);
});

test("text that is no JSON, and rows the engine refuses, are said under the field; the document stays", async ({
  scene,
  page,
}) => {
  const before = await scene.read();
  await scene.select("table");
  const field = page.getByRole("textbox", { name: "data", exact: true });
  const said = page.locator("#wc-field-data-error");

  await field.fill('[{ "name": "Grace", ');
  await field.press("ControlOrMeta+Enter");
  await expect(said).toContainText("This is not JSON.", SHORT);
  await expect(field).toHaveAttribute("aria-describedby", /\bwc-field-data-error\b/);

  // A record is flat: a row holding an object is no value a prop takes, which the engine says
  // at the row and the key, with what the key holds.
  await field.fill(JSON.stringify([{ name: { first: "Grace" }, role: "Admiral" }]));
  await page.getByRole("button", { name: "Apply data", exact: true }).click(SHORT);
  await expect(said).toContainText('Row 1: "name" holds an object: a record is flat.', SHORT);
  await expect(said).toContainText('Give "name" text, a number, true or false, or null.');
  await expect(said).not.toContainText("This is not JSON.");
  await expect(scene.page.locator(".wc-design")).not.toContainText("Admiral");

  // Rows that are no objects are a value, refused by the catalog for this field.
  await field.fill("[1, 2]");
  await field.press("ControlOrMeta+Enter");
  await expect(said).toContainText("Expected an object, got number.", SHORT);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  expect(await scene.read()).toEqual(before);
});
