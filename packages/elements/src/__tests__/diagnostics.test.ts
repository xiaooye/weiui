/*
 * The development diagnostics the elements raise, the same ones React does: the checks are Core's
 * (`diagnostics-checks.ts`), run on a part's element after the render that first has it
 * (`runtime/checks.ts`).
 */
import { resetDiagnostics } from "@weiui/core";
import { inspect } from "@weiui/core/inspect";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { defineAll } from "../index";
import { flush, mount } from "./run";

let warn: ReturnType<typeof vi.spyOn>;
const reported = () => warn.mock.calls.map((call: unknown[]) => String(call[0]).slice(0, 15));

beforeAll(() => defineAll());
beforeEach(() => {
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  document.body.replaceChildren();
});

describe("diagnostics in development", () => {
  it("WUI103: an icon-only button with no name", async () => {
    mount(
      `<wui-button icon-only><button type="button"><svg aria-hidden="true"></svg></button></wui-button>`,
    );
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI103] "]);
  });

  it("a button with text, or an aria-label, reports nothing", async () => {
    mount(
      `<wui-button><button type="button">Save</button></wui-button>
       <wui-button icon-only><button type="button" aria-label="Close"><svg></svg></button></wui-button>`,
    );
    await flush();
    expect(reported()).toEqual([]);
  });

  it("WUI104: an input with no label, and none with a label for it", async () => {
    mount(`<label for="named">Name</label><wui-input><input id="named"></wui-input>`);
    await flush();
    expect(reported()).toEqual([]);
    mount(`<wui-input><input placeholder="Name"></wui-input>`);
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI104] "]);
  });

  it("WUI102: an open dialog with no title and no label", async () => {
    mount(
      `<wui-dialog open><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><p>Body</p></dialog></wui-dialog>`,
    );
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI102] "]);
  });

  it("a closed dialog is not checked until it opens", async () => {
    const container = mount(
      `<wui-dialog><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><p>Body</p></dialog></wui-dialog>`,
    );
    await flush();
    expect(reported()).toEqual([]);
    container.querySelector("button")?.click();
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI102] "]);
  });

  it("an open dialog closed before its check runs is checked when it opens again", async () => {
    const container = mount(
      `<wui-dialog open><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><p>Body</p>
          <button data-part="close" type="button">Close</button></dialog></wui-dialog>`,
    );
    // Closed in the same task it opened in: not checked as it is then, closed and unnamed.
    (container.querySelector('[data-part="close"]') as HTMLElement).click();
    await flush();
    expect(reported()).toEqual([]);
    (container.querySelector('[data-part="trigger"]') as HTMLElement).click();
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI102] "]);
  });

  it("a dialog with a title, open at first and closed before its check runs, reports nothing", async () => {
    const container = mount(
      `<wui-dialog open><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><h2 data-part="title">Rename</h2>
          <button data-part="close" type="button">Close</button></dialog></wui-dialog>`,
    );
    (container.querySelector('[data-part="close"]') as HTMLElement).click();
    await flush();
    expect(reported()).toEqual([]);
  });

  it("a dialog with a title reports nothing", async () => {
    mount(
      `<wui-dialog open><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><h2 data-part="title">Rename</h2></dialog></wui-dialog>`,
    );
    await flush();
    expect(reported()).toEqual([]);
  });

  it("WUI108: a tooltip trigger the keyboard cannot reach", async () => {
    mount(
      `<wui-tooltip><span data-part="trigger">Hint</span><span data-part="content">More</span></wui-tooltip>`,
    );
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI108] "]);
  });

  it("WUI107: two tabs with one value", async () => {
    mount(
      `<wui-tabs value="a"><div data-part="list" aria-label="T">
        <button data-part="trigger" type="button" data-value="a">One</button>
        <button data-part="trigger" type="button" data-value="a">Two</button>
      </div></wui-tabs>`,
    );
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI107] "]);
  });

  it("WUI112: a breadcrumb missing its ordered list leaves the author's item where it is", async () => {
    const root = mount(`<wui-breadcrumb><li data-part="item">Home</li></wui-breadcrumb>`);
    const host = root.querySelector("wui-breadcrumb") as HTMLElement;
    const item = host.querySelector("li");
    await flush();
    expect(item?.parentElement).toBe(host);
    expect(reported()).toEqual(["[WeiUI WUI112] "]);
    expect(String(warn.mock.calls[0]?.[0])).toContain("<ol>");
  });

  it("WUI112: wrapping authored text in a custom tag alone does not supply its native root", async () => {
    mount(`<wui-button>Save</wui-button><wui-heading level="3">Settings</wui-heading>`);
    await flush();
    expect(reported()).toEqual(["[WeiUI WUI112] ", "[WeiUI WUI112] "]);
    const messages = warn.mock.calls.map((call: unknown[]) => String(call[0])).join("\n");
    expect(messages).toContain("<h3>");
    expect(messages).toContain("<button>");
  });

  it("native roots supplied in the same turn do not raise WUI112", async () => {
    const root = mount(`<wui-button>Save</wui-button><wui-heading>Settings</wui-heading>`);
    (root.querySelector("wui-button") as HTMLElement).innerHTML =
      `<button type="button">Save</button>`;
    (root.querySelector("wui-heading") as HTMLElement).innerHTML = `<h2>Settings</h2>`;
    await flush();
    expect(reported()).toEqual([]);
  });
});

/*
 * Core's `inspect` runs the same checks over the page: on the upgraded elements it finds what they
 * print, on the same element, owned by its `wui-*` element or the root part inside it (the
 * elements' tags are what its table says).
 */
describe("inspect finds what the elements report", () => {
  it.each([
    [
      "WUI103",
      `<wui-button icon-only><button type="button"><svg aria-hidden="true"></svg></button></wui-button>`,
      "wui-button",
      "button",
    ],
    ["WUI104", `<wui-input><input placeholder="Name"></wui-input>`, "wui-input", "input"],
    [
      "WUI102",
      `<wui-dialog open><button data-part="trigger" type="button">Open</button>
        <dialog data-part="content"><p>Body</p></dialog></wui-dialog>`,
      "wui-dialog",
      "dialog",
    ],
    [
      "WUI108",
      `<wui-tooltip><span data-part="trigger">Hint</span><span data-part="content">More</span></wui-tooltip>`,
      "wui-tooltip",
      "span",
    ],
  ])("%s", async (code, html, host, tag) => {
    mount(html);
    await flush();
    expect(reported()).toEqual([`[WeiUI ${code}] `]);
    const found = inspect(document);
    expect(found.map((each) => each.code)).toEqual([code]);
    expect(found[0]?.element.localName).toBe(tag);
    // The nearest root: the `wui-*` element, or the root part's own element inside it (a button).
    const root = found[0]?.root as Element;
    expect(root === document.querySelector(host) || root.parentElement?.localName === host).toBe(
      true,
    );
    expect(String(warn.mock.calls[0]?.[0])).toContain(found[0]?.message);
  });
});
