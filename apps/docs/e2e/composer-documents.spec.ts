import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import {
  type Design,
  expect,
  Scene,
  SHORT,
  squash,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The Composer's designs: kept in this browser's storage, several of them by name, saved as they
 * change; a file to download and import, a link to share, a theme of their own.
 */

/** A design file, as Download file writes it and Import file reads it. */
interface DesignFile {
  format: "weiui-composer";
  version: 1;
  name: string;
  document: Design;
}

const LINKED: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["title", "go"] },
    { id: "title", component: "Heading", children: "Shared heading" },
    { id: "go", component: "Button", children: "Shared button", layout: { width: 40 } },
  ],
};

/** Each template's title and words it puts on the canvas. */
const TEMPLATES = [
  { title: "Sign in", text: ["Sign in", "Welcome back.", "Remember me"] },
  { title: "Settings", text: ["Settings", "Manage your profile", "Email updates"] },
  { title: "Conversation", text: ["Which plan fits a team of five?", "Searched the plans"] },
] as const;

/** The records this browser holds: one key per stored design. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      Object.keys(localStorage).filter((key) => key.startsWith("weiui-composer:design:")).length,
  );

test.describe("designs in this browser", () => {
  test("new blank and one from each template; the canvas shows the template", async ({ scene }) => {
    await scene.start();
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    for (const template of TEMPLATES) {
      await scene.menu(`New from template: ${template.title}`);
      await expect(scene.status).toHaveText(`New design “${template.title}”`, SHORT);
      await expect(scene.nameField).toHaveValue(template.title, SHORT);
      for (const words of template.text)
        await expect(scene.page.locator(".wc-design")).toContainText(words, SHORT);
    }
    await scene.menu("New blank design");
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    // A blank design holds its root and nothing in it.
    const blank = await scene.read();
    expect(blank.nodes.map((node) => node.id)).toEqual([blank.root]);
    expect(await scene.designs()).toEqual([
      "Conversation",
      "Settings",
      "Sign in",
      "Untitled",
      "Untitled",
    ]);
    expect(await stored(scene.page)).toBe(5);
  });

  test("rename, duplicate, switch, delete and undo the delete", async ({ scene }) => {
    await scene.start();
    await scene.menu("New from template: Settings");
    await scene.nameField.fill("Profile");
    await scene.nameField.press("Enter");
    await expect(scene.status).toHaveText("Renamed to “Profile”", SHORT);
    await expect.poll(() => scene.designs(), SHORT).toContain("Profile");

    await scene.menu("Duplicate design");
    await expect(scene.nameField).toHaveValue("Profile (copy)", SHORT);
    await expect(scene.page.locator(".wc-design")).toContainText("Manage your profile", SHORT);
    expect(await scene.designs()).toEqual(["Profile", "Profile (copy)", "Untitled"]);

    // Switching opens the other design as it was stored.
    await scene.page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
    await scene.page.getByRole("menuitemradio", { name: "Untitled", exact: true }).click(SHORT);
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    await expect(scene.status).toHaveText("Opened “Untitled”", SHORT);
    await expect(scene.page.locator(".wc-design")).not.toContainText("Manage your profile");

    // Deleting asks first; Cancel keeps it.
    await scene.menu("Delete design…");
    const confirm = scene.page.getByRole("dialog", { name: "Delete “Untitled”?" });
    await expect(confirm).toBeVisible(SHORT);
    await confirm.getByRole("button", { name: "Cancel", exact: true }).click(SHORT);
    await expect(confirm).toBeHidden(SHORT);
    expect(await stored(scene.page)).toBe(3);

    await scene.menu("Delete design…");
    await confirm.getByRole("button", { name: "Delete", exact: true }).click(SHORT);
    await expect(scene.status).toHaveText("Deleted “Untitled”.", SHORT);
    expect(await scene.designs()).toEqual(["Profile", "Profile (copy)"]);
    expect(await stored(scene.page)).toBe(2);
    // Another design is open in its place.
    await expect(scene.nameField).toHaveValue("Profile", SHORT);

    await scene.page.getByRole("button", { name: "Undo delete", exact: true }).click(SHORT);
    await expect(scene.status).toHaveText("Restored “Untitled”", SHORT);
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    expect(await scene.designs()).toEqual(["Profile", "Profile (copy)", "Untitled"]);
    expect(await stored(scene.page)).toBe(3);
  });

  test("a change is saved by itself and is there after a reload", async ({ scene, page }) => {
    await scene.start();
    await scene.menu("New from template: Sign in");
    await expect(scene.page.locator(".wc-design")).toContainText("Forgot your password?", SHORT);
    // Removes the link under the form.
    const link = await scene.read();
    const forgot = link.nodes.find((node) => node.component === "Link");
    if (!forgot) throw new Error("The Sign in template has no link");
    await scene.select(forgot.id);
    await scene.changes(() =>
      page
        .getByRole("toolbar", { name: "Edit" })
        .getByRole("button", { name: "Remove", exact: true })
        .click(SHORT),
    );
    await scene.nameField.fill("Sign in, no link");
    await scene.nameField.press("Enter");
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    const before = await scene.read();

    await page.reload();
    await scene.loaded();
    await expect(scene.nameField).toHaveValue("Sign in, no link", SHORT);
    await expect(scene.page.locator(".wc-design")).toContainText("Welcome back.", SHORT);
    await expect(scene.page.locator(".wc-design")).not.toContainText("Forgot your password?");
    expect(await scene.read()).toEqual(before);
  });
});

test.describe("files", () => {
  test("Download file writes the design as it is on the canvas", async ({ scene, page }) => {
    await scene.start();
    await scene.menu("New from template: Conversation");
    const shown = await scene.read();
    const download = page.waitForEvent("download");
    await scene.menu("Download file");
    const file = await download;
    expect(file.suggestedFilename()).toBe("Conversation.json");
    const written = JSON.parse(await readFile(await file.path(), "utf8")) as DesignFile;
    expect(Object.keys(written).sort()).toEqual(["document", "format", "name", "version"]);
    expect(written).toMatchObject({ format: "weiui-composer", version: 1, name: "Conversation" });
    expect(written.document).toEqual(shown);
    await expect(scene.status).toHaveText("Downloaded Conversation.json", SHORT);
  });

  test("Import file opens a good file as a new design", async ({ scene, page }) => {
    await scene.start();
    const file: DesignFile = {
      format: "weiui-composer",
      version: 1,
      name: "From a file",
      document: LINKED,
    };
    const chooser = page.waitForEvent("filechooser");
    await scene.menu("Import file…");
    await (await chooser).setFiles({
      name: "from-a-file.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(file)),
    });
    await expect(scene.status).toHaveText("Imported “From a file” as a new design", SHORT);
    await expect(scene.nameField).toHaveValue("From a file", SHORT);
    await expect(scene.page.locator(".wc-design")).toContainText("Shared heading", SHORT);
    expect(await scene.read()).toEqual(LINKED);
    expect(await scene.designs()).toEqual(["From a file", "Untitled"]);
  });

  test("Import file refuses a bad file, says why, and leaves the design", async ({
    scene,
    page,
  }) => {
    await scene.start();
    const before = await scene.read();
    const bad: DesignFile = {
      format: "weiui-composer",
      version: 1,
      name: "Broken",
      document: {
        ...LINKED,
        nodes: [...LINKED.nodes, { id: "nope", component: "NoSuchComponent" }],
      },
    };
    const chooser = page.waitForEvent("filechooser");
    await scene.menu("Import file…");
    await (await chooser).setFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(bad)),
    });
    const refused = page.locator(".wc-refused[role=alert]");
    await expect(refused).toContainText(
      "The file was refused; the open design is unchanged.",
      SHORT,
    );
    await expect(refused.locator("li").first()).toBeVisible(SHORT);
    expect(await refused.locator("li").count()).toBeGreaterThan(0);
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    expect(await scene.designs()).toEqual(["Untitled"]);
    expect(await scene.read()).toEqual(before);

    // Not even JSON: refused as well.
    const again = page.waitForEvent("filechooser");
    await scene.menu("Import file…");
    await (await again).setFiles({
      name: "text.json",
      mimeType: "application/json",
      buffer: Buffer.from("{ this is not json"),
    });
    await expect(refused).toContainText("The file was refused", SHORT);
    expect(await scene.designs()).toEqual(["Untitled"]);
    await refused.getByRole("button", { name: "Close", exact: true }).click(SHORT);
    await expect(refused).toHaveCount(0, SHORT);
  });
});

test.describe("links", () => {
  test("a share link opens as an unsaved copy that can be saved", async ({
    scene,
    page,
    context,
  }) => {
    await scene.start();
    await scene.menu("New from template: Sign in");
    const shown = await scene.read();
    await scene.catchClipboard();
    await scene.menu("Copy share link");
    const url = await scene.copied();
    await expect(scene.status).toHaveText(/^Share link copied\./, SHORT);
    expect(url).toMatch(/\/composer#design=/);
    expect(await stored(page)).toBe(2);

    const other = new Scene(await context.newPage());
    await other.page.goto(url);
    await other.loaded();
    await expect(other.saveState).toHaveAttribute("data-state", "link", SHORT);
    await expect(other.status).toHaveText(/^Opened a copy from a link\./, SHORT);
    await expect(other.nameField).toHaveValue("Sign in", SHORT);
    expect(await other.read()).toEqual(shown);
    // Nothing is stored until it is saved.
    expect(await stored(other.page)).toBe(2);

    await other.page.getByRole("button", { name: "Save to my designs", exact: true }).click(SHORT);
    await expect(other.saveState).toHaveAttribute("data-state", "saved", SHORT);
    await expect(other.status).toHaveText("New design “Sign in”", SHORT);
    await expect(other.page.getByRole("button", { name: "Save to my designs" })).toHaveCount(0);
    expect(new URL(other.page.url()).hash).toBe("");
    expect(await stored(other.page)).toBe(3);
    expect(await other.designs()).toEqual(["Sign in", "Sign in", "Untitled"]);
    expect(other.errors, "page errors on the second page").toEqual([]);
  });

  test("Copy for agent copies the name, the revision and a link to the design", async ({
    scene,
    context,
  }) => {
    await scene.openCopy(LINKED);
    await scene.nameField.fill("Agent's design");
    await scene.nameField.press("Enter");
    await scene.catchClipboard();
    await scene.menu("Copy for agent");
    const text = await scene.copied();
    await expect(scene.status).toHaveText(/^Copied for an agent/, SHORT);
    expect(text).toContain("“Agent's design”");
    expect(text).toMatch(/revision [0-9a-f]{16}\b/);
    const link = text.match(/https?:\/\/\S+\/composer#design=\S+/)?.[0];
    expect(link, "the link in the text").toBeDefined();

    // The link carries the design: it opens as it was.
    const other = new Scene(await context.newPage());
    await other.page.goto(link as string);
    await other.loaded();
    await expect(other.nameField).toHaveValue("Agent's design", SHORT);
    expect(await other.read()).toEqual(LINKED);
    expect(other.errors, "page errors on the second page").toEqual([]);
  });
});

test.describe("theme", () => {
  /** A custom property as the artboard and as the page around the workbench compute it. */
  const tokens = (page: Page, name: string) =>
    page.evaluate((property) => {
      const artboard = document.querySelector(".wc-design");
      const outside = document.querySelector(".wc-docbar");
      if (!artboard || !outside) throw new Error("No artboard or design bar");
      return {
        artboard: getComputedStyle(artboard).getPropertyValue(property).trim(),
        page: getComputedStyle(outside).getPropertyValue(property).trim(),
      };
    }, name);

  test("a theme value changes the artboard only, and is saved with the design", async ({
    scene,
    page,
  }) => {
    await scene.start();
    const before = await tokens(page, "--wui-color-primary");
    expect(before.artboard).toBe(before.page);
    await scene.menu("Theme…");
    const panel = page.locator(".wc-theme");
    await expect(panel).toBeVisible(SHORT);
    await page.locator("#wc-theme-brand").fill("oklch(0.55 0.2 30)");
    await expect(scene.status).toHaveText("Theme applied to the design", SHORT);
    await expect
      .poll(async () => (await tokens(page, "--wui-color-primary")).artboard, SHORT)
      .not.toBe(before.artboard);
    // The page around the workbench keeps WeiUI's own.
    expect((await tokens(page, "--wui-color-primary")).page).toBe(before.page);
    const themed = await tokens(page, "--wui-color-primary");
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);

    await page.reload();
    await scene.loaded();
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    await expect.poll(() => tokens(page, "--wui-color-primary"), SHORT).toEqual(themed);
    await scene.menu("Theme…");
    await expect(page.locator("#wc-theme-brand")).toHaveValue("oklch(0.55 0.2 30)", SHORT);

    // Removing it brings the artboard back to the defaults.
    await panel.getByRole("button", { name: "Remove theme", exact: true }).click(SHORT);
    await expect(scene.status).toHaveText("Theme removed", SHORT);
    await expect.poll(() => tokens(page, "--wui-color-primary"), SHORT).toEqual(before);
  });
});

