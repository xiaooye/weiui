/*
 * The development diagnostics Vue raises, the same ones React does: the checks are Core's
 * (`diagnostics-checks.ts`), run on a part's element as it is mounted (`binding/diagnostics`).
 */
import { resetDiagnostics } from "@weiui/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Component, createApp, defineComponent, nextTick, ref } from "vue";
import * as WeiUI from "../index";

const components = Object.fromEntries(
  Object.entries(WeiUI).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

async function mount(template: string, state: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.append(container);
  createApp(defineComponent({ components, setup: () => state, template })).mount(container);
  await nextTick();
  return container;
}

let warn: ReturnType<typeof vi.spyOn>;
const reported = () => warn.mock.calls.map((call: unknown[]) => String(call[0]).slice(0, 15));

beforeEach(() => {
  resetDiagnostics();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  document.body.innerHTML = "";
});

describe("diagnostics in development", () => {
  it("WUI103: an icon-only Button with no name", async () => {
    await mount(`<Button iconOnly><svg aria-hidden="true" /></Button>`);
    expect(reported()).toEqual(["[WeiUI WUI103] "]);
  });

  it("a Button with text, or an aria-label, reports nothing", async () => {
    await mount(`<Button>Save</Button><Button iconOnly aria-label="Close"><svg /></Button>`);
    expect(reported()).toEqual([]);
  });

  it("WUI104: an Input with no label, and none inside a labelled Field", async () => {
    await mount(`<Field><FieldLabel>Name</FieldLabel><Input /></Field>`);
    expect(reported()).toEqual([]);
    await mount(`<Input placeholder="Name" />`);
    expect(reported()).toEqual(["[WeiUI WUI104] "]);
  });

  it("WUI102: an open Dialog with no title and no label", async () => {
    await mount(`<Dialog defaultOpen><DialogContent><p>Body</p></DialogContent></Dialog>`);
    await nextTick();
    expect(reported()).toContain("[WeiUI WUI102] ");
  });

  it("a Dialog with a title reports nothing", async () => {
    await mount(
      `<Dialog defaultOpen><DialogContent><DialogTitle>Rename</DialogTitle></DialogContent></Dialog>`,
    );
    await nextTick();
    expect(reported()).toEqual([]);
  });

  it("WUI108: a Tooltip trigger the keyboard cannot reach", async () => {
    await mount(
      `<Tooltip><TooltipTrigger><span>Hint</span></TooltipTrigger><TooltipContent>More</TooltipContent></Tooltip>`,
    );
    expect(reported()).toEqual(["[WeiUI WUI108] "]);
  });

  it("WUI107: two tabs with one value", async () => {
    await mount(
      `<Tabs defaultValue="a"><TabsList aria-label="T">
        <TabsTrigger value="a">One</TabsTrigger><TabsTrigger value="a">Two</TabsTrigger>
      </TabsList></Tabs>`,
    );
    expect(reported()).toEqual(["[WeiUI WUI107] "]);
  });

  it("WUI105: a model given with no listener; v-model, or a fixed control, reports nothing", async () => {
    const tab = ref("a");
    const tabs = `<TabsList aria-label="T"><TabsTrigger value="a">One</TabsTrigger></TabsList>`;
    await mount(
      `<Tabs v-model="tab">${tabs}</Tabs><Checkbox :checked="true" disabled aria-label="C" />`,
      {
        tab,
      },
    );
    expect(reported()).toEqual([]);
    await mount(`<Tabs model-value="a">${tabs}</Tabs>`);
    expect(reported()).toEqual(["[WeiUI WUI105] "]);
  });

  it("WUI106: a model that is held in one render and not in the next", async () => {
    const tab = ref<string | undefined>("a");
    await mount(
      `<Tabs :model-value="tab" @update:model-value="tab = $event"><TabsList aria-label="T"><TabsTrigger value="a">One</TabsTrigger></TabsList></Tabs>`,
      { tab },
    );
    expect(reported()).toEqual([]);
    tab.value = undefined;
    await nextTick();
    expect(reported()).toEqual(["[WeiUI WUI106] "]);
  });

  it("WUI101: a part outside its root throws, naming both", () => {
    expect(() =>
      createApp(WeiUI.TabsTrigger, { value: "a" }).mount(document.createElement("div")),
    ).toThrow(
      /\[WeiUI WUI101\] Tabs compound components must be used within <Tabs>, but TabsTrigger/,
    );
  });
});
