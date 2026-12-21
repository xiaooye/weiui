import type { FrameLocator } from "@playwright/test";
import {
  type Box,
  type Design,
  expect,
  RUNTIMES,
  type Scene,
  SHORT,
  squash,
  test,
  VIEWPORT,
} from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The design as each runtime draws it and writes it: the Preview view's four pages (each runtime's
 * own build in a frame), the Code view's four exports, and the JSON view that reads a document in.
 */

/** The package the exported code imports from: `<package>/react`, `<package>/elements/button`. */
const PACKAGE = "@wx-dev/ui";
/** One spacing unit in pixels. */
const UNIT = 4;
/** What a person can operate, in either document. */
const CONTROLS = "input, button, select, textarea";

const LAYOUT: Design = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", props: { gap: 4 }, children: ["wide", "box", "free"] },
    { id: "wide", component: "Button", children: "Wide", layout: { width: "fill" } },
    {
      id: "box",
      component: "Stack",
      props: { gap: 2 },
      children: ["boxed"],
      layout: { width: 60, padding: 4, align: "end" },
    },
    { id: "boxed", component: "Button", children: "Boxed" },
    {
      id: "free",
      component: "Stack",
      props: { gap: 2 },
      children: ["pin", "sib"],
      layout: { height: 40 },
    },
    {
      id: "pin",
      component: "Button",
      children: "Pinned",
      layout: { position: "absolute", inset: { bottom: 2, end: 2 } },
    },
    { id: "sib", component: "Button", children: "Sibling" },
  ],
};

/** The boxes of the layout's nodes, however a document draws them. */
type Boxes = Record<"root" | "wide" | "box" | "free" | "pin", Box>;

/** The layout's boxes on the canvas. */
async function canvasBoxes(scene: Scene): Promise<Boxes> {
  return {
    root: await scene.box("root"),
    wide: await scene.box("wide"),
    box: await scene.box("box"),
    free: await scene.box("free"),
    pin: await scene.box("pin"),
  };
}

/**
 * The layout's boxes in a runtime's preview page, which carries no node ids: a node is found by its
 * component (`data-wui-component`) and its text; a stack by the text it holds, the innermost one.
 */
function previewBoxes(frame: FrameLocator): Promise<Boxes> {
  return frame.locator("#preview").evaluate(async (main) => {
    // Measured in the fonts the page draws with, once they have loaded.
    await main.ownerDocument.fonts.ready;
    const rect = (element: Element | undefined, what: string) => {
      if (!element) throw new Error(`No ${what} in the preview`);
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    };
    const all = (family: string) => [...main.querySelectorAll(`[data-wui-component="${family}"]`)];
    const button = (text: string) =>
      all("button").find((element) => element.textContent?.trim() === text);
    const stackHolding = (text: string) =>
      all("stack")
        .filter((element) => element.textContent?.includes(text))
        .at(-1);
    return {
      root: rect(all("stack")[0], "root stack"),
      wide: rect(button("Wide"), "Wide button"),
      box: rect(stackHolding("Boxed"), "stack around Boxed"),
      free: rect(stackHolding("Pinned"), "stack around Pinned"),
      pin: rect(button("Pinned"), "Pinned button"),
    };
  });
}

/** Within a pixel. */
const near = (actual: number, expected: number, what: string) =>
  expect(Math.abs(actual - expected), `${what}: ${actual} against ${expected}`).toBeLessThanOrEqual(
    1,
  );

/** What the layout asks of its boxes, checked in one document. */
function checkLayout(boxes: Boxes, where: string) {
  // Fill: as wide as the root (it has no padding).
  near(boxes.wide.width, boxes.root.width, `${where}: the filling button's width`);
  // A fixed width: 60 units.
  near(boxes.box.width, 60 * UNIT, `${where}: the fixed stack's width`);
  near(boxes.free.height, 40 * UNIT, `${where}: the fixed stack's height`);
  // Placed freely, 2 units from its parent's bottom and end edges; as wide as its words.
  near(
    boxes.free.x + boxes.free.width - (boxes.pin.x + boxes.pin.width),
    2 * UNIT,
    `${where}: the placed button's end inset`,
  );
  near(
    boxes.free.y + boxes.free.height - (boxes.pin.y + boxes.pin.height),
    2 * UNIT,
    `${where}: the placed button's bottom inset`,
  );
}

