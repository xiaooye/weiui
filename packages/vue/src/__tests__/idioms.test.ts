/*
 * Vue's own conventions on top of Core: `v-model` and named models, scoped slots, attribute
 * fallthrough onto the root part. Behavior itself is the scenarios' to check.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Component, createApp, defineComponent, nextTick, ref } from "vue";
import * as WeiUI from "../index";

const components = Object.fromEntries(
  Object.entries(WeiUI).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

async function mount(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const container = document.createElement("div");
  document.body.append(container);
  const app = createApp(defineComponent({ components, setup, template }));
  app.mount(container);
  await nextTick();
  return container;
}

const click = async (element: Element | null) => {
  (element as HTMLElement).click();
  await nextTick();
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("Vue idioms", () => {
  it("v-model holds the value: a click reports it, and the owner's value is what shows", async () => {
    const tab = ref("one");
    const container = await mount(
      `<Tabs v-model="tab">
        <TabsList aria-label="T"><TabsTrigger value="one">One</TabsTrigger><TabsTrigger value="two">Two</TabsTrigger></TabsList>
        <TabsContent value="one">1</TabsContent><TabsContent value="two">2</TabsContent>
      </Tabs>`,
      () => ({ tab }),
    );
    await click(container.querySelectorAll('[role="tab"]')[1] ?? null);
    expect(tab.value).toBe("two");
    tab.value = "one";
    await nextTick();
    expect(container.querySelector('[aria-selected="true"]')?.textContent).toBe("One");
  });

  it("a named model, v-model:open, opens and closes a dialog from either side", async () => {
    const open = ref(false);
    await mount(
      `<Dialog v-model:open="open">
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent inline><DialogTitle>Edit</DialogTitle><DialogClose>Done</DialogClose></DialogContent>
      </Dialog>`,
      () => ({ open }),
    );
    await click(document.querySelector('[aria-haspopup="dialog"]'));
    expect(open.value).toBe(true);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    open.value = false;
    await nextTick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("a checkbox the owner holds shows the owner's state, even after the browser toggled it", async () => {
    const checked = ref(false);
    const container = await mount(`<Checkbox label="Keep" :checked="checked" />`, () => ({
      checked,
    }));
    const input = container.querySelector("input") as HTMLInputElement;
    await click(input);
    await nextTick();
    expect(input.checked).toBe(false);
  });

  it("scoped slots expose the state, and attributes fall through onto the root part", async () => {
    const container = await mount(
      `<Select default-value="b" class="mine" data-test="root" v-slot="{ value, open }">
        <p>{{ value }} {{ open }}</p>
        <SelectTrigger aria-label="Letter"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="a">A</SelectItem><SelectItem value="b">B</SelectItem></SelectContent>
      </Select>`,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.test).toBe("root");
    expect(root.className).toBe("wui-select mine");
    expect(container.querySelector("p")?.textContent).toBe("b false");
    expect(container.querySelector('[role="combobox"]')?.textContent).toBe("B");
  });

  it("a tooltip waits out its openDelay", async () => {
    vi.useFakeTimers();
    const container = await mount(
      `<Tooltip :open-delay="300"><TooltipTrigger>Save</TooltipTrigger><TooltipContent>Saves</TooltipContent></Tooltip>`,
    );
    container.querySelector("button")?.dispatchEvent(new Event("pointerenter"));
    await nextTick();
    expect(container.querySelector('[role="tooltip"]')?.hasAttribute("hidden")).toBe(true);
    vi.advanceTimersByTime(300);
    await nextTick();
    expect(container.querySelector('[role="tooltip"]')?.hasAttribute("hidden")).toBe(false);
  });

  it("a part outside its root says where it belongs", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      createApp(WeiUI.SelectItem, { value: "a" }).mount(document.createElement("div")),
    ).toThrow("<SelectItem> must be rendered inside <Select>");
    warn.mockRestore();
  });
});
