import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Kbd } from "../Kbd";

afterEach(() => vi.unstubAllGlobals());

/** The page's navigator, as on a machine of `platform`. */
function onPlatform(platform: string) {
  vi.stubGlobal("navigator", { ...navigator, platform, userAgentData: undefined });
}

describe("Kbd", () => {
  it("renders a <kbd> element", () => {
    render(<Kbd>Ctrl</Kbd>);
    expect(screen.getByText("Ctrl").tagName).toBe("KBD");
  });

  it("applies wui-kbd class", () => {
    render(<Kbd>Ctrl</Kbd>);
    expect(screen.getByText("Ctrl").className).toContain("wui-kbd");
  });

  it("merges custom className", () => {
    render(<Kbd className="extra">Ctrl</Kbd>);
    expect(screen.getByText("Ctrl").className).toContain("extra");
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Kbd ref={ref}>Ctrl</Kbd>);
    expect(ref.current).toBeInstanceOf(HTMLElement);
  });

  it("shows a shortcut for the platform, decided on the client, with every key named", () => {
    onPlatform("MacIntel");
    const { container } = render(<Kbd shortcut="mod+k" />);
    expect(container.querySelector("[aria-hidden]")).toHaveTextContent("⌘K");
    expect(container.querySelector("kbd")).toHaveTextContent(/Command K$/);
    onPlatform("Win32");
    const other = render(<Kbd shortcut="mod+shift+p" />);
    expect(other.container.querySelector("[aria-hidden]")).toHaveTextContent("Ctrl+Shift+P");
  });

  it("renders the neutral form on the server", () => {
    onPlatform("MacIntel");
    const html = renderToString(<Kbd shortcut="mod+k" />);
    expect(html).toContain("Ctrl/⌘+K");
    expect(html).toContain("Control or Command K");
  });
});
