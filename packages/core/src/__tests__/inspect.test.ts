// @vitest-environment jsdom
/*
 * `inspect` over the markup each runtime renders: React, Vue and Svelte render plain elements
 * marked with `data-wui-component` / `data-part` and move a layer's content to the end of the page
 * (a portal, `Teleport`); Elements renders inside its `wui-*` element. Written here by hand, as
 * those runtimes render it; the runtimes' own pages are inspected in the behavior scenarios.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blueprints, planBlueprints } from "../blueprint";
import { inspectTable } from "../blueprint/inspect-table";
import { partChecks } from "../blueprint/plan";
import { resetDiagnostics } from "../diagnostics";
import { diagnosePart, type PartChecks, partProblems } from "../diagnostics-checks";
import {
  INSPECT_CHECK_CODES,
  INSPECT_CODES,
  type InspectProblem,
  inspect,
  inspectPage,
} from "../inspect";
import { inspectedComponents } from "../inspect.generated";
import { componentSpecs } from "../spec/spec.generated";

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  document.body.innerHTML = "";
});

const page = (html: string) => {
  document.body.innerHTML = html;
  return document.body;
};
const $ = (selector: string) => document.querySelector(selector) as Element;
const summary = (problems: readonly InspectProblem[]) =>
  problems.map((each) => `${each.code} ${each.component}.${each.part}`);

const dialog = (part: string, attrs = "") =>
  `data-wui-component="dialog" data-part="${part}" ${attrs}`;
const closeIcon = `<svg aria-hidden="true"></svg>`;

/** A dialog as React, Vue and Svelte render it: no root element, the content at the page's end. */
const portalDialog = (inside: string, id = "d1", trigger = "Edit") =>
  `<main><button id="t-${id}" ${dialog("trigger", `aria-controls="${id}" data-state="open"`)}>${trigger}</button></main>
   <dialog open id="${id}" ${dialog("content", 'role="dialog" data-state="open"')}>${inside}</dialog>`;

/** The same dialog as Elements renders it: in its `wui-dialog`, the content in place. */
const elementsDialog = (inside: string, id = "d1", trigger = "Edit") =>
  `<wui-dialog><button ${dialog("trigger", `aria-controls="${id}" data-state="open"`)}>${trigger}</button>
   <dialog open id="${id}" ${dialog("content", 'data-state="open"')}>${inside}</dialog></wui-dialog>`;

const named = `<h2 id="title" ${dialog("title")}>Profile</h2>`;

describe("the table", () => {
  const plans = planBlueprints(blueprints, componentSpecs, () => ["string"]);

  it("is what the blueprints give (pnpm spec:update writes it)", () => {
    expect(inspectedComponents).toEqual(inspectTable(plans, componentSpecs));
  });

  it("has every part of every blueprint that has development checks", () => {
    const checked = plans.flatMap((plan) =>
      plan.parts.flatMap((part) => {
        const diagnostics = partChecks(plan, part);
        return diagnostics ? [`${plan.name} ${JSON.stringify(diagnostics.checks)}`] : [];
      }),
    );
    const listed = inspectedComponents.flatMap((component) =>
      component.parts.map((part) => `${component.name} ${JSON.stringify(part.checks)}`),
    );
    expect(checked.length).toBeGreaterThan(40);
    expect(listed).toEqual(checked);
  });
});

describe.each([
  ["react, vue, svelte (portal)", portalDialog, (trigger: Element) => trigger],
  ["elements", elementsDialog, (trigger: Element) => trigger.closest("wui-dialog") as Element],
])("Dialog as %s renders it", (_, render, rootFor) => {
  it("WUI102: content with no title and no label, on the content, owned by its instance", () => {
    page(render("<p>No title</p>"));
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI102 Dialog.content"]);
    const [problem] = problems;
    expect(problem?.element).toBe($('[data-part="content"]'));
    expect(problem?.root).toBe(rootFor($('[data-part="trigger"]')));
    expect(problem?.message).toContain("The Dialog content has no accessible name");
    expect(problem?.message).toContain("render a <DialogTitle> inside the content");
  });

  it("WUI103: an icon-only close button, on the button, owned by its instance", () => {
    page(
      render(
        `${named}<button ${dialog("close")}>${closeIcon}</button>`.replace(
          'role="dialog"',
          'role="dialog" aria-labelledby="title"',
        ),
      ),
    );
    $('[data-part="content"]').setAttribute("aria-labelledby", "title");
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI103 Dialog.close"]);
    expect(problems[0]?.element).toBe($('[data-part="close"]'));
    expect(problems[0]?.root).toBe(rootFor($('[data-part="trigger"]')));
    expect(problems[0]?.message).toContain("This DialogClose has no accessible name");
  });

  it("a whole dialog finds nothing", () => {
    page(render(`${named}<button ${dialog("close")} aria-label="Close">${closeIcon}</button>`));
    $('[data-part="content"]').setAttribute("aria-labelledby", "title");
    expect(inspect(document)).toEqual([]);
  });

  it("a dialog in a dialog: each problem is owned by its own instance", () => {
    const inner = render("<p>Inner, unnamed</p>", "d2", closeIcon);
    page(render(`${named}${inner}`));
    $("#d1").setAttribute("aria-labelledby", "title");
    const problems = inspect(document);
    expect(summary(problems).sort()).toEqual(["WUI102 Dialog.content", "WUI103 Dialog.trigger"]);
    const innerTrigger = $('[aria-controls="d2"]');
    for (const problem of problems) expect(problem.root).toBe(rootFor(innerTrigger));
    expect(problems.find((each) => each.code === "WUI102")?.element).toBe($("#d2"));
  });
});

