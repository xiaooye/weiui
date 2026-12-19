import { type Design, expect, type Scene, SHORT, test, VIEWPORT } from "./support/composer-scene";

test.use({ viewport: VIEWPORT });

/**
 * The Sign in template, built from a blank design with the keyboard alone: no pointer, nothing
 * clicked, nothing focused by script. Focus moves by Tab, Shift + Tab, the arrows and shortcuts;
 * `fill` only types into the text box that has focus. After every step focus is on something that
 * shows it.
 */

/** A node and what it holds, ids left out: its component, props, layout, text and children. */
interface Shape {
  component: string;
  slot?: string;
  props?: object;
  layout?: object;
  text?: string;
  children?: Shape[];
}
/** A document as `shape` reads it: the Composer's JSON and the engine's own `Document` both are one. */
interface Tree {
  root: string;
  nodes: readonly {
    id: string;
    component: string;
    slot?: string;
    props?: object;
    layout?: object;
    children?: string | readonly string[];
  }[];
}
function shape(doc: Tree, id: string = doc.root): Shape {
  const node = doc.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`No node "${id}" in the document`);
  const { children, props, layout } = node;
  return {
    component: node.component,
    ...(node.slot ? { slot: node.slot } : {}),
    ...(props && Object.keys(props).length ? { props } : {}),
    ...(layout && Object.keys(layout).length ? { layout } : {}),
    ...(typeof children === "string" ? { text: children } : {}),
    ...(Array.isArray(children) ? { children: children.map((child) => shape(doc, child)) } : {}),
  };
}

/** The steps a keyboard takes, each ending with focus on something that shows it. */
class Keys {
  /** Operations done: each changes the document or the selection. */
  count = 0;
  constructor(readonly scene: Scene) {}
  get page() {
    return this.scene.page;
  }
  get inspector() {
    return this.page.locator(".wc-inspector");
  }
  async shown() {
    expect(await this.scene.focusShown()).toBe("shown");
  }
  /** The selected node's component, as the properties panel names it. */
  async selected(component: string) {
    await expect(this.page.locator("#wc-inspector-title code")).toHaveText(component, SHORT);
  }

  /** Back to the canvas by Shift + Tab, from the panels after it. */
  async canvas() {
    await this.scene.pressTo(this.scene.stage, "Shift+Tab", 150);
    await this.shown();
  }
  /** Arrows on the canvas, then what is selected. */
  async walk(keys: readonly string[], component: string) {
    await expect(this.scene.stage).toBeFocused(SHORT);
    for (const key of keys) await this.page.keyboard.press(key);
    await this.selected(component);
    await expect(this.scene.stage).toBeFocused(SHORT);
    await this.shown();
    this.count++;
  }
  /** A key on the canvas that changes the document (Delete, Alt + arrows). */
  async change(key: string, component: string) {
    await expect(this.scene.stage).toBeFocused(SHORT);
    await this.scene.changes(() => this.page.keyboard.press(key));
    await this.selected(component);
    await expect(this.scene.stage).toBeFocused(SHORT);
    await this.shown();
    this.count++;
  }
  /** Adds `component` by the command palette (Ctrl + K), where the selection says. */
  async add(component: string) {
    const name = `Add ${component}`;
    await this.scene.changes(async () => {
      await this.page.keyboard.press("ControlOrMeta+k");
      await expect(this.page.getByPlaceholder("Type a command", { exact: true })).toBeFocused(
        SHORT,
      );
      await this.page.keyboard.type(name);
      await this.scene.pressToName(name);
      await this.page.keyboard.press("Enter");
    });
    await this.selected(component);
    await this.shown();
    this.count++;
  }
  /** F2 on the canvas: the selected node's text. */
  async text(component: string, value: string) {
    await expect(this.scene.stage).toBeFocused(SHORT);
    const editor = this.page.getByRole("textbox", {
      name: `Edit the text of ${component}`,
      exact: true,
    });
    await this.page.keyboard.press("F2");
    await expect(editor).toBeFocused(SHORT);
    await this.page.keyboard.press("ControlOrMeta+a");
    await this.page.keyboard.type(value);
    await this.scene.changes(() => this.page.keyboard.press("Enter"));
    await expect(this.scene.stage).toBeFocused(SHORT);
    await this.shown();
    this.count++;
  }
  /** Tab from the canvas to a field of the properties panel. */
  async reach(selector: string) {
    await expect(this.scene.stage).toBeFocused(SHORT);
    await this.scene.pressTo(this.inspector.locator(selector), "Tab", 150);
    await this.shown();
  }
  /** A typed field: written with Enter. */
  async type(selector: string, value: string) {
    await this.reach(selector);
    await this.inspector.locator(selector).fill(value);
    await this.scene.changes(() => this.page.keyboard.press("Enter"));
    await expect(this.inspector.locator(selector)).toBeFocused(SHORT);
    await this.shown();
    this.count++;
    await this.canvas();
  }
  /** A choice field: Enter opens it, ↓ to the option, Enter picks it. */
  async choose(selector: string, option: string) {
    await this.reach(selector);
    const trigger = this.inspector.locator(selector);
    await this.page.keyboard.press("Enter");
    await expect(this.page.getByRole("listbox")).toBeVisible(SHORT);
    await this.scene.pressToName(option);
    await this.page.keyboard.press("Enter");
    await expect(this.page.getByRole("listbox")).toHaveCount(0, SHORT);
    // The drawn design may look the same (a heading is level 2 by default): the field says it.
    await expect(trigger).toHaveText(new RegExp(`^\\s*${option}\\s*▾\\s*$`), SHORT);
    await expect(this.inspector.locator(selector)).toBeFocused(SHORT);
    await this.shown();
    this.count++;
    await this.canvas();
  }
  /** A switch: Space turns it. */
  async toggle(selector: string) {
    await this.reach(selector);
    await this.scene.changes(() => this.page.keyboard.press("Space"));
    await this.shown();
    this.count++;
    await this.canvas();
  }
  /** A segmented choice of the layout fields: Tab into it, arrows to `value`, Space. */
  async segment(group: string, value: string) {
    await this.reach(`#${group} [data-rove]`);
    await this.scene.pressTo(
      this.inspector.locator(`#${group} [data-value="${value}"]`),
      "ArrowRight",
      6,
    );
    await this.scene.changes(() => this.page.keyboard.press("Space"));
    await this.shown();
    this.count++;
    await this.canvas();
  }