test.describe("two tabs", () => {
  test("a design changed in another tab asks which version to keep", async ({ scene, context }) => {
    await scene.start();
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    const other = new Scene(await context.newPage());
    await other.start();
    await expect(other.nameField).toHaveValue("Untitled", SHORT);
    expect(await stored(other.page)).toBe(1);

    // The other tab renames it and saves.
    await other.nameField.fill("Renamed elsewhere");
    await other.nameField.press("Enter");
    await expect(other.saveState).toHaveAttribute("data-state", "saved", SHORT);

    const asked = scene.page.getByRole("dialog", { name: "Changed in another tab" });
    await expect(asked).toBeVisible(SHORT);
    await expect(asked).toContainText("“Untitled” was changed in another tab.");
    await expect(scene.saveState).toHaveAttribute("data-state", "conflict", SHORT);
    await expect(
      asked.getByRole("button", { name: "Keep this version", exact: true }),
    ).toBeVisible();
    await asked
      .getByRole("button", { name: "Use the other tab's version", exact: true })
      .click(SHORT);
    await expect(asked).toBeHidden(SHORT);
    await expect(scene.nameField).toHaveValue("Renamed elsewhere", SHORT);
    await expect(scene.saveState).toHaveAttribute("data-state", "saved", SHORT);
    // The tab that wrote is not asked anything.
    await expect(other.page.getByRole("dialog")).toHaveCount(0);
    expect(await stored(scene.page)).toBe(1);
    expect(other.errors, "page errors on the second page").toEqual([]);
  });

  test("keeping this version writes it over the other tab's", async ({ scene, context }) => {
    await scene.start();
    const other = new Scene(await context.newPage());
    await other.start();
    await other.nameField.fill("Theirs");
    await other.nameField.press("Enter");
    await expect(other.saveState).toHaveAttribute("data-state", "saved", SHORT);
    const asked = scene.page.getByRole("dialog", { name: "Changed in another tab" });
    await expect(asked).toBeVisible(SHORT);
    await asked.getByRole("button", { name: "Keep this version", exact: true }).click(SHORT);
    await expect(asked).toBeHidden(SHORT);
    await expect(scene.nameField).toHaveValue("Untitled", SHORT);
    await expect
      .poll(
        () =>
          scene.page.evaluate(() => {
            const open = localStorage.getItem("weiui-composer:open") ?? "";
            const record = Object.keys(localStorage).find((key) => key.endsWith(open));
            return record
              ? (JSON.parse(localStorage.getItem(record) ?? "{}") as { name?: string }).name
              : "";
          }),
        SHORT,
      )
      .toBe("Untitled");
    expect(other.errors, "page errors on the second page").toEqual([]);
  });
});

