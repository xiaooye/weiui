import { createTabsController } from "@weiui/core";
import { describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";
import { partProps } from "../binding/part-props";
import { useCoreController } from "../binding/use-core-controller";

describe("partProps", () => {
  const core = {
    attributes: { role: "tab", "aria-selected": false, hidden: false, inert: true, tabindex: -1 },
    listeners: { click: vi.fn(), keydown: vi.fn() },
    style: { "inset-inline-start": "4px" },
  };

  it("puts the consumer's attributes over Core's; one left undefined removes nothing", () => {
    const props = partProps(core, { role: "button", tabindex: undefined, class: "mine" });
    expect(props).toMatchObject({ role: "button", tabindex: -1, class: "mine" });
  });

  it("writes HTML's boolean attributes as present or absent, ARIA's as Core gave them", () => {
    const props = partProps(core);
    expect(props.hidden).toBeUndefined();
    expect(props.inert).toBe("");
    expect(props["aria-selected"]).toBe(false);
  });

  it("names Core's listeners as Vue does, the consumer's first, with a veto", () => {
    const own = vi.fn((event: Event) => event.preventDefault());
    const props = partProps(core, { onClick: own, onKeydown: [vi.fn()] });
    (props.onClick as (event: Event) => void)(new Event("click", { cancelable: true }));
    expect(own).toHaveBeenCalledOnce();
    expect(core.listeners.click).not.toHaveBeenCalled();
    (props.onKeydown as (event: Event) => void)(new Event("keydown", { cancelable: true }));
    expect(core.listeners.keydown).toHaveBeenCalledOnce();
  });

  it("lets the keys Core computed win in a style", () => {
    const props = partProps(core, { style: { "inset-inline-start": "0", color: "red" } });
    expect(props.style).toEqual([{ "inset-inline-start": "0", color: "red" }, core.style]);
  });
});

describe("useCoreController", () => {
  it("creates the controller once, re-renders on its state, and lets go on unmount", async () => {
    const create = vi.fn(() => createTabsController({ id: "t", defaultValue: "a" }));
    let unsubscribed = 0;
    let api: ReturnType<typeof create> | undefined;
    const App = defineComponent({
      setup() {
        const { read } = useCoreController(() => {
          const controller = create();
          const subscribe = controller.subscribe;
          api = Object.assign(controller, {
            subscribe: (listener: Parameters<typeof subscribe>[0]) => {
              const stop = subscribe(listener);
              return () => {
                unsubscribed += 1;
                stop();
              };
            },
          });
          return api;
        });
        return () => h("p", read().getState().value);
      },
    });
    const container = document.createElement("div");
    const app = createApp(App);
    app.mount(container);
    api?.select("b");
    await nextTick();
    expect(container.textContent).toBe("b");
    expect(create).toHaveBeenCalledOnce();
    app.unmount();
    expect(unsubscribed).toBe(1);
  });
});
