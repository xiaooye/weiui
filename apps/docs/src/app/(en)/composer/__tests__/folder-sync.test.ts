import {
  type Design,
  type Document,
  designJson,
  parseDesign,
  revisionOf,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import { messagesOf } from "../../../../i18n";
import type { Diagnosed } from "../diagnostics-model";
import { syncText } from "../FolderSync";
import {
  DIAGNOSTICS_WAIT_MS,
  failureOf,
  isActive,
  isCancel,
  leavesDesign,
  openingOf,
  readingOf,
  sameStamp,
  stoppedStatus,
  writingOf,
} from "../folder-sync";

/* Every decision of folder sync, from text and designs alone: no file, no timer. */

const DOC = {
  version: "1.1",
  locale: "en",
  root: "root",
  nodes: [
    { id: "root", component: "Stack", children: ["close", "save"] },
    { id: "close", component: "Button", children: "Close" },
    { id: "save", component: "Button", children: "Save" },
  ],
} as Document;
const retitled = (doc: Document, text: string) =>
  ({
    ...doc,
    nodes: doc.nodes.map((node) => (node.id === "save" ? { ...node, children: text } : node)),
  }) as Document;

const MINE: Design = { name: "Sign in", document: DOC };
const THEIRS: Design = { name: "Sign in", document: retitled(DOC, "Save it") };
const result = (doc: Document, codes: string[] = []): Diagnosed => ({
  revision: revisionOf(doc),
  diagnostics: codes.map((code) => ({
    nodeId: "close",
    code,
    component: "Button",
    part: "root",
    message: "A button needs a name.",
    docs: "/docs/diagnostics#wui103",
  })),
  closed: [],
});

describe("openingOf", () => {
  it("writes the design when the folder has no such file", () => {
    expect(openingOf(undefined, MINE)).toEqual({ kind: "write" });
  });
  it("starts from the file when it holds the same design, whatever its diagnostics", () => {
    const text = designJson(MINE, { revision: revisionOf(DOC), diagnostics: [] });
    expect(openingOf(text, MINE)).toEqual({ kind: "same", text });
  });
  it("asks when the file holds another design", () => {
    const text = designJson(THEIRS);
    const opening = openingOf(text, MINE);
    expect(opening.kind).toBe("conflict");
    expect(opening.kind === "conflict" && revisionOf(opening.design.document)).toBe(
      revisionOf(THEIRS.document),
    );
  });
  it("refuses a file that is not a design, with the engine's reasons", () => {
    const opening = openingOf("{ not json", MINE);
    expect(opening.kind).toBe("refuse");
    expect(opening.kind === "refuse" && opening.issues.length).toBeGreaterThan(0);
  });
});

describe("readingOf", () => {
  const written = designJson(MINE);
  const synced = { text: written, base: MINE };
  it("stops when the file is gone", () => {
    expect(readingOf(undefined, synced, MINE)).toEqual({ kind: "stop", reason: "removed" });
  });
  it("does nothing with the text this tab wrote", () => {
    expect(readingOf(written, synced, MINE)).toEqual({ kind: "none" });
  });
  it("does nothing when only the diagnostics or the layout differ", () => {
    const other = JSON.stringify(JSON.parse(written));
    expect(readingOf(other, synced, MINE)).toEqual({ kind: "none" });
    const handed = designJson(MINE, { revision: revisionOf(DOC), diagnostics: null });
    expect(readingOf(handed, synced, MINE)).toEqual({ kind: "none" });
  });
  it("loads another document when nothing changed here since the two agreed", () => {
    const text = designJson(THEIRS);
    const reading = readingOf(text, synced, MINE);
    expect(reading.kind).toBe("load");
    expect(reading.kind === "load" && reading.text).toBe(text);
  });
  it("loads a file whose design differs only by its name or its theme", () => {
    for (const theirs of [
      { ...MINE, name: "Renamed" },
      { ...MINE, theme: { brand: "#7c3aed" } },
    ]) {
      const text = designJson(theirs);
      const reading = readingOf(text, synced, MINE);
      expect(reading.kind, theirs.name).toBe("load");
      expect(reading.kind === "load" && reading.design.name).toBe(theirs.name);
      expect(reading.kind === "load" && reading.design.theme).toEqual(theirs.theme);
      // The same revision: before, this was taken for the design on screen and ignored.
      expect(reading.kind === "load" && revisionOf(reading.design.document)).toBe(revisionOf(DOC));
    }
  });
  it("does nothing when the file holds the design on screen under another text", () => {
    const renamed: Design = { ...MINE, name: "Renamed" };
    const text = designJson(renamed, { revision: revisionOf(DOC), diagnostics: [] });
    expect(readingOf(text, synced, renamed)).toEqual({ kind: "none" });
  });
  it("asks when only the file's name differs and this tab changed something too", () => {
    const edited: Design = { ...MINE, document: retitled(DOC, "Keep") };
    expect(readingOf(designJson({ ...MINE, name: "Renamed" }), synced, edited).kind).toBe(
      "conflict",
    );
  });
  it("asks when this tab has a change not yet written", () => {
    const edited: Design = { ...MINE, document: retitled(DOC, "Keep") };
    expect(readingOf(designJson(THEIRS), synced, edited).kind).toBe("conflict");
    // A new name not yet written is a change too.
    expect(readingOf(designJson(THEIRS), synced, { ...MINE, name: "Other" }).kind).toBe("conflict");
  });
  it("refuses a file that no longer reads", () => {
    const reading = readingOf('{"format":"weiui-composer","version":1}', synced, MINE);
    expect(reading.kind).toBe("refuse");
  });
});

describe("writingOf", () => {
  const base = { design: MINE, written: undefined, waited: 0 };
  it("goes with the diagnostics of its revision, in the engine's handoff shape", () => {
    const plan = writingOf({ ...base, result: result(DOC, ["WUI103"]), checkable: true });
    expect(plan.kind === "write" && plan.diagnosed).toBe(true);
    const read = parseDesign(plan.kind === "write" ? plan.text : "");
    expect(read.diagnostics).toEqual({
      ok: true,
      handoff: {
        revision: revisionOf(DOC),
        diagnostics: [
          {
            code: "WUI103",
            nodeId: "close",
            component: "Button",
            part: "root",
            message: "A button needs a name.",
            docs: "/docs/diagnostics#wui103",
          },
        ],
      },
    });
  });
  it("waits for them, at most DIAGNOSTICS_WAIT_MS, never taking another revision's", () => {
    const stale = result(THEIRS.document, ["WUI103"]);
    expect(writingOf({ ...base, result: stale, checkable: true, waited: 300 })).toEqual({
      kind: "wait",
      ms: DIAGNOSTICS_WAIT_MS - 300,
    });
    const late = writingOf({
      ...base,
      result: stale,
      checkable: true,
      waited: DIAGNOSTICS_WAIT_MS,
    });
    expect(late).toEqual({ kind: "write", text: designJson(MINE), diagnosed: false });
  });
  it("writes without them where nothing is drawn", () => {
    expect(writingOf({ ...base, result: result(DOC), checkable: false })).toEqual({
      kind: "write",
      text: designJson(MINE),
      diagnosed: false,
    });
  });
  it("writes nothing when the text is what was written", () => {
    const plan = writingOf({ ...base, result: undefined, checkable: false });
    const text = plan.kind === "write" ? plan.text : "";
    expect(writingOf({ ...base, result: undefined, checkable: false, written: text })).toEqual({
      kind: "none",
    });
  });
});

describe("failures and status", () => {
  it("names why the folder could not be used", () => {
    expect(failureOf(new DOMException("", "NotAllowedError"))).toBe("permission");
    expect(failureOf(new DOMException("", "NotFoundError"))).toBe("missing");
    expect(failureOf(new DOMException("", "QuotaExceededError"))).toBe("full");
    expect(failureOf(new Error("odd"))).toBe("other");
    expect(failureOf("text")).toBe("other");
    expect(isCancel(new DOMException("", "AbortError"))).toBe(true);
    expect(isCancel(new DOMException("", "NotAllowedError"))).toBe(false);
  });
  it("leaves no stopped status when another design opened, and keeps every other reason's", () => {
    expect(leavesDesign("switched")).toBe(true);
    expect(leavesDesign("deleted")).toBe(true);
    expect(stoppedStatus("a.json", "switched")).toEqual({ kind: "off" });
    expect(stoppedStatus("a.json", "deleted")).toEqual({ kind: "off" });
    for (const reason of ["user", "removed", "permission", "missing", "full", "other"] as const) {
      expect(leavesDesign(reason)).toBe(false);
      expect(stoppedStatus("a.json", reason)).toEqual({ kind: "stopped", file: "a.json", reason });
    }
  });
  it("compares stamps by time and size", () => {
    expect(sameStamp({ lastModified: 1, size: 2 }, { lastModified: 1, size: 2 })).toBe(true);
    expect(sameStamp({ lastModified: 1, size: 2 }, { lastModified: 1, size: 3 })).toBe(false);
    expect(sameStamp(undefined, { lastModified: 1, size: 2 })).toBe(false);
  });
  it("says the state in both languages, and nothing before sync was ever on", () => {
    for (const locale of ["en", "zh"] as const) {
      const words = messagesOf(locale).composer.files.sync;
      expect(syncText({ kind: "off" }, words)).toBeUndefined();
      expect(syncText({ kind: "syncing", file: "a.json" }, words)).toContain("a.json");
      expect(syncText({ kind: "stopped", file: "a.json", reason: "removed" }, words)).toContain(
        words.reasons.removed,
      );
      for (const kind of ["unreadable", "conflict", "refused"] as const)
        expect(syncText({ kind, file: "a.json" }, words)).toContain("a.json");
    }
    expect(isActive({ kind: "conflict", file: "a" })).toBe(true);
    expect(isActive({ kind: "stopped", file: "a", reason: "user" })).toBe(false);
  });
});
