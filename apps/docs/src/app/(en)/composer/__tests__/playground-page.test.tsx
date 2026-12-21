import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

vi.mock("../../../../components/chrome/Header", () => ({
  Header: () => null,
}));

import ChinesePlayground from "../../../zh/playground/page";
import PlaygroundPage from "../../playground/page";

const at = (url: string) => window.history.replaceState(null, "", url);
const component = () => new URLSearchParams(window.location.search).get("component");

/** The browser's storage, over a map (Node's own `localStorage` hides jsdom's). */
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
const stored = () => [...map.keys()].filter((key) => key.startsWith("weiui-composer:"));

beforeEach(() => {
  vi.stubGlobal("localStorage", storage);
  map.clear();
  at("/playground");
});

describe("the playground: the Composer on one component", () => {
  it("opens the component the address names, with its properties and no palette or layers", async () => {
    at("/playground?component=Dialog");
    render(<PlaygroundPage />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Component Playground" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change the component: Dialog" })).toBeVisible();
    expect(screen.getByRole("complementary", { name: "Properties" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Component palette" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Layers" })).toBeNull();
    expect(screen.getByText(/Not saved: a scratch copy/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open in Composer" })).toBeEnabled();
    // Design, preview and code; the JSON view is the Composer's.
    for (const mode of ["Design", "Preview", "Code"])
      expect(screen.getByRole("button", { name: mode, pressed: mode === "Design" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "JSON" })).toBeNull();
    expect(stored()).toEqual([]);
  });

  it("opens the default component for a name it does not offer, and says so", async () => {
    at("/playground?component=Nope");
    render(<PlaygroundPage />);
    expect(
      await screen.findByText(
        "“Nope” is not a component the playground offers. Showing Button instead.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change the component: Button" })).toBeVisible();
    expect(component()).toBe("Button");
  });

  it("shows the component's own code, without the design's root", async () => {
    const user = userEvent.setup();
    at("/playground?component=Button");
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Code" }));
    const code = document.querySelector(".wc-code")?.textContent ?? "";
    expect(code).toContain("<Button");
    expect(code).not.toContain("Stack");
    await user.click(screen.getByRole("button", { name: "Vue" }));
    expect(document.querySelector(".wc-code")?.textContent).toContain("<Button");
  });

  it("changes the component from its picker, and the address follows, Back included", async () => {
    const user = userEvent.setup();
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Change the component: Button" }));
    const search = await screen.findByPlaceholderText("Search components");
    await user.type(search, "Switch");
    const option = screen
      .getAllByRole("option")
      .find((each) => each.textContent?.startsWith("Switch"));
    expect(option).toBeDefined();
    if (option) await user.click(option);
    expect(
      await screen.findByRole("button", { name: "Change the component: Switch" }),
    ).toBeVisible();
    expect(component()).toBe("Switch");
    expect(document.querySelector(".wc-status")).toHaveTextContent("Showing Switch");
    act(() => {
      at("/playground?component=Button");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByRole("button", { name: "Change the component: Button" })).toBeVisible();
    expect(stored()).toEqual([]);
  });

  it("opens the scratch design in the Composer as a design of its own", async () => {
    const user = userEvent.setup();
    at("/playground?component=Dialog");
    map.set("weiui-composer:design:d-mine", "{}");
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Open in Composer" }));
    const open = map.get("weiui-composer:open");
    expect(open).toMatch(/^d-/);
    expect(open).not.toBe("d-mine");
    const record = JSON.parse(map.get(`weiui-composer:design:${open}`) ?? "{}");
    expect(record.name).toBe("Dialog");
    expect(map.get("weiui-composer:design:d-mine")).toBe("{}");
  });

  it("copies the scratch design for an agent: a Composer link with the tool that reads it", async () => {
    const user = userEvent.setup();
    at("/playground?component=Dialog");
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Copy for agent" }));
    const text = await navigator.clipboard.readText();
    expect(text).toContain("WeiUI Composer design, “Dialog”, revision ");
    expect(text).toContain("read_design");
    expect(text).toMatch(/\nhttp:\/\/localhost(:\d+)?\/composer#design=1\.z\.[\w-]+$/);
    expect(await screen.findByText(/Copied for an agent/)).toBeInTheDocument();
  });

  it("shows the text to copy by hand when the clipboard refuses it", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied"));
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Copy for agent" }));
    const dialog = await screen.findByRole("dialog", { name: "Text for the agent" });
    const field = within(dialog).getByRole("textbox", { name: "Text for the agent" });
    expect((field as HTMLTextAreaElement).value).toMatch(/read_design[\s\S]*#design=1\.z\./);
    await user.click(within(dialog).getByRole("button", { name: "Copy text" }));
    expect(await navigator.clipboard.readText()).toBe((field as HTMLTextAreaElement).value);
  });

  it("lists every offered component in the picker, with the palette's marks", async () => {
    const user = userEvent.setup();
    render(<PlaygroundPage />);
    await user.click(await screen.findByRole("button", { name: "Change the component: Button" }));
    const dialog = await screen.findByRole("dialog");
    const names = within(dialog)
      .getAllByRole("option")
      .map((each) => each.textContent ?? "");
    expect(names.some((name) => name.includes("React only"))).toBe(true);
    expect(names.some((name) => name.startsWith("Dialog"))).toBe(true);
  });

  it("is in Chinese at /zh/playground", async () => {
    at("/zh/playground?component=Dialog");
    render(<ChinesePlayground />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "组件演练场" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更换组件：Dialog" })).toBeVisible();
    expect(screen.getByRole("button", { name: "在 Composer 中打开" })).toBeVisible();
  });
});
