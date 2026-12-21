import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

vi.mock("../../../../components/chrome/Header", () => ({
  Header: () => null,
}));

import ComposerPage from "../page";

/*
 * The page the server sent is hydrated: React hydrates a server-rendered Suspense boundary (the
 * Composer's) at its lowest priority, and an update a passive effect of that commit makes inherits
 * it (idle). Any other render goes first and leaves it out, so the start-up's own state — the
 * folder picker among it — could be missing from what the person sees for as long as the page is
 * busy (measured: Firefox, the dev server, six workers; the design menu opened without "Sync to a
 * folder…"). Here the menu is opened the moment the link's design is shown, before the scheduler
 * runs anything else.
 */

const DESIGN = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [{ id: "root", component: "Stack", children: [] }],
};
const LINK = `#design=1.b.${Buffer.from(JSON.stringify(DESIGN), "utf8").toString("base64url")}`;

const map = new Map<string, string>();
const storage = {
  get length() {
    return map.size;
  },
  key: (index: number) => [...map.keys()][index] ?? null,
  getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => void map.set(key, value),
  removeItem: (key: string) => void map.delete(key),
  clear: () => map.clear(),
};

let root: Root | undefined;
let container: HTMLElement | undefined;
const act = Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT");

beforeEach(() => {
  // Outside `act`: React's own scheduler decides what renders when, as in a browser.
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);
  vi.stubGlobal("localStorage", storage);
  map.clear();
  window.history.replaceState(null, "", `/composer${LINK}`);
  Reflect.set(window, "showDirectoryPicker", async () => ({}));
});
afterEach(() => {
  root?.unmount();
  container?.remove();
  root = undefined;
  container = undefined;
  Reflect.deleteProperty(window, "showDirectoryPicker");
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", act);
  vi.unstubAllGlobals();
});

describe("the Composer's start-up on a page the server rendered", () => {
  it("offers folder sync in the design menu as soon as the link's design is shown", async () => {
    const page = document.createElement("div");
    container = page;
    page.innerHTML = renderToString(<ComposerPage />);
    document.body.append(page);
    // The server's HTML is the default design's: the link's is there once the start-up ran.
    expect(page.querySelector(".wc-docbar .wc-save")).toBeNull();

    // Mutation records and React's own commit of a click come as microtasks: nothing the scheduler
    // runs later (as a task) gets between the design showing and the menu's items being read.
    const items = new Promise<string[]>((resolve) => {
      const opened = new MutationObserver(() => {
        if (!document.querySelector('[role="menu"]')) return;
        opened.disconnect();
        resolve(
          Array.from(document.querySelectorAll('[role="menuitem"]'), (item) =>
            (item.firstChild?.textContent ?? "").trim(),
          ),
        );
      });
      const shown = new MutationObserver(() => {
        if (!page.querySelector('.wc-docbar .wc-save[data-state="link"]')) return;
        shown.disconnect();
        opened.observe(document.body, { subtree: true, childList: true });
        page.querySelector<HTMLButtonElement>('.wc-docbar button[aria-haspopup="menu"]')?.click();
      });
      shown.observe(page, { subtree: true, childList: true, attributes: true });
    });
    const mismatches: unknown[] = [];
    root = hydrateRoot(page, <ComposerPage />, {
      onRecoverableError: (error) => void mismatches.push(error),
    });
    const names = await items;
    // Hydrated, not rendered again on the client (which would start it at another priority).
    expect(mismatches).toEqual([]);
    expect(names).toContain("Download file");
    expect(names[names.indexOf("Download file") + 1]).toBe("Sync to a folder…");
  });
});
