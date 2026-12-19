import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createMessageController,
  createMessageListController,
  type MessageOptions,
  messagePartKeys,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { recordingAnnouncer } from "./helpers";

function setup(options: Partial<MessageOptions> = {}) {
  const { announcer, said } = recordingAnnouncer();
  const controller = createMessageController({
    id: "m1",
    role: "assistant",
    announcer,
    ...options,
  });
  return { controller, said };
}

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createMessageController: parts", () => {
  it("is an article named by its author, busy while streaming", () => {
    const { controller } = setup({ status: "streaming" });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-wui-component": "message",
      "data-part": "root",
      "data-state": "streaming",
      "data-role": "assistant",
      "aria-labelledby": "m1-author",
      "aria-busy": "true",
    });
    expect(controller.getAuthorProps().attributes?.id).toBe("m1-author");
    controller.syncStatus("complete");
    expect(controller.getRootProps().attributes?.["aria-busy"]).toBeUndefined();
  });

  it("names the author by role when no name is given", () => {
    expect(setup({ role: "user" }).controller.getAuthorName()).toBe("You");
    expect(setup().controller.getAuthorName()).toBe("Assistant");
    expect(setup({ authorName: "Claude" }).controller.getAuthorName()).toBe("Claude");
    expect(
      setup({
        role: "user",
        strings: { "message.author.user": "Du" },
        locale: "de",
      }).controller.getAuthorName(),
    ).toBe("Du");
  });

  it("shows status text for pending, stopped and error only", () => {
    const { controller } = setup({ status: "pending" });
    expect(controller.getStatusText()).toBe("Sending");
    for (const [status, text] of [
      ["streaming", undefined],
      ["complete", undefined],
      ["stopped", "Stopped"],
      ["error", "Response failed"],
    ] as const) {
      controller.syncStatus(status);
      expect(controller.getStatusText()).toBe(text);
    }
    expect(controller.getStatusProps().attributes).not.toHaveProperty("role");
  });

  it("an actions group, a decorative avatar and a time", () => {
    const { controller } = setup();
    expect(controller.getActionsProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Message actions",
    });
    expect(controller.getAvatarProps(true).attributes).toMatchObject({ alt: "" });
    expect(controller.getAvatarProps().attributes).toMatchObject({ "aria-hidden": "true" });
    expect(controller.getTimeProps("2026-12-17T10:00:00Z").attributes).toMatchObject({
      datetime: "2026-12-17T10:00:00Z",
    });
  });
});

describe("createMessageController: announcing (§4.2)", () => {
  it("the first status is a baseline: hydration and history say nothing", () => {
    const { controller, said } = setup({ status: "streaming" });
    controller.syncStatus("streaming");
    expect(said).toEqual([]);
  });

  it("Responding, then Response complete", () => {
    const { controller, said } = setup({ status: "pending" });
    controller.syncStatus("pending");
    controller.syncStatus("streaming");
    controller.syncStatus("complete");
    expect(said).toEqual(["polite/status: Responding", "polite/status: Response complete"]);
  });

  it("stopped is polite, an error assertive with its reason cut at 160 characters", () => {
    const long = "x".repeat(300);
    const { controller, said } = setup({ status: "streaming", error: () => ({ message: long }) });
    controller.syncStatus("streaming");
    controller.syncStatus("stopped");
    controller.syncStatus("streaming");
    controller.syncStatus("error");
    expect(said[0]).toBe("polite/status: Response stopped");
    expect(said[2]).toMatch(/^assertive\/status: Response failed: x+…$/);
    expect(said[2]?.length).toBe("assertive/status: Response failed: ".length + 160);
  });

  it("an error without a reason says only that it failed", () => {
    const { controller, said } = setup({ status: "streaming" });
    controller.syncStatus("streaming");
    controller.syncStatus("error");
    expect(said).toEqual(["assertive/status: Response failed"]);
  });

  it("a message that arrived live speaks its first status", () => {
    const streaming = setup({ status: "streaming" });
    streaming.controller.arrived();
    expect(streaming.said).toEqual(["polite/status: Responding"]);
    const complete = setup({ status: "complete" });
    complete.controller.arrived();
    expect(complete.said).toEqual(["polite/status: Response complete"]);
  });

  it("only assistant messages are announced", () => {
    const { controller, said } = setup({ role: "user", status: "pending" });
    controller.arrived();
    controller.syncStatus("complete");
    expect(said).toEqual([]);
  });

  it("with no announcer it reports WUI208 and stays silent", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const controller = createMessageController({ id: "m", role: "assistant", status: "pending" });
    controller.syncStatus("pending");
    controller.syncStatus("streaming");
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI208");
  });
});

