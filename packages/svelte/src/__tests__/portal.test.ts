/*
 * `Portal` (this runtime's own): where its content is as its props change and as it goes, and
 * that it keeps the contexts of where it is written. Where it renders is the scenarios' to check;
 * that a server renders none of it, `ssr.ssr.test.ts`.
 */
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import PortalHost from "./PortalHost.svelte";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Portal", () => {
  it("moves its content as `disabled` and `container` change, keeps its contexts, and takes it away as it goes", async () => {
    const root = document.createElement("div");
    const other = document.createElement("div");
    document.body.append(root, other);
    const host = mount(PortalHost, { target: root });
    flushSync();
    const content = () => document.getElementById("content");
    expect(content()?.parentElement).toBe(root);
    expect(content()?.textContent).toBe("given");
    host.enable();
    flushSync();
    expect(content()?.parentElement).toBe(document.body);
    expect(content()?.textContent).toBe("given");
    host.into(other);
    flushSync();
    expect(content()?.parentElement).toBe(other);
    await unmount(host);
    expect(content()).toBeNull();
  });
});
