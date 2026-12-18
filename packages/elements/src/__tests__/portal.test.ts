/*
 * `<wui-portal>` (written by hand: `src/portal.ts`): the shared scenarios, and what they do not
 * cover — the nodes it moved come back as it is disabled or goes, in their order; nodes written
 * in it later follow; its target changes with `to` and `container`; registering twice is safe.
 */
import { afterEach, describe, expect, it } from "vitest";
import { definePortal, WuiPortalElement } from "../portal";
import { ownTests } from "./run";

ownTests("Portal");

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("wui-portal", () => {
  afterEach(() => document.body.replaceChildren());

  function page(attributes = "") {
    definePortal();
    document.body.innerHTML = `<main><wui-portal ${attributes}><p id="a">A</p><p id="b">B</p></wui-portal></main><aside id="side"></aside>`;
    const portal = document.querySelector("wui-portal") as WuiPortalElement;
    const ids = (parent: Element) => Array.from(parent.children, (child) => child.id);
    return { portal, side: document.getElementById("side") as HTMLElement, ids };
  }

  it("moves what is written in it to the end of the body, and makes no node", () => {
    const { portal } = page();
    expect(portal.childNodes.length).toBe(0);
    expect(Array.from(document.body.children, (child) => child.localName)).toEqual([
      "main",
      "aside",
      "p",
      "p",
    ]);
  });

  it("takes its nodes back, in order, as it is disabled, and moves them again after", () => {
    const { portal, ids } = page();
    portal.disabled = true;
    expect(ids(portal)).toEqual(["a", "b"]);
    portal.disabled = false;
    expect(ids(portal)).toEqual([]);
    expect(document.getElementById("a")?.parentElement).toBe(document.body);
  });

  it("takes back the nodes still in its target as it leaves the page, and not one the page moved on", () => {
    const { portal, ids } = page();
    const main = portal.parentElement as HTMLElement;
    main.append(document.getElementById("b") as HTMLElement);
    portal.remove();
    expect(ids(portal)).toEqual(["a"]);
    expect(document.getElementById("a")).toBeNull();
    main.prepend(portal);
    expect(document.getElementById("a")?.parentElement).toBe(document.body);
  });

  it("a node written in it later follows the others", async () => {
    const { portal } = page();
    portal.insertAdjacentHTML("beforeend", '<p id="c">C</p>');
    await settled();
    expect(document.getElementById("c")?.parentElement).toBe(document.body);
    portal.disabled = true;
    expect(Array.from(portal.children, (child) => child.id)).toEqual(["a", "b", "c"]);
  });

  it("its target is what `to` selects, or its `container`; with none found its content stays", () => {
    const { portal, side, ids } = page('to="#side"');
    expect(ids(side)).toEqual(["a", "b"]);
    portal.to = "#nowhere";
    expect(ids(portal)).toEqual(["a", "b"]);
    portal.container = side;
    expect(ids(side)).toEqual(["a", "b"]);
    portal.container = null;
    portal.to = null;
    expect(document.getElementById("a")?.parentElement).toBe(document.body);
  });

  it("registering twice is safe", () => {
    expect(() => {
      definePortal();
      definePortal();
    }).not.toThrow();
    expect(customElements.get("wui-portal")).toBe(WuiPortalElement);
  });
});