  /** The document, from the JSON view: Shift + Tab to its button, Enter, and Escape back. */
  async read(): Promise<Design> {
    const json = this.scene.bar.getByRole("button", { name: "JSON", exact: true });
    await this.scene.pressTo(json, "Shift+Tab", 250);
    await this.shown();
    await this.page.keyboard.press("Enter");
    const text = await this.page.locator("#wc-json").inputValue(SHORT);
    await this.page.keyboard.press("Escape");
    await expect(this.scene.stage).toBeVisible(SHORT);
    return JSON.parse(text) as Design;
  }
}

test("the Sign in template, built from a blank design by keyboard alone", async ({
  scene,
  page,
}) => {
  // Some five hundred key presses, each waited on: about 30 s in Chromium alone, the default
  // time, before WebKit's own threefold.
  test.slow();
  const keys = new Keys(scene);
  await scene.start();

  // A blank design, from the design menu.
  const menu = page.locator('.wc-docbar button[aria-haspopup="menu"]');
  await scene.pressTo(menu, "Tab", 60);
  await keys.shown();
  await page.keyboard.press("Enter");
  await scene.pressToName("New blank design");
  await page.keyboard.press("Enter");
  await expect(scene.status).toHaveText("New design “Untitled”", SHORT);
  await expect(menu).toBeFocused(SHORT);
  await keys.shown();
  keys.count++;

  // Into the canvas: the blank design's root is selected.
  await scene.pressTo(scene.stage, "Tab", 300);
  await keys.shown();
  await keys.selected("Stack");

  // The card, centred, as wide as its column up to 100 units.
  await keys.add("Card");
  await keys.choose("#wc-field-variant", "outlined");
  await keys.segment("wc-layout-width", "fixed");
  await keys.type("#wc-layout-width-amount", "100");
  await keys.segment("wc-layout-width-amount-unit", "percent");
  await keys.reach(".wc-layout-more > summary");
  await page.keyboard.press("Enter");
  await expect(keys.inspector.locator(".wc-layout-more")).toHaveAttribute("open", "", SHORT);
  await keys.shown();
  await keys.canvas();
  await keys.type("#wc-layout-maxWidth", "100");
  await keys.segment("wc-layout-align", "center");

  // Its header: a level-2 heading.
  await keys.walk(["ArrowRight"], "Card.header");
  await keys.add("Heading");
  await keys.choose("#wc-field-level", "2");
  await keys.text("Heading", "Sign in");

  // Its content: a stack with the welcome, two fields and the checkbox.
  await keys.walk(["ArrowLeft", "ArrowDown"], "Card.content");
  await keys.add("Stack");
  await keys.choose("#wc-field-gap", "4");
  await keys.add("Text");
  await keys.choose("#wc-field-color", "muted");
  await keys.text("Text", "Welcome back.");

  for (const [label, type] of [
    ["Email", "email"],
    ["Password", "password"],
  ] as const) {
    await keys.add("Field");
    await keys.walk(["ArrowRight", "ArrowDown"], "Field.description");
    await keys.change("Delete", "Field.label");
    await keys.text("Field.label", label);
    await keys.add("Input");
    await keys.choose("#wc-field-type", type);
    await keys.type("#wc-field-name", type);
    await keys.toggle("#wc-field-required");
    if (type === "email") await keys.type("#wc-field-placeholder", "you@example.com");
    else await keys.toggle("#wc-field-revealable");
  }

  // The checkbox goes at the end of the card's content, then into the stack before it.
  await keys.walk(["ArrowLeft", "ArrowLeft", "ArrowLeft"], "Card.content");
  await keys.add("Checkbox");
  await keys.change("Alt+ArrowRight", "Checkbox");
  await keys.type("#wc-field-label", "Remember me");
  await keys.type("#wc-field-name", "remember");

  // Its footer: the link, then the button moved before it.
  await keys.walk(["ArrowLeft", "ArrowLeft", "ArrowDown"], "Card.footer");
  await keys.add("Stack");
  await keys.choose("#wc-field-gap", "2");
  await keys.add("Link");
  await keys.type("#wc-field-href", "https://example.com/reset-password");
  await keys.text("Link", "Forgot your password?");
  await keys.add("Button");
  await keys.change("Alt+ArrowUp", "Button");
  await keys.choose("#wc-field-type", "submit");
  await keys.toggle("#wc-field-fullWidth");
  await keys.text("Button", "Sign in");

  const built = await keys.read();
  test.info().annotations.push({ type: "operations", description: String(keys.count) });
  // The engine is an ES module only, which a spec cannot `require`: imported where it is used.
  const { templateDocument } = await import("@weiui/composer-engine");
  expect(shape(built)).toEqual(shape(templateDocument("login", "en")));
});
