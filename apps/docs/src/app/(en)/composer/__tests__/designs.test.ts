import { createDocument, type Design, designJson } from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import {
  adoptDesign,
  freshId,
  listDesigns,
  OPEN_KEY,
  openStorage,
  outsideChange,
  recordKey,
  removeDesign,
  restore,
  restoreRecord,
  type StorageLike,
  saveDesign,
  setOpen,
} from "../designs";

/** A `Storage` over a map; `fail` makes the next writes throw like a browser does. */
function memory(fail?: () => Error): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      const error = fail?.();
      if (error) throw error;
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}
const quota = () => Object.assign(new Error("full"), { name: "QuotaExceededError" });
const design = (name: string, text = "Weekly digest"): Design => {
  const doc = createDocument("en");
  return {
    name,
    document: {
      ...doc,
      nodes: doc.nodes.map((node) => (node.id === "title" ? { ...node, children: text } : node)),
    },
  };
};

describe("designs in storage", () => {
  it("saves, lists by name and restores the one open last", () => {
    const storage = memory();
    expect(saveDesign(storage, "b", design("Beta")).ok).toBe(true);
    expect(saveDesign(storage, "a", design("Alpha")).ok).toBe(true);
    expect(listDesigns(storage).map((entry) => entry.name)).toEqual(["Alpha", "Beta"]);
    setOpen(storage, "b");
    expect(restore(storage).entry?.id).toBe("b");
    setOpen(storage, "gone");
    expect(restore(storage).entry?.id).toBe("a");
  });

  it("keeps a record that no longer reads, reports it and never opens it", () => {
    const storage = memory();
    storage.setItem(recordKey("bad"), '{"format":"weiui-composer","version":99}');
    storage.setItem(recordKey("junk"), "{ not json");
    saveDesign(storage, "ok", design("Fine"));
    setOpen(storage, "bad");
    const { entry, broken } = restore(storage);
    expect(entry?.id).toBe("ok");
    expect(broken.map((item) => item.id)).toEqual(["bad", "junk"]);
    expect(broken[0]?.broken[0]?.code).toBe("unsupported-version");
    expect(broken[1]?.text).toBe("{ not json");
    expect(storage.map.has(recordKey("bad"))).toBe(true);
  });

  it("restores nothing from an empty storage", () => {
    expect(restore(memory())).toEqual({ broken: [] });
  });

  it("says the storage is full, and leaves the record that was there", () => {
    let full = false;
    const storage = memory(() => (full ? quota() : (undefined as unknown as Error)));
    saveDesign(storage, "a", design("Alpha"));
    const before = storage.getItem(recordKey("a"));
    full = true;
    expect(saveDesign(storage, "a", design("Alpha", "Changed"))).toEqual({
      ok: false,
      reason: "quota",
    });
    expect(storage.getItem(recordKey("a"))).toBe(before);
  });

  it("says storage is unavailable when writing throws anything else", () => {
    const storage = memory(() => new Error("SecurityError"));
    expect(saveDesign(storage, "a", design("A"))).toEqual({ ok: false, reason: "unavailable" });
  });

  it("finds no storage where reaching or probing it throws", () => {
    expect(
      openStorage(() => {
        throw new Error("denied");
      }),
    ).toBeUndefined();
    expect(openStorage(() => memory(() => new Error("private")))).toBeUndefined();
    const storage = memory();
    expect(openStorage(() => storage)).toBe(storage);
    expect(storage.map.size).toBe(0);
  });

  it("removes a record, and puts it back byte for byte", () => {
    const storage = memory();
    saveDesign(storage, "a", design("Alpha"));
    const text = storage.getItem(recordKey("a")) ?? "";
    expect(removeDesign(storage, "a")).toBe(true);
    expect(listDesigns(storage)).toEqual([]);
    restoreRecord(storage, "a", text);
    expect(storage.getItem(recordKey("a"))).toBe(text);
  });

  it("ignores keys that are not records", () => {
    const storage = memory();
    storage.setItem("theme", "dark");
    storage.setItem(OPEN_KEY, "a");
    expect(listDesigns(storage)).toEqual([]);
  });

  it("makes ids none of the designs has", () => {
    const values = ["a", "a", "b"];
    expect(freshId(new Set(["d-a"]), () => values.shift() ?? "z")).toBe("d-b");
  });
});

describe("another tab", () => {
  const mine = design("Mine");
  it("is nothing when it wrote what this tab holds or last saved", () => {
    expect(outsideChange(designJson(mine), undefined, mine).kind).toBe("same");
    const saved = design("Mine", "Saved");
    expect(outsideChange(designJson(saved), saved, mine).kind).toBe("same");
  });

  it("is a conflict when it wrote another revision", () => {
    const theirs = design("Mine", "Theirs");
    const change = outsideChange(designJson(theirs), mine, design("Mine", "Ours"));
    expect(change.kind).toBe("changed");
    if (change.kind === "changed") expect(change.design.document).toEqual(theirs.document);
  });

  it("is a conflict when it renamed or re-themed it", () => {
    expect(outsideChange(designJson(design("Other")), mine, mine).kind).toBe("changed");
    const themed = { ...mine, theme: { brand: "#123456" } };
    expect(outsideChange(designJson(themed), mine, mine).kind).toBe("changed");
  });

  it("says when it removed the record or left one that does not read", () => {
    expect(outsideChange(null, mine, mine).kind).toBe("removed");
    expect(outsideChange("{", mine, mine).kind).toBe("unreadable");
  });
});

describe("adoptDesign (the playground's Open in Composer)", () => {
  it("stores the design as a new record and opens it next, leaving the others alone", () => {
    const storage = memory();
    saveDesign(storage, "d-mine", design("Mine"));
    setOpen(storage, "d-mine");
    const before = storage.getItem(recordKey("d-mine"));
    const kept = adoptDesign(storage, design("Button"), () => "new");
    expect(kept).toEqual({ ok: true, id: "d-new" });
    expect(storage.getItem(recordKey("d-mine"))).toBe(before);
    expect(storage.getItem(OPEN_KEY)).toBe("d-new");
    expect(restore(storage).entry?.design.name).toBe("Button");
    expect(listDesigns(storage).map((entry) => entry.name)).toEqual(["Button", "Mine"]);
  });

  it("never takes an id already stored", () => {
    const storage = memory();
    saveDesign(storage, "d-aaa", design("Mine"));
    const ids = ["aaa", "bbb"];
    const kept = adoptDesign(storage, design("Button"), () => ids.shift() ?? "zzz");
    expect(kept).toEqual({ ok: true, id: "d-bbb" });
    expect(listDesigns(storage)).toHaveLength(2);
  });

  it("says why when the browser refuses to store it, and marks nothing to open", () => {
    const storage = memory(quota);
    expect(adoptDesign(storage, design("Button"), () => "new")).toEqual({
      ok: false,
      reason: "quota",
    });
    expect(storage.getItem(OPEN_KEY)).toBeNull();
  });
});
