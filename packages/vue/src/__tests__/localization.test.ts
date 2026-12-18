/*
 * The strings a component renders: its group's English defaults with no provider around it, the
 * provider's (a whole locale pack, or some entries over an outer provider's) inside one. Each
 * component imports only its own group's defaults; the provider keeps only what it was given.
 */
import { zhCN } from "@weiui/core/locales/zh-CN";
import { afterEach, describe, expect, it } from "vitest";
import { type Component, createApp, defineComponent, h, nextTick } from "vue";
import { outside } from "../binding/config";
import {
  Button,
  CommandPalette,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  useWeiUI,
  WeiUIProvider,
} from "../index";

const mounted: (() => void)[] = [];
afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount();
  document.body.innerHTML = "";
});

function mount(component: Component): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  const app = createApp(component);
  app.mount(host);
  mounted.push(() => app.unmount());
  return host;
}

/** Spinner, a loading Button, an open Dialog, a Select and an open CommandPalette. */
const page = () => [
  h(Spinner),
  h(Button, { loading: true }, () => "Save"),
  h(Dialog, { defaultOpen: true }, () =>
    h(DialogContent, { inline: true }, () => [h(DialogTitle, () => "Title"), h(DialogClose)]),
  ),
  h(Select, null, () => [
    h(SelectTrigger, null, () => h(SelectValue)),
    h(SelectContent, null, () => h(SelectItem, { value: "a" }, () => "A")),
  ]),
  h(CommandPalette, { open: true, items: [], label: "Commands" }),
];

function read() {
  return {
    spinner: document.querySelector(".wui-spinner")?.getAttribute("aria-label"),
    dialogClose: document.querySelector(".wui-dialog__close")?.getAttribute("aria-label"),
    select: document.querySelector("[data-wui-component='select'][data-part='trigger']")
      ?.textContent,
    commandPalette: document
      .querySelector("[data-wui-component='command-palette'] input, .wui-command-palette input")
      ?.getAttribute("placeholder"),
  };
}

describe("built-in strings", () => {
  it("are the English defaults with no provider around the components", async () => {
    mount(defineComponent({ render: page }));
    await nextTick();
    const shown = read();
    expect(shown.spinner).toBe("Loading");
    expect(shown.dialogClose).toBe("Close");
    expect(shown.select).toContain("Select…");
    expect(shown.commandPalette).toBe("Type a command or search…");
    // No provider, no table: each component brought its own group.
    expect(outside.strings).toBeUndefined();
  });

  it("are the locale pack's inside a provider given `zh-CN`", async () => {
    mount(defineComponent({ render: () => h(WeiUIProvider, zhCN, page) }));
    await nextTick();
    const shown = read();
    expect(shown.spinner).toBe("加载中");
    expect(shown.dialogClose).toBe("关闭");
    expect(shown.select).toContain("请选择…");
    expect(shown.commandPalette).toBe("输入命令或搜索…");
  });

  it("are a provider's own entries over the outer provider's, group by group", async () => {
    mount(
      defineComponent({
        render: () =>
          h(WeiUIProvider, zhCN, () =>
            h(WeiUIProvider, { strings: { dialog: { close: "收起" } } }, page),
          ),
      }),
    );
    await nextTick();
    const shown = read();
    expect(shown.dialogClose).toBe("收起");
    expect(shown.spinner).toBe("加载中");
  });

  it("are some entries over the English defaults in a provider given no pack", async () => {
    mount(
      defineComponent({
        render: () => h(WeiUIProvider, { strings: { spinner: { label: "Working" } } }, page),
      }),
    );
    await nextTick();
    const shown = read();
    expect(shown.spinner).toBe("Working");
    expect(shown.dialogClose).toBe("Close");
  });

  it("says a loading Button's status in the provider's language", async () => {
    let loading = false;
    const App = defineComponent({
      data: () => ({ loading }),
      render() {
        return h(WeiUIProvider, zhCN, () =>
          h(Button, { loading: this.loading, onClick: () => (this.loading = true) }, () => "保存"),
        );
      },
    });
    const host = mount(App);
    await nextTick();
    host.querySelector("button")?.click();
    loading = true;
    await nextTick();
    await new Promise((done) => setTimeout(done, 40));
    expect(document.getElementById("wui-live-region-polite")?.textContent).toBe("加载中");
  });
});

describe("useWeiUI", () => {
  it("gives an application the whole table: the defaults, under the providers' entries", () => {
    let seen: ReturnType<typeof useWeiUI> | undefined;
    const Reader = defineComponent({
      setup() {
        seen = useWeiUI();
        return () => null;
      },
    });
    mount(defineComponent({ render: () => h(Reader) }));
    expect(seen?.strings("dialog").close).toBe("Close");
    expect(seen?.config().strings.ai["message.author.user"]).toBe("You");
    expect(seen?.config().provided).toBe(false);
    mount(
      defineComponent({
        render: () => h(WeiUIProvider, { strings: { dialog: { close: "Shut" } } }, () => h(Reader)),
      }),
    );
    expect(seen?.strings("dialog").close).toBe("Shut");
    expect(seen?.strings("spinner").label).toBe("Loading");
    expect(seen?.locale()).toBe("en-US");
  });
});