test.describe("in Chinese", () => {
  test("the menu, the messages and a template's words are Chinese", async ({ scene, page }) => {
    await scene.start("/zh/composer");
    await expect(scene.nameField).toHaveValue("未命名", SHORT);
    await page.locator('.wc-docbar button[aria-haspopup="menu"]').click(SHORT);
    const items = (await page.getByRole("menuitem").allInnerTexts()).map(squash);
    expect(items).toEqual(
      expect.arrayContaining([
        "新建空白设计",
        "从模板新建：登录",
        "从模板新建：设置",
        "从模板新建：对话",
        "复制设计",
        "复制给代理",
      ]),
    );
    await page.getByRole("menuitem", { name: "从模板新建：登录", exact: true }).click(SHORT);
    await expect(scene.status).toHaveText("新建设计“登录”", SHORT);
    await expect(scene.nameField).toHaveValue("登录", SHORT);
    await expect(scene.saveState).toHaveText("已保存", SHORT);
    const text = await scene.designText();
    expect(text).toContain("登录");
    expect(text).toContain("记住我");
    expect(text).not.toContain("Sign in");
    expect(text).not.toContain("Remember me");
  });

  test("a refused document is said in Chinese, with the path of what is wrong", async ({
    scene,
    page,
  }) => {
    await scene.openCopy(LINKED, "/zh/composer");
    const shown = await scene.designText();
    const mode = (name: string) => scene.bar.getByRole("button", { name, exact: true });
    await mode("JSON").click(SHORT);
    const json = page.locator("#wc-json");
    const doc = JSON.parse(await json.inputValue(SHORT)) as Design;
    await json.fill(
      JSON.stringify({
        ...doc,
        nodes: [
          ...doc.nodes.map((node) =>
            node.id === "root" ? { ...node, children: ["title", "go", "nope"] } : node,
          ),
          { id: "nope", component: "NoSuchComponent" },
        ],
      }),
    );
    await page.getByRole("button", { name: "应用 JSON", exact: true }).click(SHORT);
    const refused = page.locator("#wc-refused[role=alert]");
    await expect(refused).toContainText("文档被拒绝，画布未改动。", SHORT);
    const issue = refused.locator("li").first();
    await expect(issue.locator("code")).toHaveText("nodes.nope.component", SHORT);
    expect(squash(await issue.innerText())).toBe(
      'nodes.nope.component 节点 "nope" 的组件不在目录里。 换成目录里的组件。',
    );
    await expect(json).toHaveAttribute("aria-describedby", "wc-refused");

    // The canvas is as it was.
    await mode("设计").click(SHORT);
    await expect(scene.stage).toBeVisible(SHORT);
    expect(await scene.designText()).toBe(shown);
  });
});