describe("other parts", () => {
  it("WUI104: an input with no label, owned by its group; a labelled one finds nothing", () => {
    page(
      `<div class="wui-input" data-wui-component="input" data-part="group"><input data-wui-component="input" data-part="input"></div>
       <div data-wui-component="input" data-part="group"><input aria-label="Search" data-wui-component="input" data-part="input"></div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI104 Input.input"]);
    expect(problems[0]?.root).toBe($(".wui-input"));
    expect(problems[0]?.message).toContain("This Input has no label");
  });

  it("WUI104 counts readable image alternatives in labels but ignores hidden and blank ones", () => {
    page(
      ["<img alt='Search'>", "<img alt='  '>", "<span aria-hidden='true'><img alt='Search'></span>"]
        .map(
          (image, i) =>
            `<label>${image}<input id="search-${i}" data-wui-component="input" data-part="input"></label>`,
        )
        .join(""),
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI104 Input.input", "WUI104 Input.input"]);
    expect(problems.map((p) => p.element.id)).toEqual(["search-1", "search-2"]);
  });

  it("WUI104 in a Switch and a Checkbox, which mark their control alike, names each", () => {
    page(
      `<wui-switch><div class="wui-switch" data-wui-component="checkbox" data-part="root"><input type="checkbox" role="switch" data-wui-component="checkbox" data-part="control"></div></wui-switch>
       <label class="wui-checkbox" data-wui-component="checkbox" data-part="root"><input id="empty" type="checkbox" data-wui-component="checkbox" data-part="control">  </label>
       <label class="wui-checkbox" data-wui-component="checkbox" data-part="root"><input type="checkbox" data-wui-component="checkbox" data-part="control">Subscribe</label>
       <div class="wui-checkbox" data-wui-component="checkbox" data-part="root"><input id="bare" type="checkbox" data-wui-component="checkbox" data-part="control"></div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI104 Switch.control",
      "WUI104 Checkbox.control",
      "WUI104 Checkbox.control",
    ]);
    // The nearest of the two: the root part's element, inside the `wui-switch`.
    expect(problems[0]?.root).toBe($(".wui-switch"));
    expect(problems[1]?.element).toBe($("#empty"));
    expect(problems[1]?.root).toBe($("#empty").parentElement);
    expect(problems[2]?.element).toBe($("#bare"));
    expect(problems[2]?.root).toBe($("#bare").parentElement);
  });

  it("WUI108: a tooltip trigger the keyboard cannot reach; a button finds nothing", () => {
    page(
      `<span id="a" data-wui-component="tooltip" data-part="trigger">Help</span>
       <button data-wui-component="tooltip" data-part="trigger">Help</button>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI108 Tooltip.trigger"]);
    expect(problems[0]?.element).toBe($("#a"));
    expect(problems[0]?.root).toBe($("#a"));
  });

  it("WUI104 distinguishes a readable label from an empty or missing association on the actual control", () => {
    page(
      `<label for="city">City</label><input id="city" data-wui-component="input" data-part="input">
       <label id="field-label">Quantity</label><div data-wui-component="input-number" data-part="root">
         <input data-part="input" aria-labelledby="field-label" type="number">
       </div>
       <div id="name-empty"> </div><input id="empty-name" data-wui-component="input" data-part="input" aria-labelledby="name-empty">
       <input id="unresolved" data-wui-component="input" data-part="input" aria-labelledby="missing">
       <div id="range" data-wui-component="slider" data-part="root">
         <span data-part="thumb" role="slider" aria-label="Minimum"></span>
         <span id="maximum" data-part="thumb" role="slider"></span>
       </div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI104 Input.input",
      "WUI104 Input.input",
      "WUI104 Slider.root",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual([
      "empty-name",
      "unresolved",
      "maximum",
    ]);
    expect(problems[2]?.root).toBe($("#range"));
  });

  it("WUI102 distinguishes dialog and alertdialog surfaces from other popups", () => {
    page(
      `<div id="popover" data-wui-component="popover" data-part="content" role="dialog"></div>
       <div data-wui-component="popover" data-part="content" role="menu"></div>
       <div id="command" data-wui-component="command-palette" data-part="root" role="dialog"></div>
       <div id="confirmation" data-wui-component="confirmation" data-part="root" role="alertdialog"></div>
       <div data-wui-component="confirmation" data-part="root" role="alertdialog" aria-label="Remove item?"></div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI102 Popover.content",
      "WUI102 CommandPalette.root",
      "WUI102 Confirmation.root",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual(["popover", "command", "confirmation"]);
  });

  it("WUI109 reports the missing image alternative once and accepts explicit decorative intent", () => {
    page(
      `<span class="wui-avatar" id="avatar"><img id="missing" class="wui-avatar__image"></span>
       <span class="wui-avatar"><img id="fallback" class="wui-avatar__image" alt="" data-alt-missing></span>
       <span class="wui-avatar"><img id="blank-alt" class="wui-avatar__image" alt="  "></span>
       <span class="wui-avatar"><img class="wui-avatar__image" alt=""></span>
       <span class="wui-avatar"><img class="wui-avatar__image" alt="Portrait of Lee"></span>
       <span class="wui-avatar"><img class="wui-avatar__image" aria-hidden="true"></span>
       <div data-wui-component="streaming-text" data-part="root"><img id="stream" data-part="image"></div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI109 Avatar.root",
      "WUI109 Avatar.root",
      "WUI109 Avatar.root",
      "WUI109 StreamingText.root",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual([
      "missing",
      "fallback",
      "blank-alt",
      "stream",
    ]);
    expect(problems[0]?.root).toBe($("#avatar"));
  });

  it("WUI110 warns for a positive duration with an action or at least 80 Unicode code points", () => {
    const toast = (id: string, duration: number, content: string) =>
      `<div id="${id}" data-wui-component="toast" data-part="root" data-duration="${duration}">${content}</div>`;
    const action = '<button data-part="action">Undo</button>';
    const content = (length: number) => `<p data-part="description">${"𠮷".repeat(length)}</p>`;
    page(
      `${toast("action", 5000, action)}${toast("short", 5000, content(79))}
       ${toast("long", 5000, content(80))}${toast("persistent", 0, action + content(80))}
       ${toast("combined", 5000, `<h3 data-part="title">${"x".repeat(39)} </h3><p data-part="description"> ${"y".repeat(40)}</p>`)}`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI110 Toast.root",
      "WUI110 Toast.root",
      "WUI110 Toast.root",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual(["action", "long", "combined"]);
    expect(problems[0]?.message).toContain("5000 ms with an action");
    expect(problems[1]?.message).toContain("5000 ms with long content");
  });

  it("WUI111 compares visible text with the explicit name and its source", () => {
    page(
      `<button id="different" class="wui-button" aria-label="Discard">Save</button>
       <button class="wui-button" aria-label="Add Stack" aria-describedby="hint"><span>Stack</span><span id="hint">Arrange items</span></button>
       <button class="wui-button" aria-label="SAVE  changes to profile">Save changes</button>
       <span id="reference">Remove</span><button id="referenced" class="wui-button" aria-labelledby="reference" aria-label="Save">Save</button>
       <button class="wui-button" aria-label="Save">Save<span aria-hidden="true">✕</span></button>
       <label for="given-name">Given name</label><input id="given-name" aria-label="Family name" data-wui-component="input" data-part="input">
       <label for="quantity">Quantity</label><div data-wui-component="input-number" data-part="root"><input id="quantity" data-part="input" aria-label="Price"></div>
       <button role="combobox" aria-label="City" data-wui-component="select" data-part="trigger">Paris</button>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI111 Button.root",
      "WUI111 Button.root",
      "WUI111 Input.input",
      "WUI111 InputNumber.root",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual([
      "different",
      "referenced",
      "given-name",
      "quantity",
    ]);
    expect(problems[0]?.message).toContain('shows "Save" but aria-label names it "Discard"');
    expect(problems[1]?.message).toContain('shows "Save" but aria-labelledby names it "Remove"');
  });

  it("WUI103: a Button whose only content is in its hidden icon slots, a named image too", () => {
    const icon = (inside: string) =>
      `<span class="wui-button-icon" aria-hidden="true">${inside}</span>`;
    page(
      `<button id="glyph" class="wui-button wui-button--icon-only">${icon("✕")}<span class="wui-button-label"></span></button>
       <button id="image" class="wui-button wui-button--icon-only">${icon('<svg><title>Close</title></svg><img alt="Close">')}</button>
       <button class="wui-button wui-button--icon-only" aria-label="Close">${icon("✕")}</button>
       <button class="wui-button">${icon("★")}<span class="wui-button-label">Save</span>${icon("→")}</button>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI103 Button.root", "WUI103 Button.root"]);
    expect(problems.map((each) => each.element.id)).toEqual(["glyph", "image"]);
  });

  it("WUI103 finds an unnamed choice on its actual role, once per item", () => {
    page(
      `<div data-wui-component="menu" data-part="content" role="menu">
         <div id="menu-item" data-wui-component="menu" data-part="item" role="menuitem">${closeIcon}</div>
         <div id="menu-checkbox" data-wui-component="menu" data-part="item" role="menuitemcheckbox">${closeIcon}</div>
         <div id="menu-radio" data-wui-component="menu" data-part="item" role="menuitemradio">${closeIcon}</div>
         <div data-wui-component="menu" data-part="item" role="menuitemradio" aria-label="Edit">${closeIcon}</div>
       </div>
       <div data-wui-component="select" data-part="root">
         <div id="option" data-wui-component="select" data-part="item" role="option">${closeIcon}</div>
         <div data-wui-component="select" data-part="item" role="option">France</div>
       </div>
       <div data-wui-component="tree-view" data-part="root" role="tree">
         <div id="tree-item" role="treeitem">${closeIcon}</div>
         <div role="treeitem" aria-label="Documents">${closeIcon}</div>
       </div>
       <button id="tab" data-wui-component="tabs" data-part="trigger" role="tab">${closeIcon}</button>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual([
      "WUI103 Menu.item",
      "WUI103 Menu.item",
      "WUI103 Menu.item",
      "WUI103 Select.item",
      "WUI103 TreeView.root",
      "WUI103 Tabs.trigger",
    ]);
    expect(problems.map((each) => each.element.id)).toEqual([
      "menu-item",
      "menu-checkbox",
      "menu-radio",
      "option",
      "tree-item",
      "tab",
    ]);
    expect(problems[1]?.message).toContain("MenuCheckboxItem");
    expect(problems[2]?.message).toContain("MenuRadioItem");
  });

  it("a menu in a menu: the submenu's unnamed trigger is the submenu's", () => {
    const menu = (part: string, attrs = "") =>
      `data-wui-component="menu" data-part="${part}" ${attrs}`;
    page(
      `<wui-menu id="outer"><button ${menu("trigger", 'aria-controls="m1"')}>File</button>
         <div id="m1" role="menu" ${menu("content", 'data-state="open"')}>
           <wui-menu id="inner"><button ${menu("trigger", 'aria-controls="m2"')}>${closeIcon}</button>
             <div id="m2" role="menu" ${menu("content", 'data-state="open"')}></div></wui-menu>
         </div></wui-menu>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI103 Menu.trigger"]);
    expect(problems[0]?.root).toBe($("#inner"));
  });

  it("a part with no data-part is found by its class, only on its own tag", () => {
    page(
      `<nav class="wui-app-bar"><button class="wui-app-bar__link">${closeIcon}</button><a class="wui-app-bar__link" href="/">${closeIcon}</a></nav>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI103 AppBar.link"]);
    expect(problems[0]?.root).toBe($(".wui-app-bar"));
  });

  it("a closed layer is not checked, nor anything hidden", () => {
    page(
      `<wui-dialog><button ${dialog("trigger", 'aria-controls="d1"')}>Edit</button>
       <dialog id="d1" hidden ${dialog("content", 'data-state="closed"')}><button ${dialog("close")}></button></dialog></wui-dialog>
       <div data-wui-component="popover" data-part="content" role="dialog" data-state="closed"><button data-wui-component="popover" data-part="close"></button></div>`,
    );
    expect(inspect(document)).toEqual([]);
  });
});

describe("inspect itself", () => {
  it("reviews named regions and heading jumps separately from component checks", () => {
    page(
      '<h1 id="top">Shop</h1><nav aria-labelledby="top"></nav><nav aria-label="Shop"></nav><nav></nav><main><header>Header</header><div hidden><h2>Hidden</h2></div><div role="heading" aria-level="3">Offers</div></main>',
    );
    expect(inspectPage(document).map(({ kind, element }) => [kind, element.tagName])).toEqual([
      ["heading-level", "DIV"],
      ["landmark-name", "NAV"],
      ["landmark-name", "NAV"],
    ]);
    expect(inspectPage(document.querySelector("main") as Element)).toEqual([]);
  });
  it("prints nothing, changes nothing, and inspects the element it is given", () => {
    const body = page(portalDialog("<p>No title</p>"));
    const before = body.innerHTML;
    expect(summary(inspect($('[data-part="content"]')))).toEqual(["WUI102 Dialog.content"]);
    expect(inspect($("main"))).toEqual([]);
    expect(body.innerHTML).toBe(before);
    expect(warn).not.toHaveBeenCalled();
  });

  it("says what the runtimes print for the same element", () => {
    page(portalDialog(`<button ${dialog("close")}>${closeIcon}</button>`));
    const problems = inspect(document);
    expect(problems.map((each) => each.code)).toEqual(["WUI102", "WUI103"]);
    diagnosePart($('[data-part="content"]'), { overlay: ["Dialog", "DialogTitle"] });
    diagnosePart($('[data-part="close"]'), { name: "DialogClose" });
    expect(warn.mock.calls.map((call: unknown[]) => call[0])).toEqual(
      problems.map(
        (each) =>
          `[WeiUI ${each.code}] ${each.message} See /docs/diagnostics#${each.code.toLowerCase()}`,
      ),
    );
  });
});

describe("the codes it can report", () => {
  /** For each kind of check, an element that fails it. */
  const failing: Record<keyof PartChecks, [html: string, checks: PartChecks]> = {
    overlay: ['<div role="dialog"></div>', { overlay: ["Dialog"] }],
    name: [`<button>${closeIcon}</button>`, { name: "Button" }],
    label: ["<input>", { label: "Input" }],
    trigger: ["<span>Help</span>", { trigger: true }],
    image: ["<img>", { image: "AvatarImage" }],
    timing: [
      '<div data-duration="5000"><button data-part="action">Undo</button></div>',
      { timing: "Toast" },
    ],
    visible: ['<button aria-label="Discard">Save</button>', { visible: "Button" }],
  };

  it("each kind of check reports its own code from the exported table, and no other", () => {
    for (const [kind, [html, checks]] of Object.entries(failing)) {
      const element = page(html).firstElementChild as Element;
      expect(partProblems(element, checks).map((each) => each.code)).toEqual([
        INSPECT_CHECK_CODES[kind as keyof PartChecks],
      ]);
    }
    expect(Object.keys(INSPECT_CHECK_CODES).sort()).toEqual(Object.keys(failing).sort());
    expect(INSPECT_CODES).toEqual(Object.values(INSPECT_CHECK_CODES));
    expect(new Set(INSPECT_CODES).size).toBe(INSPECT_CODES.length);
    expect(Object.isFrozen(INSPECT_CODES) && Object.isFrozen(INSPECT_CHECK_CODES)).toBe(true);
  });

  it("every kind of check is on some part of the table, so every code can be reported", () => {
    const used = new Set(
      inspectedComponents.flatMap((each) => each.parts.flatMap((part) => Object.keys(part.checks))),
    );
    expect([...used].sort()).toEqual(Object.keys(INSPECT_CHECK_CODES).sort());
  });

  it("a page with every problem reports exactly INSPECT_CODES", () => {
    page(
      `${portalDialog(`<button ${dialog("close")}>${closeIcon}</button>`)}
       <div data-wui-component="input" data-part="group"><input data-wui-component="input" data-part="input"></div>
       <span data-wui-component="tooltip" data-part="trigger">Help</span>
       <span class="wui-avatar"><img class="wui-avatar__image"></span>
       <div data-wui-component="toast" data-part="root" data-duration="5000"><button data-part="action">Undo</button></div>
       <button class="wui-button" aria-label="Discard">Save</button>`,
    );
    const reported = [...new Set(inspect(document).map((each) => each.code))].sort();
    expect(reported).toEqual([...INSPECT_CODES].sort());
  });
});