test.describe("Preview", () => {
  test("Sign in reads the same and has the same controls in all four runtimes", async ({
    scene,
  }) => {
    await scene.start();
    await scene.menu("New from template: Sign in");
    const design = scene.page.locator(".wc-design");
    await expect(design).toContainText("Welcome back.", SHORT);
    const text = await scene.designText();
    const controls = await design.locator(CONTROLS).count();
    expect(controls).toBeGreaterThanOrEqual(4);

    await scene.mode("Preview");
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const frame = scene.preview(runtime);
      await expect(frame.locator("#preview")).toContainText("Welcome back.", { timeout: 15000 });
      expect(squash(await frame.locator("#preview").innerText()), `${runtime}'s text`).toBe(text);
      await expect(frame.locator(`#preview :is(${CONTROLS})`), `${runtime}'s controls`).toHaveCount(
        controls,
      );
    }
  });

  test("fixed, filling and freely placed nodes have the same boxes in all four runtimes", async ({
    scene,
  }) => {
    await scene.openCopy(LAYOUT);
    const canvas = await canvasBoxes(scene);
    checkLayout(canvas, "canvas");

    await scene.mode("Preview");
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const frame = scene.preview(runtime);
      await expect(frame.locator("#preview")).toContainText("Pinned", { timeout: 15000 });
      const boxes = await previewBoxes(frame);
      checkLayout(boxes, runtime);
      // Sizes that do not depend on the width of the frame (narrower than the artboard) match the
      // canvas's; a filling or stretched width is checked against its parent above.
      for (const id of ["box", "pin"] as const) {
        near(boxes[id].width, canvas[id].width, `${runtime}: ${id}'s width`);
        near(boxes[id].height, canvas[id].height, `${runtime}: ${id}'s height`);
      }
      near(boxes.free.height, canvas.free.height, `${runtime}: free's height`);
      near(boxes.wide.height, canvas.wide.height, `${runtime}: wide's height`);
    }
  });

  // The canvas draws text in the site's fonts (Next builds them into the site); a preview page has
  // none of its own, and the workbench lends it the site's. Without them a node whose width comes
  // from its words was 2-3 % narrower in the previews ("Pinned": 82.2 px against 80.1 px).
  test("a button sized by its words is as wide on the canvas as in the previews", async ({
    scene,
  }) => {
    await scene.openCopy({
      version: "1.1",
      locale: "en",
      root: "root",
      nodes: [
        { id: "root", component: "Stack", props: { gap: 4 }, children: ["hug"] },
        {
          id: "hug",
          component: "Button",
          children: "Sized by its words",
          layout: { align: "start" },
        },
      ],
    });
    const canvas = await scene.box("hug");
    await scene.mode("Preview");
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const frame = scene.preview(runtime);
      await expect(frame.locator("#preview")).toContainText("Sized by its words", {
        timeout: 15000,
      });
      const width = await frame
        .locator('#preview [data-wui-component="button"]')
        .first()
        .evaluate(async (button) => {
          await button.ownerDocument.fonts.ready;
          return button.getBoundingClientRect().width;
        });
      near(width, canvas.width, `${runtime}: the button's width`);
    }
  });

  // A Button's icons are its decoration: every runtime wraps each in an element hidden from
  // assistive technology, so the button is named by its words alone. Elements' code puts them in
  // the button's marked slots (its runtime takes only marked children there).
  test("a button's icons are hidden in all four runtimes; its name is its words", async ({
    scene,
  }) => {
    await scene.openCopy({
      version: "1.1",
      locale: "en",
      root: "root",
      nodes: [
        { id: "root", component: "Stack", props: { gap: 4 }, children: ["save"] },
        {
          id: "save",
          component: "Button",
          props: { startIcon: "★", endIcon: "→" },
          children: "Save",
        },
      ],
    });
    await scene.mode("Preview");
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const frame = scene.preview(runtime);
      await expect(frame.locator("#preview")).toContainText("Save", { timeout: 15000 });
      const button = frame.locator("#preview").getByRole("button");
      await expect(button, `${runtime}: one button`).toHaveCount(1);
      await expect(button, `${runtime}: the button's name`).toHaveAccessibleName("Save");
      // Where each icon's text is: inside an element of the button marked aria-hidden.
      const icons = await button.evaluate((element) =>
        ["★", "→"].map((glyph) => {
          const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          for (let text = walker.nextNode(); text; text = walker.nextNode()) {
            if (!text.textContent?.includes(glyph)) continue;
            const hidden = text.parentElement?.closest('[aria-hidden="true"]');
            return hidden && hidden !== element && element.contains(hidden)
              ? `${glyph} in <${hidden.localName}>`
              : `${glyph} not hidden`;
          }
          return `${glyph} missing`;
        }),
      );
      expect(icons, `${runtime}: the icons`).toEqual([
        expect.stringMatching(/^★ in </),
        expect.stringMatching(/^→ in </),
      ]);
    }
    await scene.mode("Code");
    await scene.runtime("Elements");
    await expect.poll(() => scene.code.inputValue(), SHORT).toContain('slot="start-icon"');
    expect(await scene.code.inputValue()).toContain('slot="end-icon"');
  });

  // A Text node that holds only its words is not an empty container (`emptyTargets` in `model.ts`):
  // it gets no 44 px drop target, so it is as tall as every runtime draws it (24 px) and so is the
  // stack around it.
  test("a Text node and the stack around it are as tall on the canvas as in the previews", async ({
    scene,
  }) => {
    await scene.openCopy({
      version: "1.1",
      locale: "en",
      root: "root",
      nodes: [
        { id: "root", component: "Stack", props: { gap: 4 }, children: ["box"] },
        {
          id: "box",
          component: "Stack",
          props: { gap: 2 },
          children: ["words"],
          layout: { width: 60, padding: 4 },
        },
        { id: "words", component: "Text", children: "Only words" },
      ],
    });
    await expect(scene.node("words")).not.toHaveAttribute("data-wc-empty");
    const canvas = await scene.box("box");
    await scene.mode("Preview");
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const frame = scene.preview(runtime);
      await expect(frame.locator("#preview")).toContainText("Only words", { timeout: 15000 });
      const height = await frame
        .locator("#preview")
        .evaluate(
          (main) =>
            [...main.querySelectorAll('[data-wui-component="stack"]')]
              .at(-1)
              ?.getBoundingClientRect().height ?? 0,
        );
      near(height, canvas.height, `${runtime}: the stack's height`);
    }
  });
});

