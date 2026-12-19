/*
 * The development diagnostics Svelte raises, the same ones React does: the checks are Core's
 * (`diagnostics-checks.ts`), run on a part's element as it is attached
 * (`binding/diagnostics.svelte.ts`).
 */
import { resetDiagnostics } from "@weiui/core";
import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Diagnostics from "./Diagnostics.svelte";

let warn: ReturnType<typeof vi.spyOn>;
const reported = () => warn.mock.calls.map((call: unknown[]) => String(call[0]).slice(0, 15));
let mounted: Record<string, unknown>[] = [];

async function show(which: string) {
  mounted.push(mount(Diagnostics, { target: document.body, props: { which } }));
  flushSync();
  await tick();
}

beforeEach(() => {
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  for (const each of mounted) unmount(each);
  mounted = [];
  warn.mockRestore();
  document.body.innerHTML = "";
});

describe("diagnostics in development", () => {
  it("WUI103: an icon-only Button with no name", async () => {
    await show("icon-button");
    expect(reported()).toEqual(["[WeiUI WUI103] "]);
  });

  it("a Button with text, or an aria-label, reports nothing", async () => {
    await show("named-buttons");
    expect(reported()).toEqual([]);
  });

  it("WUI104: an Input with no label, and none inside a labelled Field", async () => {
    await show("field-input");
    expect(reported()).toEqual([]);
    await show("input");
    expect(reported()).toEqual(["[WeiUI WUI104] "]);
  });

  it("WUI104: none for a control the Field's label names by aria-labelledby (a combobox's input)", async () => {
    await show("field-combobox");
    expect(reported()).toEqual([]);
  });

  it("WUI102: an open Dialog with no title and no label", async () => {
    await show("dialog");
    expect(reported()).toEqual(["[WeiUI WUI102] "]);
  });

  it("a Dialog with a title reports nothing", async () => {
    await show("titled-dialog");
    expect(reported()).toEqual([]);
  });

  it("WUI108: a Tooltip trigger the keyboard cannot reach", async () => {
    await show("tooltip");
    expect(reported()).toEqual(["[WeiUI WUI108] "]);
  });

  it("WUI107: two tabs with one value", async () => {
    await show("tabs");
    expect(reported()).toEqual(["[WeiUI WUI107] "]);
  });

  it("WUI101: a part outside its root throws, naming both", () => {
    expect(() => mount(Diagnostics, { target: document.body, props: { which: "orphan" } })).toThrow(
      /\[WeiUI WUI101\] Tabs compound components must be used within <Tabs>, but TabsTrigger/,
    );
  });
});
