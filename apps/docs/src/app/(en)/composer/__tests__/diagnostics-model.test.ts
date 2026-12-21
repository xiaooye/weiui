import { createDocument, type Document } from "@weiui/composer-engine";
import { DIAGNOSTIC_CODES } from "@weiui/core";
import { INSPECT_CHECK_CODES, INSPECT_CODES, inspect } from "@weiui/core/inspect";
import { describe, expect, it } from "vitest";
import { messagesOf } from "../../../../i18n";
import {
  closedLayers,
  type Diagnosed,
  diagnose,
  fieldFor,
  handoffOf,
  inside,
  ofRevision,
  type Problem,
  shownOf,
  treeOrder,
} from "../diagnostics-model";
import { nodeOf } from "../model";

/** A root holding a row (a button, an input) and a button after it; children listed out of order. */
const DOC: Document = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "save", component: "Button", children: "" },
    { id: "email", component: "Input", props: { placeholder: "Email" } },
    { id: "close", component: "Button", children: "" },
    { id: "row", component: "Stack", props: { direction: "row" }, children: ["close", "email"] },
    { id: "root", component: "Stack", children: ["row", "save"] },
  ],
} as Document;

/** The design as the canvas draws it: an element per node, `data-genui-node` on it. */
function drawn(): { page: HTMLElement; design: HTMLElement } {
  const page = document.createElement("div");
  page.innerHTML = `
    <button id="outside" class="wui-button"></button>
    <div class="wc-design">
      <div data-genui-node="root">
        <div data-genui-node="row">
          <button data-genui-node="close" class="wui-button"></button>
          <input data-genui-node="email" data-wui-component="input" data-part="input" placeholder="Email">
        </div>
        <button data-genui-node="save" class="wui-button"></button>
        <button data-genui-node="ghost" class="wui-button"></button>
      </div>
    </div>`;
  document.body.append(page);
  return { page, design: page.querySelector(".wc-design") as HTMLElement };
}

const problem = (
  root: Element,
  code: Problem["code"],
  component = "Button",
  part = "root",
): Problem => ({
  code,
  message: `${code} message`,
  root,
  component,
  part,
});

describe("diagnose", () => {
  it("gives each problem to its node, in the layer tree's order and then by code", () => {
    const { page, design } = drawn();
    const at = (id: string) => design.querySelector(`[data-genui-node="${id}"]`) as Element;
    const found = diagnose(
      [
        problem(at("save"), "WUI103"),
        problem(at("email"), "WUI104", "Input", "input"),
        problem(at("close"), "WUI108"),
        problem(at("close"), "WUI103"),
      ],
      design,
      DOC,
      "en",
    );
    expect(found.map((each) => `${each.nodeId} ${each.code}`)).toEqual([
      "close WUI103",
      "close WUI108",
      "email WUI104",
      "save WUI103",
    ]);
    expect(found[0]).toEqual({
      nodeId: "close",
      code: "WUI103",
      component: "Button",
      part: "root",
      message: "WUI103 message",
      docs: "/docs/diagnostics#wui103",
    });
    page.remove();
  });

  it("leaves out what no node of the design holds, and repeats", () => {
    const { page, design } = drawn();
    const found = diagnose(
      [
        problem(page.querySelector("#outside") as Element, "WUI103"),
        // Drawn in the design, but not a node the document has.
        problem(design.querySelector('[data-genui-node="ghost"]') as Element, "WUI103"),
        problem(design.querySelector('[data-genui-node="save"]') as Element, "WUI103"),
        problem(design.querySelector('[data-genui-node="save"]') as Element, "WUI103"),
      ],
      design,
      DOC,
      "zh",
    );
    expect(found.map((each) => each.nodeId)).toEqual(["save"]);
    expect(found[0]?.docs).toBe("/zh/docs/diagnostics#wui103");
    page.remove();
  });

  it("takes what Core's inspect reports over a whole page", () => {
    const { page, design } = drawn();
    const found = diagnose(inspect(document), design, DOC, "en");
    expect(found.map((each) => `${each.nodeId} ${each.code}`)).toEqual([
      "close WUI103",
      "email WUI104",
      "save WUI103",
    ]);
    page.remove();
  });
});

