import { act, render, screen } from "@testing-library/react";
import {
  apply,
  type Box,
  type Command,
  createDocument,
  type Document,
  type Issue,
  openEditor,
  starter,
} from "@weiui/composer-engine";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Canvas } from "../Canvas";
import type { View } from "../model";
import type { CommitOptions } from "../Workbench";

/*
 * jsdom lays nothing out: every node's box is given here by its `data-genui-node`, the surface
 * sits at the viewport's origin, and the pointer is driven through window events as a browser's.
 */
const boxes: Record<string, Box> = {
  root: { left: 0, top: 0, right: 800, bottom: 600 },
  a: { left: 0, top: 300, right: 80, bottom: 330 },
  free: { left: 40, top: 20, right: 140, bottom: 70 },
};
const none = { left: 0, top: 0, right: 0, bottom: 0 };
const rect = (box: Box) =>
  ({
    ...box,
    x: box.left,
    y: box.top,
    width: box.right - box.left,
    height: box.bottom - box.top,
  }) as DOMRect;

let original: typeof HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
  // jsdom scrolls nothing.
  Element.prototype.scrollIntoView ??= () => {};
  original = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const id = this.dataset.genuiNode;
    if (id && !("wcStandIn" in this.dataset)) return rect(boxes[id] ?? none);
    if (this.classList.contains("wc-surface"))
      return rect({ left: 0, top: 0, right: 800, bottom: 600 });
    return rect(none);
  };
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = original;
});

/** A root holding a button in flow and a freely placed column. */
function fixture(extra: readonly Command[] = []): Document {
  const result = apply(openEditor(createDocument("en", "blank")), [
    { type: "insert", component: "Button", at: { parent: "root", index: 0 }, id: "a", text: "A" },
    { type: "insert", component: "Stack", at: { parent: "root", index: 1 }, id: "free" },
    {
      type: "layout",
      id: "free",
      layout: { position: "absolute", inset: { top: 5, start: 10 }, width: 25 },
    },
    ...extra,
  ]);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.editor.doc;
}

const view: View = { zoom: 1, width: 800, theme: "light", dir: "ltr", density: "comfortable" };
const noop = () => {};

function Harness({
  doc: initial,
  selection: chosen,
  commit,
}: {
  doc: Document;
  selection: string[];
  commit: (commands: readonly Command[], options?: CommitOptions) => Issue | undefined;
}) {
  const [doc, setDoc] = useState(initial);
  const [selection, setSelection] = useState(chosen);
  const surface = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  return (
    <Canvas
      doc={doc}
      selection={selection}
      locale="en"
      view={view}
      marked={[]}
      surface={surface}
      board={board}
      onEditDone={noop}
      onPress={noop}
      onPick={(id) => setSelection([id])}
      onMarquee={noop}
      onEdit={noop}
      onHidden={noop}
      onKeyDown={noop}
      onZoom={noop}
      onWidth={noop}
      commit={(commands, options) => {
        const issue = commit(commands, options);
        if (issue) return issue;
        const result = apply(openEditor(doc), commands);
        if (result.ok) setDoc(result.editor.doc);
        return result.ok ? undefined : result.issues[0];
      }}
    />
  );
}

function setup(selection: string[] = ["free"], doc = fixture()) {
  const commit =
    vi.fn<(commands: readonly Command[], options?: CommitOptions) => Issue | undefined>();
  render(<Harness doc={doc} selection={selection} commit={commit} />);
  return commit;
}

const pointer = (
  target: EventTarget,
  type: string,
  x: number,
  y: number,
  more: MouseEventInit = {},
) =>
  act(() => {
    target.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        button: 0,
        // The primary button is down from the press until its release, as a browser reports it.
        buttons: type === "pointerdown" || type === "pointermove" ? 1 : 0,
        ...more,
      }),
    );
  });
const key = (target: EventTarget, init: KeyboardEventInit) =>
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }),
    );
  });
const handle = (name: string) =>
  screen.getByRole("button", { name: new RegExp(`^${name} of Stack`) });
const layoutOf = (commit: ReturnType<typeof setup>, call = 0) => commit.mock.calls[call]?.[0];

