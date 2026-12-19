import {
  expect,
  loadsTwice,
  RUNTIMES,
  Scene,
  SHORT,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The playground: the Composer's workbench on one component, picked by name and named in the
 * address (`/playground?component=Switch`). Its design is scratch: nothing is stored.
 */

const PACKAGE = "@wx-dev/ui";

/** The component the address names, `?component=`. */
const named = (scene: Scene) => new URL(scene.page.url()).searchParams.get("component");
/** The picker's button, which names the component on show. */
const picker = (scene: Scene) => scene.page.locator(".wc-solo-pick");
/** Whether the canvas draws `family` (`data-wui-component`, kebab case). */
const draws = (scene: Scene, family: string) =>
  scene.page.locator(`.wc-design [data-wui-component="${family}"]`).first();

/** Picks `component` with the picker's search. */
async function pick(scene: Scene, component: string) {
  await picker(scene).click(SHORT);
  const dialog = scene.page.getByRole("dialog", { name: "Choose a component" });
  await expect(dialog).toBeVisible(SHORT);
  await dialog.getByRole("combobox").or(dialog.locator("input")).first().fill(component, SHORT);
  await dialog
    .getByRole("option", { name: new RegExp(`^${component}\\b`) })
    .first()
    .click(SHORT);
  await expect(dialog).toBeHidden(SHORT);
  await expect(picker(scene)).toHaveAccessibleName(`Change the component: ${component}`, SHORT);
}

test("opens on a component; picking another puts it in the address", async ({ scene }) => {
  await scene.start("/playground");
  await expect(scene.saveState).toHaveAttribute("data-state", "scratch", SHORT);
  await expect(scene.page.locator(".wc-design [data-genui-node]").first()).toBeVisible(SHORT);
  const first = (await picker(scene).innerText()).trim().split(/\s/)[0];
  expect(first).toMatch(/^[A-Z]\w+$/);
  expect(first).not.toBe("Switch");

  await pick(scene, "Switch");
  expect(named(scene)).toBe("Switch");
  await expect(draws(scene, "switch")).toBeVisible(SHORT);
  await expect(scene.status).toHaveText("Showing Switch", SHORT);
  // Nothing of the Composer's designs is touched.
  expect(
    await scene.page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.startsWith("weiui-composer:design:")),
    ),
  ).toEqual([]);
});

test("?component=Switch opens that component", async ({ scene }) => {
  await scene.start("/playground?component=Switch");
  await expect(picker(scene)).toHaveAccessibleName("Change the component: Switch", SHORT);
  await expect(draws(scene, "switch")).toBeVisible(SHORT);
  expect(named(scene)).toBe("Switch");
});

test("Back and Forward show the component the address names", async ({ scene, page }) => {
  await scene.start("/playground?component=Button");
  await pick(scene, "Switch");
  await pick(scene, "Accordion");
  expect(named(scene)).toBe("Accordion");
  await expect(draws(scene, "accordion")).toBeVisible(SHORT);

  // The browser's own history, not the page's buttons: this went wrong once.
  await page.goBack();
  await expect.poll(() => named(scene), SHORT).toBe("Switch");
  await expect(picker(scene)).toHaveAccessibleName("Change the component: Switch", SHORT);
  await expect(draws(scene, "switch")).toBeVisible(SHORT);
  await expect(draws(scene, "accordion")).toHaveCount(0);

  await page.goBack();
  await expect.poll(() => named(scene), SHORT).toBe("Button");
  await expect(picker(scene)).toHaveAccessibleName("Change the component: Button", SHORT);
  await expect(draws(scene, "switch")).toHaveCount(0);
  await expect(draws(scene, "button")).toBeVisible(SHORT);

  await page.goForward();
  await expect.poll(() => named(scene), SHORT).toBe("Switch");
  await expect(picker(scene)).toHaveAccessibleName("Change the component: Switch", SHORT);
  await expect(draws(scene, "switch")).toBeVisible(SHORT);

  await page.goForward();
  await expect.poll(() => named(scene), SHORT).toBe("Accordion");
  await expect(draws(scene, "accordion")).toBeVisible(SHORT);
});

test("a property changes the canvas and the code of every runtime", async ({ scene, page }) => {
  await scene.start("/playground?component=Button");
  const content = page.locator("#wc-content");
  await expect(content).toBeVisible(SHORT);
  await content.fill("Press me now");
  await content.press("Tab");
  await expect(draws(scene, "button")).toHaveText("Press me now", SHORT);

  await scene.mode("Code");
  let last = "";
  for (const runtime of RUNTIMES) {
    await scene.runtime(runtime);
    await expect.poll(() => scene.code.innerText(), SHORT).not.toBe(last);
    last = await scene.code.innerText();
    expect(last).toContain(`"${PACKAGE}/${runtime.toLowerCase()}`);
    expect(last).toContain("Press me now");
  }
  await scene.mode("Design");
  await expect(scene.stage).toBeVisible(SHORT);
  await scene.undo();
  await expect(draws(scene, "button")).not.toHaveText("Press me now", SHORT);
});

test("Copy for agent copies a link to the component's design", async ({
  scene,
  page,
  context,
  browserName,
}) => {
  loadsTwice(browserName);
  await scene.start("/playground?component=Switch");
  await scene.catchClipboard();
  await page.getByRole("button", { name: "Copy for agent", exact: true }).click(SHORT);
  const text = await scene.copied();
  expect(text).toContain("“Switch”");
  expect(text).toMatch(/revision [0-9a-f]{16}\b/);
  const link = text.match(/https?:\/\/\S+\/composer#design=\S+/)?.[0];
  expect(link, "the link in the text").toBeDefined();
  // The link opens in the Composer, the Switch in it.
  const composer = new Scene(await context.newPage());
  await composer.start(link as string);
  await expect(composer.saveState).toHaveAttribute("data-state", "link", SHORT);
  await expect(composer.nameField).toHaveValue("Switch", SHORT);
  await expect(draws(composer, "switch")).toBeVisible(SHORT);
  expect(composer.errors, "page errors in the Composer").toEqual([]);
});

test("in Chinese, the playground's words are Chinese", async ({ scene }) => {
  await scene.start("/zh/playground?component=Switch");
  await expect(scene.page.locator("html")).toHaveAttribute("lang", /^zh/);
  await expect(picker(scene)).toHaveAccessibleName("更换组件：Switch", SHORT);
  const bar = scene.page.locator(".wc-docbar");
  await expect(bar).toContainText("组件");
  await expect(bar.getByRole("button", { name: "在 Composer 中打开", exact: true })).toBeVisible();
  await expect(bar.getByRole("button", { name: "复制给代理", exact: true })).toBeVisible();
  for (const mode of ["设计", "预览", "代码"])
    await expect(scene.bar.getByRole("button", { name: mode, exact: true })).toBeVisible();
  await picker(scene).click(SHORT);
  await expect(scene.page.getByRole("dialog", { name: "选择组件" })).toBeVisible(SHORT);
});
