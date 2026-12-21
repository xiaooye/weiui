import { act, render, screen } from "@testing-library/react";
import { ANNOUNCE_DELAY, type Announcer, createAnnouncer } from "@weiui/core/ai";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiProvider, useAiConfig, useAnnouncer, useReducedMotion } from "../ai-provider";

const regions = () =>
  Array.from(document.querySelectorAll('[data-wui-component="announcer"]')).map((region) => ({
    part: region.getAttribute("data-part"),
    role: region.getAttribute("role"),
    text: region.textContent,
  }));

function Speaker({ text, priority }: { text: string; priority?: "polite" | "assertive" }) {
  const announcer = useAnnouncer();
  return (
    <button type="button" onClick={() => announcer?.announce(text, { priority })}>
      Speak {text}
    </button>
  );
}

function Config() {
  const config = useAiConfig();
  return (
    <p>
      {[
        config.provided ? "provided" : "outside",
        config.locale,
        config.announce,
        config.text("working.label"),
        config.text("messageList.historyLoaded", { count: 1200 }),
        config.announcer === undefined ? "silent" : "speaks",
      ].join(" | ")}
    </p>
  );
}

describe("AiProvider", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("renders the announcer's two regions empty, on the server too", () => {
    const html = renderToString(
      <AiProvider>
        <p>Chat</p>
      </AiProvider>,
    );
    expect(html).toContain('data-wui-component="announcer" data-part="polite" role="status"');
    expect(html).toContain('data-part="assertive" role="alert"');

    render(<AiProvider />);
    expect(regions()).toEqual([
      { part: "polite", role: "status", text: "" },
      { part: "assertive", role: "alert", text: "" },
    ]);
    const polite = document.querySelector('[data-part="polite"]');
    expect(polite).toHaveAttribute("aria-live", "polite");
    expect(polite).toHaveAttribute("aria-atomic", "true");
    expect(polite).toHaveClass("wui-sr-only");
  });

  it("writes what is announced into its region after the delay, each time it is said", () => {
    render(
      <AiProvider>
        <Speaker text="Copied" />
        <Speaker text="Failed" priority="assertive" />
      </AiProvider>,
    );
    act(() => screen.getByRole("button", { name: "Speak Copied" }).click());
    expect(regions()[0]?.text).toBe("");
    act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY));
    expect(regions()[0]?.text).toBe("Copied");

    act(() => screen.getByRole("button", { name: "Speak Copied" }).click());
    expect(regions()[0]?.text).toBe("");
    act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY));
    expect(regions()[0]?.text).toBe("Copied");

    act(() => screen.getByRole("button", { name: "Speak Failed" }).click());
    act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY));
    expect(regions()[1]?.text).toBe("Failed");
    act(() => vi.advanceTimersByTime(7000));
    expect(regions().map((region) => region.text)).toEqual(["", ""]);
  });

  it("gives defaults and no announcer outside a provider", () => {
    render(<Config />);
    expect(document.querySelector("p")).toHaveTextContent(
      "outside | en-US | status | Working | 1,200 earlier messages loaded | silent",
    );
  });

  it("takes strings, locale and announce mode, an inner provider over an outer one", () => {
    render(
      <AiProvider strings={{ "working.label": "Busy" }} locale="de" announce="sentences">
        <AiProvider strings={{ "messageList.historyLoaded_other": "{count} geladen" }}>
          <Config />
        </AiProvider>
      </AiProvider>,
    );
    expect(document.querySelector("p")).toHaveTextContent(
      "provided | de | sentences | Busy | 1.200 geladen | speaks",
    );
  });

  it("has an inner provider speak through the outer announcer, with no regions of its own", () => {
    render(
      <AiProvider>
        <AiProvider announce="complete">
          <Speaker text="Inner" />
        </AiProvider>
      </AiProvider>,
    );
    expect(regions()).toHaveLength(2);
    act(() => screen.getByRole("button", { name: "Speak Inner" }).click());
    act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY));
    expect(regions()[0]?.text).toBe("Inner");
  });

  it("speaks through, and renders the regions of, an announcer it is given", () => {
    const announcer = createAnnouncer();
    render(
      <AiProvider announcer={announcer}>
        <Probe expected={announcer} />
      </AiProvider>,
    );
    expect(screen.getByText("given")).toBeInTheDocument();
    act(() => announcer.announce("From outside"));
    act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY));
    expect(regions()[0]?.text).toBe("From outside");
  });

  it("leaves nothing waiting once unmounted", () => {
    const { unmount } = render(
      <AiProvider>
        <Speaker text="Late" />
      </AiProvider>,
    );
    act(() => screen.getByRole("button", { name: "Speak Late" }).click());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

function Probe({ expected }: { expected: Announcer }) {
  return <span>{useAnnouncer() === expected ? "given" : "other"}</span>;
}

function Motion() {
  return <span>{useReducedMotion() ? "reduced" : "full"}</span>;
}

describe("useReducedMotion", () => {
  it("is false on the server and follows the media query in the page", () => {
    expect(renderToString(<Motion />)).toBe("<span>full</span>");
    const matchMedia = vi.fn(() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal("matchMedia", matchMedia);
    try {
      render(<Motion />);
      expect(screen.getByText("reduced")).toBeInTheDocument();
      expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
