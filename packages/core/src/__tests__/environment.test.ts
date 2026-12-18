import { describe, expect, it, vi } from "vitest";
import {
  type EnvironmentView,
  readEnvironment,
  readEnvironmentFacts,
  readKeyboardInset,
  serverEnvironment,
  subscribeEnvironment,
  watchKeyboardInset,
} from "../environment";

/** A window whose media queries in `matching` match, and that reports changes to them. */
function fakeView(matching: string[], navigator?: EnvironmentView["navigator"]) {
  const listeners = new Map<string, Set<() => void>>();
  const view: EnvironmentView = {
    navigator,
    matchMedia: (query) => ({
      matches: matching.includes(query),
      addEventListener: (_type, listener) => {
        if (!listeners.has(query)) listeners.set(query, new Set());
        listeners.get(query)?.add(listener);
      },
      removeEventListener: (_type, listener) => listeners.get(query)?.delete(listener),
    }),
  };
  const change = (query: string) => {
    for (const listener of listeners.get(query) ?? []) listener();
  };
  return { view, change, listeners };
}

describe("environment", () => {
  it("is the server's answer with no window", () => {
    expect(readEnvironmentFacts(undefined)).toEqual(serverEnvironment);
    expect(readEnvironment("platform", undefined)).toBe("unknown");
    expect(subscribeEnvironment("reducedMotion", () => {}, undefined)).toBeTypeOf("function");
  });

  it("reads media facts, first matching query wins, and the unmatched value otherwise", () => {
    const { view } = fakeView(["(prefers-reduced-motion: reduce)", "(pointer: coarse)"]);
    expect(readEnvironment("reducedMotion", view)).toBe(true);
    expect(readEnvironment("pointer", view)).toBe("coarse");
    expect(readEnvironment("colorScheme", view)).toBe("light");
    expect(readEnvironment("hover", view)).toBe(false);
  });

  it("tells an Apple platform by userAgentData, then navigator.platform", () => {
    const read = (navigator: EnvironmentView["navigator"]) =>
      readEnvironment("platform", fakeView([], navigator).view);
    expect(read({ userAgentData: { platform: "macOS" }, platform: "Win32" })).toBe("apple");
    expect(read({ userAgentData: { platform: "" }, platform: "iPhone" })).toBe("apple");
    expect(read({ platform: "Win32" })).toBe("other");
    expect(read({ userAgentData: { platform: "Android" } })).toBe("other");
    expect(read({})).toBe("unknown");
  });

  it("calls back on a change to the fact's queries, until unsubscribed", () => {
    const { view, change, listeners } = fakeView([]);
    const listener = vi.fn();
    const stop = subscribeEnvironment("contrast", listener, view);
    change("(prefers-contrast: more)");
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    change("(prefers-contrast: more)");
    expect(listener).toHaveBeenCalledTimes(1);
    expect([...listeners.values()].every((set) => set.size === 0)).toBe(true);
  });

  it("measures the on-screen keyboard from the visual viewport", () => {
    const visual = {
      height: 500,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const view: EnvironmentView = { innerHeight: 800, visualViewport: visual };
    expect(readEnvironment("keyboardInset", view)).toBe(300);
    const stop = subscribeEnvironment("keyboardInset", () => {}, view);
    expect(visual.addEventListener).toHaveBeenCalledWith("resize", expect.any(Function));
    stop();
    expect(visual.removeEventListener).toHaveBeenCalledTimes(2);
  });

  it("reads and watches the keyboard on its own, for what needs no other fact", () => {
    const visual = {
      height: 500,
      offsetTop: 40,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const view: EnvironmentView = { innerHeight: 800, visualViewport: visual };
    expect(readKeyboardInset(view)).toBe(260);
    expect(readKeyboardInset(undefined)).toBe(0);
    expect(readKeyboardInset({ innerHeight: 800 })).toBe(0);
    const listener = vi.fn();
    const stop = watchKeyboardInset(listener, view);
    expect(visual.addEventListener).toHaveBeenCalledWith("scroll", listener);
    stop();
    expect(visual.removeEventListener).toHaveBeenCalledWith("resize", listener);
    expect(watchKeyboardInset(listener, undefined)).toBeTypeOf("function");
  });
});
