import { act, render, renderHook } from "@testing-library/react";
import type { Document } from "@weiui/composer-engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiagnosticsEntry, useDiagnostics } from "../Diagnostics";
import type { Diagnosed } from "../diagnostics-model";

/*
 * The hook and the entry over a page drawn by hand: what is shown while a change is checked again,
 * and what is handed on (`now`). jsdom has no `requestIdleCallback`: a run follows the quiet
 * moment by a timer, which the fake clock moves.
 */
const DOC = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", children: ["close", "save"] },
    { id: "close", component: "Button", children: "" },
    { id: "save", component: "Button", children: "Save" },
  ],
} as Document;
/** The save button's text changed: another revision, the same problems. */
const EDITED = {
  ...DOC,
  nodes: DOC.nodes.map((node) => (node.id === "save" ? { ...node, children: "Save it" } : node)),
} as Document;

let page: HTMLElement;
let design: Element;
beforeEach(() => {
  vi.useFakeTimers();
  page = document.createElement("div");
  page.innerHTML = `
    <div class="wc-design">
      <div data-genui-node="root">
        <button data-genui-node="close" class="wui-button"></button>
        <button data-genui-node="save" class="wui-button">Save</button>
      </div>
    </div>`;
  document.body.append(page);
  design = page.querySelector(".wc-design") as Element;
});
afterEach(() => {
  page.remove();
  vi.useRealTimers();
});

describe("useDiagnostics", () => {
  it("shows the last result while a change is checked again; hands on only the revision's own", () => {
    const { result, rerender } = renderHook(
      ({ revision, doc }: { revision: string; doc: Document }) => useDiagnostics(revision, doc),
      { initialProps: { revision: "a", doc: DOC } },
    );
    expect(result.current.shown).toBeUndefined();
    act(() => result.current.drawn(design, DOC, "en"));
    act(() => void vi.advanceTimersByTime(1000));
    const first = result.current.shown;
    expect(first?.revision).toBe("a");
    expect(first?.diagnostics.map((each) => `${each.code} ${each.nodeId}`)).toEqual([
      "WUI103 close",
    ]);
    expect(result.current.checking).toBe(false);

    // Edited: revision "b" is not drawn yet. The screen keeps "a"'s result; an agent gets none.
    rerender({ revision: "b", doc: EDITED });
    expect(result.current.shown).toBe(first);
    expect(result.current.checking).toBe(true);
    expect(result.current.now()).toBeUndefined();

    // Drawn, not yet run: `now` works out "b"'s at once; the screen still shows "a"'s.
    act(() => result.current.drawn(design, EDITED, "en"));
    let handed: Diagnosed | undefined;
    act(() => {
      handed = result.current.now();
    });
    expect(handed?.revision).toBe("b");
    expect(handed?.diagnostics.map((each) => each.nodeId)).toEqual(["close"]);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.shown?.revision).toBe("b");
    expect(result.current.checking).toBe(false);

    // The node removed: its problem goes at once, before any run.
    const removed = {
      ...DOC,
      nodes: DOC.nodes
        .filter((node) => node.id !== "close")
        .map((node) => (node.id === "root" ? { ...node, children: ["save"] } : node)),
    } as Document;
    rerender({ revision: "c", doc: removed });
    expect(result.current.shown?.diagnostics).toEqual([]);
    expect(result.current.checking).toBe(true);
  });
});

describe("the entry", () => {
  const of = (revision: string, ids: string[]): Diagnosed => ({
    revision,
    diagnostics: ids.map((nodeId) => ({
      nodeId,
      code: "WUI103",
      component: "Button",
      part: "root",
      message: "",
      docs: "",
    })),
    closed: [],
  });
  const entry = (result: Diagnosed | undefined, checking: boolean) => (
    <DiagnosticsEntry
      result={result}
      checking={checking}
      doc={DOC}
      locale="en"
      onSelect={() => {}}
    />
  );
  const button = () => document.querySelector(".wc-diagnostics-entry") as HTMLElement;
  const busy = () => document.querySelector(".wc-diagnostics")?.getAttribute("aria-busy");
  const said = () => document.querySelector("[data-diagnostics-said]")?.textContent;

  it("says Checking only before any result; while checking again it keeps its count, busy", () => {
    const { rerender } = render(entry(undefined, true));
    expect(button()).toHaveAccessibleName("Checking accessibility");
    const a = of("a", ["close", "save"]);
    rerender(entry(a, false));
    expect(button()).toHaveAccessibleName("2 accessibility issues");
    expect(busy()).toBeNull();
    rerender(entry(a, true));
    expect(button()).toHaveAccessibleName("2 accessibility issues");
    expect(busy()).toBe("true");
    expect(button()).toHaveAttribute("data-count", "2");
    expect(said()).toBe("");
  });

  it("says a new result only when its count differs from the one shown", () => {
    const { rerender } = render(entry(of("a", ["close", "save"]), false));
    // Checked again with the same count: nothing said.
    rerender(entry(of("a", ["close", "save"]), true));
    rerender(entry(of("b", ["close", "save"]), false));
    expect(said()).toBe("");
    // A node removed while checking: the count shown drops, quietly; the result that agrees with
    // it is not news either.
    rerender(entry(of("b", ["close"]), true));
    expect(said()).toBe("");
    rerender(entry(of("c", ["close"]), false));
    expect(said()).toBe("");
    // A result that changes the count is said.
    rerender(entry(of("c", ["close"]), true));
    rerender(entry(of("d", []), false));
    expect(said()).toBe("No accessibility issues");
  });
});
