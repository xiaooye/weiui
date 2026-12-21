import { describe, expect, it, vi } from "vitest";
import { createActionDispatcher } from "../actions";
import { createCatalog } from "../catalog/catalog";
import { createDataStore } from "../data";
import type { GenNode } from "../format";
import { validateDocument } from "../validate";
import { catalog, documents } from "./fixtures/documents";

const tree = (name: keyof typeof documents) => {
  const result = validateDocument(documents[name], catalog, { mode: "strict" });
  if (result.tree === undefined) throw new Error("fixture");
  return result.tree;
};

const node = (name: keyof typeof documents, id: string): GenNode => {
  const found = tree(name).nodes.get(id);
  if (found === undefined) throw new Error(id);
  return found;
};

/** A node as a tampered document (or a bug) could hand the dispatcher, past validation. */
const forged = (on: GenNode["on"]): GenNode => ({ ...node("cardList", "p1-open"), on });

describe("createActionDispatcher", () => {
  it("runs a declared action with its params and context", () => {
    const open = vi.fn(() => "opened");
    const dispatcher = createActionDispatcher({ catalog, handlers: { "open-project": open } });
    const result = dispatcher.dispatch(node("cardList", "p2-open"), "press", { a: 1 });
    expect(result).toEqual({ status: "ran", result: "opened" });
    expect(open).toHaveBeenCalledWith(
      { id: "p2" },
      { action: "open-project", event: "press", nodeId: "p2-open", data: { a: 1 } },
    );
  });

  it("falls back to onAction, and does nothing for an event with no handler", () => {
    const onAction = vi.fn();
    const dispatcher = createActionDispatcher({ catalog, onAction });
    expect(dispatcher.dispatch(node("cardList", "p1-open"), "press", {}).status).toBe("ran");
    expect(onAction).toHaveBeenCalledWith(
      "open-project",
      { id: "p1" },
      expect.objectContaining({ nodeId: "p1-open" }),
    );
    expect(dispatcher.dispatch(node("cardList", "p1-open"), "change", {})).toEqual({
      status: "none",
    });
    expect(dispatcher.dispatch(node("cardList", "p1-name"), "press", {})).toEqual({
      status: "none",
    });
  });

  it("checks the action and its params again when it fires, and runs nothing it refuses", () => {
    const handlers = { "open-project": vi.fn(), "save-settings": vi.fn() };
    const onReject = vi.fn();
    const onAction = vi.fn();
    const dispatcher = createActionDispatcher({ catalog, handlers, onReject, onAction });
    const refused = [
      forged({ press: { action: "rm-rf" } }),
      forged({ press: { action: "open-project", params: { id: "../../etc" } } }),
      forged({ press: { action: "open-project", params: {} } }),
      forged({ press: { action: "open-project", params: { id: "p1", admin: true } } }),
      forged({ press: { action: "save-settings", params: { anything: 1 } } }),
      forged({ press: { action: "toString" } }),
      forged({ press: { action: "__proto__" } }),
    ];
    for (const target of refused)
      expect(dispatcher.dispatch(target, "press", {}).status).toBe("rejected");
    expect(onReject).toHaveBeenCalledTimes(refused.length);
    expect(onReject.mock.calls[0]?.[0][0]).toMatchObject({
      code: "unknown-action",
      hint: expect.stringContaining("open-project"),
    });
    expect(onReject.mock.calls[1]?.[0][0]).toMatchObject({
      code: "invalid-params",
      path: "nodes.p1-open.on.press.params.id",
    });
    expect(handlers["open-project"]).not.toHaveBeenCalled();
    expect(handlers["save-settings"]).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
  });

  it("asks before a destructive action and runs it only once approved", () => {
    const remove = vi.fn(() => "deleted");
    const listener = vi.fn();
    const dispatcher = createActionDispatcher({ catalog, handlers: { "delete-account": remove } });
    dispatcher.subscribe(listener);
    const first = dispatcher.dispatch(node("settingsPanel", "delete"), "press", {});
    expect(first.status).toBe("confirming");
    if (first.status !== "confirming") return;
    expect(first.request).toMatchObject({
      action: "delete-account",
      title: "Delete your account?",
      description: "Your projects and settings are removed for good.",
      status: "pending",
    });
    expect(remove).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(1);
    // A second press while one waits does not stack another, nor run.
    expect(dispatcher.dispatch(node("settingsPanel", "delete"), "press", {})).toEqual({
      status: "busy",
    });
    // A wrong id approves nothing.
    expect(dispatcher.approve(first.request.id + 1)).toEqual({ status: "none" });
    expect(remove).not.toHaveBeenCalled();
    expect(dispatcher.approve(first.request.id)).toEqual({ status: "ran", result: "deleted" });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(dispatcher.getState().request?.status).toBe("approved");
    // Approving twice runs it once.
    expect(dispatcher.approve(first.request.id)).toEqual({ status: "none" });
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("runs nothing when the user denies", () => {
    const remove = vi.fn();
    const dispatcher = createActionDispatcher({ catalog, handlers: { "delete-account": remove } });
    const result = dispatcher.dispatch(node("settingsPanel", "delete"), "press", {});
    if (result.status !== "confirming") throw new Error(result.status);
    dispatcher.deny(result.request.id);
    expect(dispatcher.getState().request?.status).toBe("denied");
    expect(dispatcher.approve(result.request.id)).toEqual({ status: "none" });
    expect(remove).not.toHaveBeenCalled();
    // A new press asks again.
    expect(dispatcher.dispatch(node("settingsPanel", "delete"), "press", {}).status).toBe(
      "confirming",
    );
  });

  it("titles a confirmation from the action when the host gives no words", () => {
    const host = createCatalog({ actions: { wipe: { destructive: true } } });
    const target = { ...node("settingsPanel", "delete"), on: { press: { action: "wipe" } } };
    const result = createActionDispatcher({ catalog: host }).dispatch(target, "press", {});
    expect(result).toMatchObject({ status: "confirming", request: { title: "wipe" } });
    if (result.status === "confirming") expect("description" in result.request).toBe(false);
  });
});

describe("createCatalog actions", () => {
  it("refuses a bad action name or params schema", () => {
    expect(() => createCatalog({ actions: { "bad name": {} } })).toThrow();
    expect(() =>
      createCatalog({ actions: { ok: { params: { type: "object", $ref: "#/x" } as never } } }),
    ).toThrow();
    expect(() => createCatalog({ components: ["Marquee"] })).toThrow();
    expect(() => createCatalog({ components: ["UsageMeter"] })).toThrow(/preview/);
    expect(
      createCatalog({ components: ["UsageMeter"], preview: true }).components.has("UsageMeter"),
    ).toBe(true);
  });
});

describe("createDataStore", () => {
  it("keeps what the user typed over what the document says, until the document changes it", () => {
    const listener = vi.fn();
    const store = createDataStore({ form: { name: "", topic: "support" } }, listener);
    store.write("/form/name", "Ada");
    expect(store.read("/form/name")).toBe("Ada");
    expect(store.get()).toEqual({ form: { name: "Ada", topic: "support" } });
    expect(listener).toHaveBeenCalledTimes(1);
    store.setBase({ form: { name: "", topic: "sales" } });
    expect(store.get()).toEqual({ form: { name: "Ada", topic: "sales" } });
    store.write("/__proto__/polluted", true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
