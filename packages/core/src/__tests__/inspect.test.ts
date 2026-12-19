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
import { INSPECT_CHECK_CODES, INSPECT_CODES, type InspectProblem, inspect } from "../inspect";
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

  it("WUI104 in a Switch and a Checkbox, which mark their control alike, names each", () => {
    page(
      `<wui-switch><div class="wui-switch" data-wui-component="checkbox" data-part="root"><input type="checkbox" role="switch" data-wui-component="checkbox" data-part="control"></div></wui-switch>
       <label class="wui-checkbox" data-wui-component="checkbox" data-part="root"><input type="checkbox" data-wui-component="checkbox" data-part="control"></label>
       <div class="wui-checkbox" data-wui-component="checkbox" data-part="root"><input id="bare" type="checkbox" data-wui-component="checkbox" data-part="control"></div>`,
    );
    const problems = inspect(document);
    expect(summary(problems)).toEqual(["WUI104 Switch.control", "WUI104 Checkbox.control"]);
    // The nearest of the two: the root part's element, inside the `wui-switch`.
    expect(problems[0]?.root).toBe($(".wui-switch"));
    expect(problems[1]?.element).toBe($("#bare"));
    expect(problems[1]?.root).toBe($("#bare").parentElement);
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
       <span data-wui-component="tooltip" data-part="trigger">Help</span>`,
    );
    const reported = [...new Set(inspect(document).map((each) => each.code))].sort();
    expect(reported).toEqual([...INSPECT_CODES].sort());
  });
});
