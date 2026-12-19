import {
  apply,
  type Box,
  type Command,
  type Component,
  childrenOf,
  components,
  createDocument,
  type Document,
  edit,
  holdsText,
  isContainer,
  openEditor,
  renderPlan,
  starter,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import { DEFAULT_VALUES } from "../../themes/lib/theme-state";
import {
  addedRoots,
  afterRemoval,
  changedNodes,
  clampZoom,
  clipOf,
  codeFor,
  dropLine,
  duplicateAll,
  emptyTargets,
  extended,
  fileNameOf,
  firstAdded,
  holdsContent,
  inMarquee,
  integrationsOf,
  isTyping,
  measureBoxes,
  moveAll,
  nearestShift,
  nodeOf,
  order,
  pasteAt,
  readClip,
  removeAll,
  revealed,
  siblingsOf,
  stepAll,
  summariesFrom,
  themeValuesOf,
  toggled,
  topmost,
  undrawn,
  zoomStep,
} from "../model";

/** A root stack holding a, b, c, d (texts) and a box holding e. */
function sample(): Document {
  const blank = createDocument("en", "blank");
  const root = blank.root;
  const commands: Command[] = [
    ...["a", "b", "c", "d"].map(
      (id, index): Command => ({
        type: "insert",
        component: "Text",
        id,
        at: { parent: root, index },
        text: id,
      }),
    ),
    { type: "insert", component: "Stack", id: "box", at: { parent: root, index: 4 } },
    { type: "insert", component: "Text", id: "e", at: { parent: "box", index: 0 }, text: "e" },
  ];
  const result = apply(openEditor(blank), commands);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.editor.doc;
}
const run = (doc: Document, commands: readonly Command[]) => {
  const result = apply(openEditor(doc), commands);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result;
};
const kids = (doc: Document, id: string) => childrenOf(nodeOf(doc, id) as never);

describe("the selection", () => {
  it("keeps only top nodes, in document order", () => {
    const doc = sample();
    expect(order(doc).slice(1)).toEqual(["a", "b", "c", "d", "box", "e"]);
    expect(topmost(doc, ["e", "box", "b"])).toEqual(["b", "box"]);
  });

  it("toggles and extends with the clicked node first", () => {
    const doc = sample();
    expect(toggled(["a"], "c")).toEqual(["c", "a"]);
    expect(toggled(["c", "a"], "c")).toEqual(["a"]);
    expect(extended(doc, ["a"], "c").sort()).toEqual(["a", "b", "c"]);
    expect(extended(doc, ["a"], "c")[0]).toBe("c");
    expect(siblingsOf(doc, "b")).toEqual(["a", "b", "c", "d", "box"]);
    expect(siblingsOf(doc, doc.root)).toEqual(["a", "b", "c", "d", "box"]);
  });

  it("takes in the nodes a marquee holds wholly, never the root", () => {
    const doc = sample();
    const boxes = new Map<string, Box>([
      [doc.root, { left: 0, top: 0, right: 100, bottom: 100 }],
      ["a", { left: 0, top: 0, right: 100, bottom: 10 }],
      ["b", { left: 0, top: 10, right: 100, bottom: 20 }],
      ["box", { left: 0, top: 40, right: 100, bottom: 60 }],
      ["e", { left: 0, top: 40, right: 100, bottom: 50 }],
    ]);
    expect(inMarquee(doc, boxes, { left: -1, top: 5, right: 101, bottom: 61 })).toEqual([
      "b",
      "box",
    ]);
  });
});

describe("batches over the selection", () => {
  it("removes each top node once and selects a sibling that stays", () => {
    const doc = sample();
    expect(removeAll(doc, ["b", "c", doc.root])).toEqual([
      { type: "remove", id: "b" },
      { type: "remove", id: "c" },
    ]);
    expect(afterRemoval(doc, ["b", "c"])).toBe("d");
    expect(afterRemoval(doc, ["d", "box"])).toBe("c");
    const next = run(doc, removeAll(doc, ["b", "c"])).editor.doc;
    expect(kids(next, next.root)).toEqual(["a", "d", "box"]);
  });

  it("moves several nodes side by side, in one batch", () => {
    const doc = sample();
    const next = run(doc, moveAll(doc, ["d", "b"], { parent: "box", index: 0 })).editor.doc;
    expect(kids(next, "box")).toEqual(["b", "d", "e"]);
    const back = run(doc, moveAll(doc, ["c", "a"], { parent: doc.root, index: 5 })).editor.doc;
    expect(kids(back, back.root)).toEqual(["b", "d", "box", "a", "c"]);
  });

  it("steps a group up and down as a whole", () => {
    const doc = sample();
    const up = stepAll(doc, ["b", "c"], "previous") ?? [];
    expect(kids(run(doc, up).editor.doc, doc.root)).toEqual(["b", "c", "a", "d", "box"]);
    const down = stepAll(doc, ["b", "c"], "next") ?? [];
    expect(kids(run(doc, down).editor.doc, doc.root).slice(0, 4)).toEqual(["a", "d", "b", "c"]);
  });

  it("duplicates each top node right after itself, with fresh ids", () => {
    const doc = sample();
    const result = run(doc, duplicateAll(doc, ["a", "box", "e"]));
    const ids = kids(result.editor.doc, doc.root);
    expect(ids).toHaveLength(7);
    expect(ids[0]).toBe("a");
    expect(ids[2]).toBe("b");
    const roots = addedRoots(result.changes);
    expect(roots).toHaveLength(2);
    expect(roots).not.toContain("a");
    expect(ids).toEqual(expect.arrayContaining(roots));
  });
});

describe("the clipboard", () => {
  it("round-trips subtrees and refuses foreign text", () => {
    const doc = sample();
    const items = readClip(clipOf(doc, ["box", "e", "a"]));
    expect(items?.map((item) => item.root)).toEqual(["a", "box"]);
    expect(items?.[1]?.nodes.map((node) => node.id)).toEqual(["box", "e"]);
    expect(readClip("hello")).toBeUndefined();
    expect(readClip(JSON.stringify({ format: "other", items: [] }))).toBeUndefined();
    expect(readClip(JSON.stringify({ format: "weiui-composer/subtrees", items: [{}] }))).toBe(
      undefined,
    );
  });

  it("pastes into a selection that takes it, otherwise after it", () => {
    const doc = sample();
    const items = readClip(clipOf(doc, ["a"])) ?? [];
    const into = pasteAt(doc, "box", items);
    expect(into[0]).toMatchObject({ type: "graft", at: { parent: "box", index: 1 } });
    const after = pasteAt(doc, "b", items);
    expect(after[0]).toMatchObject({ at: { parent: doc.root, index: 2 } });
    const pasted = run(doc, after);
    expect(addedRoots(pasted.changes)).toHaveLength(1);
    expect(changedNodes(pasted.editor.doc, pasted.changes)).toEqual(addedRoots(pasted.changes));
  });
});

describe("geometry", () => {
  it("scrolls by the least that shows a box, as scrollIntoView's nearest does", () => {
    // In view, or covering it: nothing.
    expect(nearestShift(20, 40, 0, 100)).toBe(0);
    expect(nearestShift(-10, 120, 0, 100)).toBe(0);
    // Past the end: its end meets the view's; before the start: its start meets the view's.
    expect(nearestShift(150, 180, 0, 100)).toBe(80);
    expect(nearestShift(-30, -10, 0, 100)).toBe(-30);
    // Larger than the view: the other edge meets.
    expect(nearestShift(50, 250, 0, 100)).toBe(50);
    expect(nearestShift(-250, 50, 0, 100)).toBe(-50);
  });

  it("measures a node that generates no box by what it draws", () => {
    const host = document.createElement("div");
    host.innerHTML =
      '<div data-genui-node="w" style="display: contents"><span style="display: contents"><i></i><b></b></span></div>';
    const rects: Record<string, Box> = {
      I: { left: 10, top: 10, right: 30, bottom: 20 },
      B: { left: 5, top: 15, right: 25, bottom: 40 },
    };
    for (const element of host.querySelectorAll("*")) {
      const box = rects[element.tagName] ?? { left: 0, top: 0, right: 0, bottom: 0 };
      element.getBoundingClientRect = () =>
        ({ ...box, width: box.right - box.left, height: box.bottom - box.top }) as DOMRect;
    }
    document.body.append(host);
    expect(measureBoxes(host).get("w")).toEqual({ left: 5, top: 10, right: 30, bottom: 40 });
    host.remove();
  });

  it("draws the drop line midway between neighbours, with the distance to each", () => {
    const doc = sample();
    const boxes = new Map<string, Box>([
      [doc.root, { left: 0, top: 0, right: 100, bottom: 200 }],
      ["a", { left: 0, top: 0, right: 100, bottom: 10 }],
      ["b", { left: 0, top: 30, right: 100, bottom: 40 }],
    ]);
    const found = dropLine(doc, boxes, { parent: doc.root, index: 1 }, false);
    expect(found?.gaps).toEqual({ previous: 10, next: 10 });
    expect(found?.line?.top).toBeCloseTo(18.5);
  });

  it("zooms in steps between 25 and 400 %", () => {
    expect(zoomStep(1, true)).toBe(1.25);
    expect(zoomStep(1, false)).toBe(0.75);
    expect(zoomStep(4, true)).toBe(4);
    expect(clampZoom(9)).toBe(4);
    expect(clampZoom(0.1)).toBe(0.25);
  });
});

describe("the rest", () => {
  it("knows a text field from a control", () => {
    const input = document.createElement("input");
    const box = document.createElement("input");
    box.type = "checkbox";
    const button = document.createElement("button");
    expect(isTyping(input)).toBe(true);
    expect(isTyping(box)).toBe(false);
    expect(isTyping(button)).toBe(false);
    expect(isTyping(document.createElement("textarea"))).toBe(true);
  });

  it("reads component summaries from a translated index, by catalog name only", () => {
    const found = summariesFrom(
      "- [Button](/docs/components/button) —— 操作与提交\n- [Nope](/x) —— 无\n* [Select](/docs/components/form) —— 下拉列表框\n",
    );
    expect(found).toEqual({ Button: "操作与提交", Select: "下拉列表框" });
  });
});

describe("revealing a node that has no box", () => {
  /** A blank document with `component` added from the palette under the root. */
  function added(component: Parameters<typeof starter>[1]): Document {
    let state = openEditor(createDocument("en", "blank"));
    for (const command of starter(state.doc, component, { parent: state.doc.root, index: 0 }))
      state = edit(state, command);
    return state.doc;
  }
  const of = (doc: Document, component: string) =>
    doc.nodes.find((node) => node.component === component)?.id ?? "";

  it("opens the overlay around a node of its content, in the canvas's copy only", () => {
    const doc = added("Dialog");
    const title = of(doc, "Dialog.title");
    const shown = revealed(doc, title);
    expect(nodeOf(shown, of(doc, "Dialog"))?.props?.open).toBe(true);
    expect(nodeOf(doc, of(doc, "Dialog"))?.props?.open).not.toBe(true);
  });

  it("opens a node that is itself closed (a palette), and keeps one already open as it is", () => {
    const doc = added("CommandPalette");
    const palette = of(doc, "CommandPalette");
    expect(nodeOf(revealed(doc, palette), palette)?.props?.open).toBe(true);
    const open = revealed(doc, palette);
    expect(revealed(open, palette)).toBe(open);
  });

  it("still starts a tab's owner at the panel shown", () => {
    const doc = added("Tabs");
    const panel = doc.nodes.filter((node) => node.component === "Tabs.content").at(-1);
    const shown = revealed(doc, panel?.id ?? "");
    expect(nodeOf(shown, of(doc, "Tabs"))?.props?.value ?? panel?.props?.value).toBe(
      panel?.props?.value,
    );
  });
});

describe("firstAdded", () => {
  it("is the inserted node, or the grafted subtree's top node", () => {
    const doc = createDocument("en", "blank");
    const at = { parent: doc.root, index: 0 };
    expect(firstAdded(starter(doc, "Button", at))).toBe("n1");
    const grafted = starter(doc, "AspectRatio", at);
    expect(grafted[0]?.type).toBe("graft");
    expect(firstAdded(grafted)).toBe("n1");
    expect(firstAdded([])).toBeUndefined();
  });
});

describe("themeValuesOf", () => {
  it("fills what the theme leaves out with the defaults", () => {
    expect(themeValuesOf(undefined)).toBe(DEFAULT_VALUES);
    expect(themeValuesOf({ brand: "#0f766e", radius: 0, fonts: { mono: "monospace" } })).toEqual({
      ...DEFAULT_VALUES,
      brand: "#0f766e",
      radius: "0",
      mono: "monospace",
    });
  });
});

describe("fileNameOf", () => {
  it("keeps a name a file system takes and ends in .json", () => {
    expect(fileNameOf("Sign in")).toBe("Sign in.json");
    expect(fileNameOf("设置")).toBe("设置.json");
    expect(fileNameOf('a/b:c*"d"')).toBe("a-b-c-d.json");
    expect(fileNameOf(" .. ")).toBe("design.json");
  });
});

describe("empty targets", () => {
  /** Every component that holds text or nodes, by the catalog: Text, Label, AppBar.brand, … */
  const textOrNodes = components.filter((name) => isContainer(name) && holdsText(name));

  it("takes a node with words for one that holds something, whatever else it may hold", () => {
    expect(textOrNodes).toContain("Text");
    for (const component of [...textOrNodes, "Button", "Heading"] as Component[]) {
      expect(holdsContent({ id: "x", component, children: "Words" }), component).toBe(true);
      expect(holdsContent({ id: "x", component, children: "" }), component).toBe(false);
    }
    expect(holdsContent({ id: "x", component: "Stack", children: [] })).toBe(false);
    expect(holdsContent({ id: "x", component: "Stack", children: ["y"] })).toBe(true);
  });

  it("gives an empty container a target, and not a node that holds words", () => {
    const blank = createDocument("en", "blank");
    const at = (index: number) => ({ parent: blank.root, index });
    const doc = run(blank, [
      { type: "insert", component: "Stack", id: "box", at: at(0) },
      { type: "insert", component: "Text", id: "words", at: at(1), text: "Only words" },
      { type: "insert", component: "Text", id: "blank", at: at(2) },
      { type: "insert", component: "Heading", id: "title", at: at(3), text: "Title" },
      { type: "insert", component: "Button", id: "go", at: at(4), text: "Go" },
    ]).editor.doc;
    const host = document.createElement("div");
    host.innerHTML = `<div data-genui-node="${blank.root}">${[
      "box",
      "words",
      "blank",
      "title",
      "go",
    ]
      .map((id) => `<div data-genui-node="${id}"></div>`)
      .join("")}</div>`;
    // As the runtimes draw them: a line of words is 24 px tall; an empty stack has no height.
    const heights: Record<string, number> = { words: 24, title: 32, go: 44, [blank.root]: 200 };
    for (const element of host.querySelectorAll<HTMLElement>("[data-genui-node]")) {
      const height = heights[element.dataset.genuiNode ?? ""] ?? 0;
      element.getBoundingClientRect = () =>
        ({ left: 0, top: 0, right: 240, bottom: height, width: 240, height }) as DOMRect;
    }
    document.body.append(host);
    const found = emptyTargets(doc, host).map((element) => element.dataset.genuiNode);
    host.remove();
    expect(found).toEqual(["box", "blank"]);
  });
});

describe("undrawn", () => {
  it("finds a component that draws nothing while its parent does, and where its stand-in goes", () => {
    const blank = openEditor(createDocument("en", "blank"));
    const at = (index: number) => ({ parent: "root", index });
    const list = [
      ...starter(blank.doc, "Button", at(0)),
      { type: "insert", component: "Button", at: at(1), id: "b" } as Command,
    ];
    let result = apply(blank, list);
    if (!result.ok) throw new Error("setup");
    result = apply(result.editor, starter(result.editor.doc, "CommandPalette", at(1)));
    if (!result.ok) throw new Error("setup");
    const doc = result.editor.doc;
    const palette = doc.nodes.find((node) => node.component === "CommandPalette")?.id;
    const host = document.createElement("div");
    host.innerHTML =
      '<div data-genui-node="root"><button data-genui-node="n1"></button><button data-genui-node="b"></button></div>';
    const found = undrawn(doc, host);
    // The palette's items are parts under an undrawn node: no stand-ins of their own.
    expect(found.map((item) => item.id)).toEqual([palette]);
    expect(found[0]?.into).toBe(host.firstElementChild);
    expect(found[0]?.before).toBe(host.querySelector('[data-genui-node="b"]'));
  });
});

describe("exporting a design", () => {
  const withChart = () => {
    const blank = openEditor(createDocument("en", "blank"));
    return run(blank.doc, starter(blank.doc, "Chart", { parent: blank.doc.root, index: 0 })).editor
      .doc;
  };

  it("names what keeps a React-only design out of the other runtimes, and gives React its code", () => {
    const plan = renderPlan(withChart());
    for (const runtime of ["vue", "svelte", "elements"] as const) {
      const result = codeFor(plan, runtime);
      expect(result.code).toBeUndefined();
      expect(result.issues?.[0]?.code).toBe("not-in-runtime");
    }
    expect(codeFor(plan, "react").code).toContain("Chart");
  });

  it("gives code in all four runtimes when every component is there", () => {
    const plan = renderPlan(sample());
    for (const runtime of ["react", "vue", "svelte", "elements"] as const)
      expect(codeFor(plan, runtime).issues).toBeUndefined();
  });

  it("loads an integration only for a design that holds its component", () => {
    expect(integrationsOf(sample())).toEqual([]);
    expect(integrationsOf(withChart())).toEqual(["chart"]);
  });
});