describe("resize handles", () => {
  it("draws eight named handles on one selected node", () => {
    setup();
    for (const name of [
      "Top start corner",
      "Top edge",
      "End edge",
      "Bottom start corner",
      "Start edge",
    ])
      expect(handle(name)).toBeInTheDocument();
    expect(handle("End edge")).toHaveAccessibleName("End edge of Stack: resize, 100 × 50 px");
    expect(document.querySelectorAll(".wc-handle-point")).toHaveLength(8);
  });

  it("commits one layout command when a drag ends", () => {
    const commit = setup();
    const end = handle("End edge");
    pointer(end, "pointerdown", 140, 45);
    pointer(window, "pointermove", 160, 45);
    pointer(window, "pointermove", 181, 45);
    // The readout beside the pointer says the size and the modifier for a percentage.
    expect(document.querySelector(".wc-readout")).toHaveTextContent("width 35 · 140 px");
    expect(document.querySelector(".wc-readout")).toHaveTextContent("Alt: % of parent");
    pointer(window, "pointerup", 181, 45);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "free", layout: { width: 35 } }]);
    expect(commit.mock.calls[0]?.[1]).toMatchObject({
      verb: "Resized: width 35 · 140 px",
      select: "free",
      refusal: "Size not changed",
    });
    expect(document.querySelector(".wc-readout")).toBeNull();
  });

  it("moves a placed node's start inset with its start edge", () => {
    const commit = setup();
    pointer(handle("Start edge"), "pointerdown", 40, 45);
    pointer(window, "pointermove", 0, 45);
    pointer(window, "pointerup", 0, 45);
    expect(layoutOf(commit)).toEqual([
      { type: "layout", id: "free", layout: { width: 35, inset: { top: 5, start: 0 } } },
    ]);
  });

  it("takes a percentage with Alt held", () => {
    const commit = setup();
    pointer(handle("End edge"), "pointerdown", 140, 45);
    pointer(window, "pointermove", 340, 45, { altKey: true });
    expect(document.querySelector(".wc-readout")).toHaveTextContent("width 38%");
    pointer(window, "pointerup", 340, 45);
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "free", layout: { width: "38%" } }]);
  });

  it("cancels with Escape and commits nothing", () => {
    const commit = setup();
    pointer(handle("Bottom edge"), "pointerdown", 90, 70);
    pointer(window, "pointermove", 90, 120);
    expect(document.querySelector(".wc-readout")).not.toBeNull();
    key(window, { key: "Escape" });
    expect(document.querySelector(".wc-readout")).toBeNull();
    pointer(window, "pointermove", 90, 200);
    pointer(window, "pointerup", 90, 200);
    expect(commit).not.toHaveBeenCalled();
  });

  it("cancels on pointercancel and on a lost pointer capture, the element drawn as it was", () => {
    const commit = setup();
    const element = document.querySelector('.wc-design [data-genui-node="free"]') as HTMLElement;
    const before = element.getAttribute("style");
    for (const type of ["pointercancel", "lostpointercapture"]) {
      pointer(handle("End edge"), "pointerdown", 140, 45);
      pointer(window, "pointermove", 200, 45);
      expect(element.getAttribute("style")).not.toBe(before);
      pointer(window, type, 200, 45);
      expect(document.querySelector(".wc-readout")).toBeNull();
      expect(element.getAttribute("style")).toBe(before);
      // Nothing follows the pointer after it.
      pointer(window, "pointermove", 260, 45);
      pointer(window, "pointerup", 260, 45);
      expect(element.getAttribute("style")).toBe(before);
    }
    expect(commit).not.toHaveBeenCalled();
  });

  it("ends a drag whose release never reached the page where the pointer last was", () => {
    const commit = setup();
    pointer(handle("End edge"), "pointerdown", 140, 45);
    pointer(window, "pointermove", 181, 45);
    // The button let go outside the page: the next move comes with no button down.
    pointer(window, "pointermove", 400, 45, { buttons: 0 });
    expect(document.querySelector(".wc-readout")).toBeNull();
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "free", layout: { width: 35 } }]);
    pointer(window, "pointermove", 500, 45);
    pointer(window, "pointerup", 500, 45);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("resizes from the keyboard: a step, four with Shift, Home hugs and End fills", () => {
    const commit = setup();
    const end = handle("End edge");
    end.focus();
    key(end, { key: "ArrowRight" });
    expect(layoutOf(commit, 0)).toEqual([{ type: "layout", id: "free", layout: { width: 26 } }]);
    // The handle keeps focus through the new revision.
    expect(handle("End edge")).toHaveFocus();
    key(handle("End edge"), { key: "ArrowLeft", shiftKey: true });
    expect(layoutOf(commit, 1)).toEqual([{ type: "layout", id: "free", layout: { width: 22 } }]);
    key(handle("End edge"), { key: "Home" });
    expect(layoutOf(commit, 2)).toEqual([{ type: "layout", id: "free", layout: { width: "hug" } }]);
    key(handle("End edge"), { key: "End" });
    // Filling the box it is placed against, it is held at that box's start so it stays inside.
    expect(layoutOf(commit, 3)).toEqual([
      { type: "layout", id: "free", layout: { width: "fill", inset: { top: 5, start: 0 } } },
    ]);
    // An arrow across the edge changes nothing.
    key(handle("End edge"), { key: "ArrowDown" });
    expect(commit).toHaveBeenCalledTimes(4);
  });

  it("resizes a node in flow by its size alone", () => {
    const commit = setup(["a"]);
    const top = screen.getByRole("button", { name: /^Top edge of Button/ });
    top.focus();
    key(top, { key: "ArrowUp" });
    // 30 px is 8 units (7.5 rounded); one more is 9.
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "a", layout: { height: 9 } }]);
  });

  it("places each handle's 24 × 24 target outside its edge, as handleTargets gives it", () => {
    setup();
    const end = handle("End edge");
    // The node is 100 × 50 at (40, 20): the end edge's target reaches 6 px in, 18 px out.
    expect(end.parentElement?.style.left).toBe("40px");
    expect(end.style.left).toBe("94px");
    expect(end.style.top).toBe("13px");
    expect(end.style.width).toBe("24px");
    expect(end.style.height).toBe("24px");
    expect(end.querySelector<HTMLElement>(".wc-handle-mark")?.style.left).toBe("6px");
  });

  it("leaves out an edge's middle handle where it does not fit between the corners", () => {
    // The button is 80 × 30: no room between its start and end corners for those edges' middles.
    setup(["a"]);
    expect(document.querySelectorAll(".wc-handle-point")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: /^End edge of Button/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: /^Bottom end corner of Button/ }),
    ).toBeInTheDocument();
  });

  it("writes only the axis a corner was dragged along", () => {
    const commit = setup();
    pointer(handle("Bottom end corner"), "pointerdown", 140, 70);
    pointer(window, "pointermove", 340, 71);
    pointer(window, "pointerup", 340, 71);
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "free", layout: { width: 75 } }]);
  });

  it("keeps a freely placed node inside its parent", () => {
    const commit = setup();
    pointer(handle("Bottom end corner"), "pointerdown", 140, 70);
    pointer(window, "pointermove", 3000, 3000);
    pointer(window, "pointerup", 3000, 3000);
    // 760 × 580 px are left from its start and top in the 800 × 600 root.
    expect(layoutOf(commit)).toEqual([
      { type: "layout", id: "free", layout: { width: 190, height: 145 } },
    ]);
  });

  it("fills a node in flow across the root, and not along it, where End says why", () => {
    const commit = setup(["a"]);
    const status = () => document.querySelector("output[data-unfilled]");
    const bottom = screen.getByRole("button", { name: /^Bottom edge of Button/ });
    bottom.focus();
    key(bottom, { key: "End" });
    expect(commit).not.toHaveBeenCalled();
    expect(status()).toHaveTextContent(/^Not filled: the parent's height comes from its content/);
    const corner = screen.getByRole("button", { name: /^Bottom end corner of Button/ });
    key(corner, { key: "End" });
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "a", layout: { width: "fill" } }]);
    expect(status()).toHaveTextContent(/height/);
    key(screen.getByRole("button", { name: /^Bottom end corner of Button/ }), { key: "Home" });
    expect(status()?.textContent).toBe("");
  });

  it("does not fill a node along the root by a drag", () => {
    const commit = setup(["a"]);
    const bottom = screen.getByRole("button", { name: /^Bottom edge of Button/ });
    pointer(bottom, "pointerdown", 40, 330);
    pointer(window, "pointermove", 40, 342);
    pointer(window, "pointerup", 40, 342);
    expect(layoutOf(commit)).toEqual([{ type: "layout", id: "a", layout: { height: 11 } }]);
  });

  it("draws none for several nodes", () => {
    setup(["free", "a"]);
    expect(document.querySelector(".wc-handle-point")).toBeNull();
  });

  it("draws none on the root", () => {
    setup(["root"]);
    expect(document.querySelector(".wc-handle-point")).toBeNull();
  });

  it("draws none on a node with no box of its own, even where it is drawn", () => {
    const base = fixture();
    const doc = fixture(starter(base, "Popover", { parent: "root", index: 2 }, "en"));
    const content = doc.nodes.find((node) => node.component === "Popover.content");
    expect(content).toBeDefined();
    const id = content?.id ?? "";
    boxes[id] = { left: 200, top: 100, right: 300, bottom: 200 };
    setup([id], doc);
    // Its owner draws it; the canvas outlines it as selected, with no handle.
    expect(document.querySelector(`.wc-selection[data-selected="${id}"]`)).not.toBeNull();
    expect(document.querySelector(".wc-handle-point")).toBeNull();
    delete boxes[id];
  });
});