describe("messagePartKeys", () => {
  it("keys parts by their own id where they have one, else by type and place; all unique", () => {
    expect(
      messagePartKeys([
        { type: "text", text: "a" },
        { type: "tool-call", toolCallId: "call-1", name: "search", status: "running" },
        { type: "text", text: "b" },
        { type: "source", sourceId: "s1" },
        { type: "source", sourceId: "s1" },
        { type: "file", mediaType: "image/png" },
      ]),
    ).toEqual(["text:0", "tool-call:call-1", "text:1", "source:s1", "source:s1#1", "file:0"]);
  });
});

describe("createMessageController: in a list", () => {
  it("its root carries the list's props for its place", () => {
    const list = createMessageListController({ id: "log", count: 2 });
    const { controller } = setup({ list, index: 1 });
    const attributes = controller.getRootProps().attributes ?? {};
    expect(attributes["aria-posinset"]).toBe(2);
    expect(attributes.tabindex).toBe(0);
    expect(attributes["aria-labelledby"]).toBe("m1-author");
  });

  it("placed: a message appended live says so, and tells what waits for it", () => {
    const state = { count: 1 };
    const list = createMessageListController({ id: "log", count: () => state.count });
    list.sync();
    state.count = 2;
    list.sync();
    const { controller, said } = setup({ list, index: 1, status: "streaming" });
    const heard: string[] = [];
    controller.whenArrived(() => heard.push("text"));
    controller.syncStatus("streaming");
    const unregister = controller.placed();
    expect(said).toEqual(["polite/status: Responding"]);
    expect(heard).toEqual(["text"]);
    controller.whenArrived(() => heard.push("later"));
    expect(heard).toEqual(["text", "later"]);
    unregister();
  });

  it("placed: a message from history says nothing", () => {
    const list = createMessageListController({ id: "log", count: 2 });
    list.sync();
    const { controller, said } = setup({ list, index: 1 });
    controller.syncStatus("complete");
    controller.placed();
    expect(said).toEqual([]);
  });

  /** A list of one, released (unseen counts), with a second message appended and not synced yet. */
  const appendedBeforeSync = () => {
    const state = { count: 1 };
    const list = createMessageListController({ id: "log", count: () => state.count });
    list.sync();
    list.intent("toward-start");
    state.count = 2;
    return list;
  };

  it("placed twice (a runtime's mount effect run again): one arrival, one unseen", () => {
    const list = appendedBeforeSync();
    const { controller, said } = setup({ list, index: 1, status: "streaming" });
    controller.syncStatus("streaming");
    const first = controller.placed();
    first();
    const second = controller.placed();
    expect(list.getState().unseen).toBe(1);
    expect(said).toEqual(["polite/status: Responding"]);
    second();
  });

  it("placed again after its unregister: not a new arrival; the ID registers again", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const list = appendedBeforeSync();
    const { controller } = setup({ list, index: 1 });
    controller.placed()();
    list.sync();
    controller.placed()();
    const again = controller.placed();
    expect(list.getState().unseen).toBe(1);
    expect(warn).not.toHaveBeenCalled();
    again();
  });

  it("placed while still registered: the ID twice is still WUI202", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const list = appendedBeforeSync();
    const { controller } = setup({ list, index: 1 });
    controller.placed();
    controller.placed();
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI202");
  });
});