describe("a result", () => {
  const result: Diagnosed = { revision: "a", diagnostics: [], closed: [] };
  /** `DOC`'s problems as a run on revision "a" found them: close's name, email's label. */
  const found: Diagnosed = {
    revision: "a",
    diagnostics: [
      { nodeId: "close", code: "WUI103", component: "Button", part: "root", message: "", docs: "" },
      { nodeId: "email", code: "WUI104", component: "Input", part: "input", message: "", docs: "" },
    ],
    closed: ["close"],
  };
  /** `DOC` edited: the save button's text written, so another revision with the same nodes. */
  const edited = {
    ...DOC,
    nodes: DOC.nodes.map((node) => (node.id === "save" ? { ...node, children: "Save" } : node)),
  } as Document;

  it("is shown, after an edit, as it was until the next one comes", () => {
    // Revision "b" is not checked yet: the last result stands, the very same object.
    expect(shownOf(found, edited)).toBe(found);
    expect(shownOf(undefined, edited)).toBeUndefined();
  });
  it("shows nothing of a node the document no longer has", () => {
    const removed = {
      ...DOC,
      nodes: DOC.nodes
        .filter((node) => node.id !== "close")
        .map((node) => (node.id === "row" ? { ...node, children: ["email"] } : node)),
    } as Document;
    const shown = shownOf(found, removed);
    expect(shown?.diagnostics.map((each) => each.nodeId)).toEqual(["email"]);
    expect(shown?.closed).toEqual([]);
    // Still the result of the revision it was worked out from.
    expect(shown?.revision).toBe("a");
  });
  it("goes with a document only for the revision it was worked out from", () => {
    expect(ofRevision(result, "a")).toBe(result);
    expect(ofRevision(found, "b")).toBeUndefined();
    expect(ofRevision(undefined, "a")).toBeUndefined();
  });
  it("goes to an agent as one line of JSON with its revision, empty or not checked", () => {
    expect(JSON.parse(handoffOf("a", []))).toEqual({ revision: "a", diagnostics: [] });
    expect(JSON.parse(handoffOf("a", null))).toEqual({ revision: "a", diagnostics: null });
    expect(handoffOf("a", [])).not.toContain("\n");
  });
});

describe("the codes", () => {
  it("are Core's, each with what it means and how to fix it in both languages", () => {
    for (const code of INSPECT_CODES) {
      expect(DIAGNOSTIC_CODES).toHaveProperty(code);
      for (const locale of ["en", "zh"] as const) {
        const text = messagesOf(locale).composer.diagnostics.codes[code];
        expect(text.what, `${locale} ${code}`).not.toBe("");
        expect(text.fix, `${locale} ${code}`).not.toBe("");
      }
    }
    expect(INSPECT_CODES).toEqual([
      "WUI102",
      "WUI103",
      "WUI104",
      "WUI108",
      "WUI109",
      "WUI110",
      "WUI111",
    ]);
    expect(Object.keys(messagesOf("zh").composer.diagnostics.codes).sort()).toEqual(
      [...INSPECT_CODES].sort(),
    );
  });
});

describe("the tree", () => {
  it("is ordered as the layers list it", () => {
    expect(treeOrder(DOC)).toEqual(["root", "row", "close", "email", "save"]);
  });
  it("counts what is inside a node", () => {
    const counts = new Map([
      ["close", 1],
      ["email", 2],
      ["save", 1],
    ]);
    expect(inside(DOC, "row", counts)).toBe(3);
    expect(inside(DOC, "root", counts)).toBe(4);
    expect(inside(DOC, "save", counts)).toBe(0);
  });
  it("names the closed overlays the canvas does not draw", () => {
    const doc = createDocument("en");
    expect(closedLayers(doc)).toEqual([]);
    const withDialog = {
      ...DOC,
      nodes: [
        ...DOC.nodes.filter((node) => node.id !== "root"),
        { id: "root", component: "Stack", children: ["row", "save", "dialog", "open"] },
        { id: "dialog", component: "Dialog", children: [] },
        { id: "open", component: "Dialog", props: { open: true }, children: [] },
      ],
    } as Document;
    expect(closedLayers(withDialog)).toEqual(["dialog"]);
  });
});

describe("the field that fixes a problem", () => {
  const of = (id: string) => nodeOf(DOC, id) as NonNullable<ReturnType<typeof nodeOf>>;
  const diagnostic = (code: string, component: string) => ({
    nodeId: "",
    code,
    component,
    part: "root",
    message: "",
    docs: "",
  });
  it("is the label written as aria-label, or the node's text", () => {
    expect(fieldFor(of("email"), diagnostic(INSPECT_CHECK_CODES.label, "Input"))).toBe(
      "wc-field-label",
    );
    expect(fieldFor(of("close"), diagnostic(INSPECT_CHECK_CODES.name, "Button"))).toBe(
      "wc-content",
    );
  });
  it("is none for a problem no name fixes, or another component's", () => {
    expect(
      fieldFor(of("close"), diagnostic(INSPECT_CHECK_CODES.trigger, "Tooltip")),
    ).toBeUndefined();
    expect(
      fieldFor(of("close"), diagnostic(INSPECT_CHECK_CODES.overlay, "Dialog")),
    ).toBeUndefined();
  });
});
