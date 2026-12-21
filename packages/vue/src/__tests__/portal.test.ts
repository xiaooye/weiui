/*
 * `Portal` (this runtime's own, over `Teleport`): where its content is as its props change and
 * as it goes, and that a server renders none of it. Where it renders is the scenarios' to check.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, createSSRApp, defineComponent, h, inject, nextTick, provide, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { Portal } from "../index";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Portal", () => {
  it("moves its content as `disabled` and `container` change, and takes it away as it goes", async () => {
    const disabled = ref(true);
    const container = ref<Element | null>(null);
    const root = document.createElement("div");
    const other = document.createElement("div");
    document.body.append(root, other);
    const app = createApp(() =>
      h(Portal, { disabled: disabled.value, container: container.value }, () =>
        h("p", { id: "content" }, "Content"),
      ),
    );
    app.mount(root);
    await nextTick();
    const content = () => document.getElementById("content");
    expect(content()?.parentElement).toBe(root);
    disabled.value = false;
    await nextTick();
    expect(content()?.parentElement).toBe(document.body);
    container.value = other;
    await nextTick();
    expect(content()?.parentElement).toBe(other);
    app.unmount();
    expect(content()).toBeNull();
  });

  it("keeps what is provided where it is written", async () => {
    const Reader = defineComponent(() => () => h("p", { id: "read" }, inject("word", "none")));
    const root = document.createElement("div");
    document.body.append(root);
    createApp(
      defineComponent(() => {
        provide("word", "given");
        return () => h(Portal, null, () => h(Reader));
      }),
    ).mount(root);
    await nextTick();
    expect(document.getElementById("read")?.textContent).toBe("given");
  });

  it("renders nothing on a server, and its content in place while disabled", async () => {
    const render = (disabled: boolean) =>
      renderToString(createSSRApp(() => h(Portal, { disabled }, () => h("p", "Content"))));
    expect(await render(false)).not.toContain("Content");
    expect(await render(true)).toContain("<p>Content</p>");
  });
});
