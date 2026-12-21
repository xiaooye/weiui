/*
 * The strings a component renders: its group's English defaults with no provider around it, the
 * provider's (a whole locale pack, or some entries over an outer provider's) inside one. Each
 * component imports only its own group's defaults; the provider keeps only what it was given.
 */
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { outside } from "../binding/config.svelte.ts";
import Localization from "./Localization.svelte";

let mounted: ReturnType<typeof mount> | undefined;
afterEach(() => {
  if (mounted) unmount(mounted);
  mounted = undefined;
  document.body.innerHTML = "";
});

function show(props: Record<string, unknown>) {
  mounted = mount(Localization, { target: document.body, props });
  flushSync();
  return {
    spinner: document.querySelector(".wui-spinner")?.getAttribute("aria-label"),
    dialogClose: document.querySelector(".wui-dialog__close")?.getAttribute("aria-label"),
    select: document.querySelector("[data-wui-component='select'][data-part='trigger']")
      ?.textContent,
    commandPalette: document.querySelector("input[placeholder]")?.getAttribute("placeholder"),
  };
}

describe("built-in strings", () => {
  it("are the English defaults with no provider around the components", () => {
    const shown = show({});
    expect(shown.spinner).toBe("Loading");
    expect(shown.dialogClose).toBe("Close");
    expect(shown.select).toContain("Select…");
    expect(shown.commandPalette).toBe("Type a command or search…");
    // No provider, no table: each component brought its own group.
    expect(outside.strings).toBeUndefined();
  });

  it("are the locale pack's inside a provider given `zh-CN`", () => {
    const shown = show({ pack: true });
    expect(shown.spinner).toBe("加载中");
    expect(shown.dialogClose).toBe("关闭");
    expect(shown.select).toContain("请选择…");
    expect(shown.commandPalette).toBe("输入命令或搜索…");
  });

  it("are a provider's own entries over the outer provider's, group by group", () => {
    const shown = show({ pack: true, strings: { dialog: { close: "收起" } } });
    expect(shown.dialogClose).toBe("收起");
    expect(shown.spinner).toBe("加载中");
  });

  it("are some entries over the English defaults in a provider given no pack", () => {
    const shown = show({ strings: { spinner: { label: "Working" } } });
    expect(shown.spinner).toBe("Working");
    expect(shown.dialogClose).toBe("Close");
  });
});