test.describe("Code", () => {
  test("each runtime's code imports its package and holds the nodes and their layout", async ({
    scene,
  }) => {
    await scene.openCopy(LAYOUT);
    await scene.mode("Code");
    let last = "";
    for (const runtime of RUNTIMES) {
      await scene.runtime(runtime);
      const key = runtime.toLowerCase();
      // Switching the runtime changes the code.
      await expect.poll(() => scene.code.inputValue(), SHORT).not.toBe(last);
      const code = await scene.code.inputValue();
      last = code;
      expect(code, `${runtime} imports ${PACKAGE}/${key}`).toContain(`"${PACKAGE}/${key}`);
      for (const other of RUNTIMES.filter((each) => each !== runtime))
        expect(code).not.toContain(`"${PACKAGE}/${other.toLowerCase()}`);
      for (const words of ["Wide", "Boxed", "Pinned", "Sibling"]) expect(code).toContain(words);
      expect(code).toMatch(/style/);
      // The fixed width in spacing units, and the free placement.
      expect(code).toContain(`calc(var(--wui-spacing-1) * 60)`);
      expect(code).toMatch(/position:\s*"?absolute/);
    }
  });

  test("Chart, which only React has, is React code and a refusal elsewhere", async ({ scene }) => {
    await scene.openCopy({
      version: "1.1",
      locale: "en",
      root: "root",
      nodes: [{ id: "root", component: "Stack", props: { gap: 4 }, children: [] }],
    });
    await scene.select("root");
    await scene.changes(async () => {
      const entry = await scene.entry("Chart");
      await scene.page.mouse.click(entry.x, entry.y);
    });
    const chart = (await scene.read()).nodes.find((node) => node.component === "Chart");
    expect(chart, "a Chart node").toBeDefined();

    await scene.mode("Code");
    await scene.runtime("React");
    await expect(scene.code).toContainText("Chart", SHORT);
    await expect(scene.code).toContainText(`"${PACKAGE}/react`);
    const refused = scene.page.locator(".wc-refused[role=alert]");
    await expect(refused).toHaveCount(0);
    for (const runtime of ["Vue", "Svelte", "Elements"] as const) {
      await scene.runtime(runtime);
      await expect(refused, `${runtime} refuses`).toBeVisible(SHORT);
      await expect(refused).toContainText(`This design cannot be exported to ${runtime}`);
      // Each reason names the node; its words may be translated, so only that is checked.
      await expect(refused.locator("li").first()).toBeVisible();
      await expect(scene.code).toHaveCount(0);
      await expect(scene.page.getByRole("button", { name: "Copy", exact: true })).toBeDisabled();
    }
    // The preview says the same instead of drawing a page without it.
    await scene.mode("Preview");
    await scene.runtime("Vue");
    await expect(scene.page.locator("iframe.wc-preview")).toHaveCount(0);
    await expect(scene.page.locator(".wc-preview[role=status]")).toContainText("Chart", SHORT);
  });
});

test.describe("JSON", () => {
  test("an edited document applies to the canvas, and undo takes it back", async ({
    scene,
    page,
  }) => {
    await scene.openCopy(LAYOUT);
    await scene.mode("JSON");
    const json = page.locator("#wc-json");
    const doc = JSON.parse(await json.inputValue(SHORT)) as Design;
    const edited: Design = {
      ...doc,
      nodes: doc.nodes.map((node) =>
        node.id === "boxed" ? { ...node, children: "Changed in JSON" } : node,
      ),
    };
    await json.fill(JSON.stringify(edited, null, 2));
    await page.getByRole("button", { name: /^Apply/ }).click(SHORT);
    await expect(page.locator(".wc-refused")).toHaveCount(0);
    await scene.mode("Design");
    await expect(scene.node("boxed")).toHaveText("Changed in JSON", SHORT);
    // The load shows what it changed.
    await expect(page.locator(".wc-changes")).toContainText("Boxed", SHORT);
    expect(await scene.read()).toEqual(edited);

    await scene.undo();
    await expect(scene.node("boxed")).toHaveText("Boxed", SHORT);
    expect(await scene.read()).toEqual(LAYOUT);
  });

  test("a document that does not read is refused with its reasons; nothing changes", async ({
    scene,
    page,
  }) => {
    await scene.openCopy(LAYOUT);
    const before = await scene.designText();
    await scene.mode("JSON");
    const json = page.locator("#wc-json");
    const refused = page.locator("#wc-refused");
    const apply = page.getByRole("button", { name: /^Apply/ });

    await json.fill("{ this is not json");
    await apply.click(SHORT);
    await expect(refused).toContainText(
      "The document was refused; the canvas is unchanged.",
      SHORT,
    );
    await expect(refused.locator("li").first()).toBeVisible();
    await expect(json).toHaveAttribute("aria-describedby", "wc-refused");

    // JSON, but not a document the engine takes: a component it does not know.
    await json.fill(
      JSON.stringify({
        ...LAYOUT,
        nodes: LAYOUT.nodes.map((node) =>
          node.id === "boxed" ? { ...node, component: "NoSuchComponent" } : node,
        ),
      }),
    );
    await apply.click(SHORT);
    await expect(refused).toContainText("The document was refused", SHORT);
    await expect(refused.locator("li").first()).toBeVisible();

    await scene.mode("Design");
    expect(await scene.designText()).toBe(before);
    await expect(page.locator(".wc-changes")).toHaveCount(0);
    await expect(scene.bar.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
    expect(await scene.read()).toEqual(LAYOUT);
  });
});