describe("freely placed nodes", () => {
  const overlay = () => document.querySelector(".wc-overlay") as HTMLElement;

  it("are placed by a drag, caught by a sibling's edge", () => {
    const commit = setup(["a"]);
    pointer(overlay(), "pointerdown", 90, 45);
    // Its start (40) moved by 38 is at 78, two pixels short of the button's end.
    pointer(window, "pointermove", 128, 45);
    expect(document.querySelector('.wc-guide[data-axis="x"]')).not.toBeNull();
    expect(document.querySelector(".wc-readout")).toHaveTextContent(
      "start 20 · 80 px, top 5 · 20 px",
    );
    pointer(window, "pointerup", 128, 45);
    expect(layoutOf(commit)).toEqual([
      { type: "layout", id: "free", layout: { inset: { top: 5, start: 20 } } },
    ]);
    expect(commit.mock.calls[0]?.[1]).toMatchObject({ select: "free", refusal: "Not moved" });
  });

  it("are put back when the drag is cancelled, or committed when its release was missed", () => {
    const commit = setup(["a"]);
    const element = document.querySelector('.wc-design [data-genui-node="free"]') as HTMLElement;
    const before = element.getAttribute("style");
    pointer(overlay(), "pointerdown", 90, 45);
    pointer(window, "pointermove", 150, 45);
    pointer(window, "lostpointercapture", 150, 45);
    expect(element.getAttribute("style")).toBe(before);
    expect(document.querySelector(".wc-guide")).toBeNull();
    pointer(overlay(), "pointerdown", 90, 45);
    pointer(window, "pointermove", 150, 45);
    pointer(window, "pointercancel", 150, 45);
    expect(element.getAttribute("style")).toBe(before);
    expect(commit).not.toHaveBeenCalled();
    pointer(overlay(), "pointerdown", 90, 45);
    pointer(window, "pointermove", 128, 45);
    pointer(window, "pointermove", 300, 45, { buttons: 0 });
    expect(layoutOf(commit)).toEqual([
      { type: "layout", id: "free", layout: { inset: { top: 5, start: 20 } } },
    ]);
  });

  it("are not moved by a press alone, which selects them", () => {
    const commit = setup(["a"]);
    pointer(overlay(), "pointerdown", 90, 45);
    pointer(window, "pointerup", 90, 45);
    expect(commit).not.toHaveBeenCalled();
    expect(handle("End edge")).toBeInTheDocument();
  });

  it("move a step with Ctrl + an arrow, four with Shift too", () => {
    const commit = setup();
    const stage = document.getElementById("wc-canvas") as HTMLElement;
    stage.focus();
    key(stage, { key: "ArrowRight", ctrlKey: true });
    expect(layoutOf(commit, 0)).toEqual([
      { type: "layout", id: "free", layout: { inset: { top: 5, start: 11 } } },
    ]);
    key(stage, { key: "ArrowDown", metaKey: true, shiftKey: true });
    expect(layoutOf(commit, 1)).toEqual([
      { type: "layout", id: "free", layout: { inset: { top: 9, start: 11 } } },
    ]);
  });

  it("leave a node in flow to the workbench's keys", () => {
    const commit = setup(["a"]);
    const stage = document.getElementById("wc-canvas") as HTMLElement;
    stage.focus();
    key(stage, { key: "ArrowRight", ctrlKey: true });
    expect(commit).not.toHaveBeenCalled();
  });

  it("leave the element as it was when the engine refuses", () => {
    const commit = setup();
    commit.mockReturnValue({
      code: "invalid-layout",
      path: "layout.inset",
      message: "refused",
      hint: "",
      severity: "error",
    } as Issue);
    const element = document.querySelector('.wc-design [data-genui-node="free"]') as HTMLElement;
    const before = element.getAttribute("style");
    pointer(overlay(), "pointerdown", 90, 45);
    pointer(window, "pointermove", 150, 45);
    pointer(window, "pointerup", 150, 45);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(element.getAttribute("style")).toBe(before);
  });
});
