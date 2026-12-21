import { act, renderHook } from "@testing-library/react";
import {
  type Design,
  type Document,
  designJson,
  type Issue,
  parseDesign,
  revisionOf,
} from "@weiui/composer-engine";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { messagesOf } from "../../../../i18n";
import type { Diagnosed } from "../diagnostics-model";
import { useFolderSync } from "../FolderSync";
import type { SyncDirectory, SyncFileHandle } from "../folder-sync";

/*
 * The hook over a folder held in memory, on the fake clock: what it writes, what it reads back,
 * what it leaves alone. Each file write gets a later `lastModified`, as a disk's would.
 */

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
const retitled = (text: string) =>
  ({
    ...DOC,
    nodes: DOC.nodes.map((node) => (node.id === "close" ? { ...node, children: text } : node)),
  }) as Document;
const DESIGN: Design = { name: "Sign in", document: DOC };
const FILE = "Sign in.json";
const words = messagesOf("en").composer.files.sync;

class MemoryFolder implements SyncDirectory {
  readonly name = "work";
  readonly files = new Map<string, { text: string; lastModified: number }>();
  /** Thrown by the next `createWritable`. */
  failing: Error | undefined;
  looks = 0;
  writes = 0;
  private tick = 0;
  put(name: string, text: string) {
    this.files.set(name, { text, lastModified: Date.now() + ++this.tick });
  }
  text(name = FILE) {
    return this.files.get(name)?.text;
  }
  async getFileHandle(name: string, options?: { create?: boolean }): Promise<SyncFileHandle> {
    if (!this.files.has(name) && !options?.create)
      throw new DOMException("No such file", "NotFoundError");
    return {
      getFile: async () => {
        this.looks++;
        const file = this.files.get(name);
        if (!file) throw new DOMException("No such file", "NotFoundError");
        return {
          lastModified: file.lastModified,
          size: file.text.length,
          text: async () => file.text,
        };
      },
      createWritable: async () => {
        if (this.failing) throw this.failing;
        let buffer = "";
        return {
          write: async (data: string) => {
            buffer += data;
          },
          close: async () => {
            this.writes++;
            this.put(name, buffer);
          },
        };
      },
    };
  }
}

const diagnosed = (doc: Document, codes: string[]): Diagnosed => ({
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

let notify: Mock<(text: string) => void>;
let onConflict: Mock<(design: Design, file: string) => void>;
let onRefused: Mock<(issues: readonly Issue[]) => void>;
let visibility: DocumentVisibilityState;

/** The hook as the workbench holds it: the design and its diagnostics are state. */
function mount(checkable = true) {
  return renderHook(() => {
    const [design, setDesign] = useState(DESIGN);
    const [result, setResult] = useState<Diagnosed | undefined>(diagnosed(DOC, []));
    const sync = useFolderSync({
      design,
      result,
      checkable,
      words,
      notify,
      onLoad: setDesign,
      onConflict,
      onRefused,
    });
    return { sync, design, setDesign, setResult };
  });
}
const run = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  notify = vi.fn();
  onConflict = vi.fn();
  onRefused = vi.fn();
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibility,
  });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useFolderSync", () => {
  it("writes, reads an outside change back, and writes it again with its diagnostics", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    expect(hook.result.current.sync.status).toEqual({ kind: "syncing", file: FILE });
    const first = parseDesign(folder.text() ?? "");
    expect(first.diagnostics).toEqual({
      ok: true,
      handoff: { revision: revisionOf(DOC), diagnostics: [] },
    });

    // The agent's edit: another document, no diagnostics.
    const agent = { ...DESIGN, document: retitled("Dismiss") };
    folder.put(FILE, designJson(agent));
    await run(1000);
    expect(revisionOf(hook.result.current.design.document)).toBe(revisionOf(agent.document));
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining("loaded"));
    // Until its revision is checked, the file is left as the agent wrote it…
    await run(500);
    expect(parseDesign(folder.text() ?? "").diagnostics).toBeUndefined();
    // …and written back once it is.
    act(() => hook.result.current.setResult(diagnosed(agent.document, ["WUI103"])));
    await run(0);
    const back = parseDesign(folder.text() ?? "");
    expect(back.diagnostics).toMatchObject({
      ok: true,
      handoff: { revision: revisionOf(agent.document), diagnostics: [{ code: "WUI103" }] },
    });
    // Its own write is not taken for another change.
    const writes = folder.writes;
    await run(3000);
    expect(folder.writes).toBe(writes);
    expect(revisionOf(hook.result.current.design.document)).toBe(revisionOf(agent.document));
  });

  it("does not read its own writes", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    const doc = retitled("Dismiss");
    act(() => {
      hook.result.current.setDesign({ ...DESIGN, document: doc });
      hook.result.current.setResult(diagnosed(doc, []));
    });
    await run(0);
    expect(parseDesign(folder.text() ?? "").design?.document).toEqual(doc);
    const loads = notify.mock.calls.filter(([text]) => String(text).includes("loaded"));
    await run(5000);
    expect(notify.mock.calls.filter(([text]) => String(text).includes("loaded"))).toEqual(loads);
    expect(onConflict).not.toHaveBeenCalled();
  });

  it("waits up to a second for the diagnostics, then writes without them, then with", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    const doc = retitled("Dismiss");
    act(() => hook.result.current.setDesign({ ...DESIGN, document: doc }));
    await run(900);
    expect(parseDesign(folder.text() ?? "").design?.document).toEqual(DOC);
    await run(100);
    const plain = parseDesign(folder.text() ?? "");
    expect(plain.design?.document).toEqual(doc);
    expect(plain.diagnostics).toBeUndefined();
    act(() => hook.result.current.setResult(diagnosed(doc, [])));
    await run(0);
    expect(parseDesign(folder.text() ?? "").diagnostics).toMatchObject({ ok: true });
  });

  it("writes without diagnostics where nothing is drawn", async () => {
    const folder = new MemoryFolder();
    const hook = mount(false);
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    expect(parseDesign(folder.text() ?? "").diagnostics).toBeUndefined();
  });

  it("stops when a write fails, and says why", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    folder.failing = new DOMException("Revoked", "NotAllowedError");
    const doc = retitled("Dismiss");
    act(() => {
      hook.result.current.setDesign({ ...DESIGN, document: doc });
      hook.result.current.setResult(diagnosed(doc, []));
    });
    await run(0);
    expect(hook.result.current.sync.status).toEqual({
      kind: "stopped",
      file: FILE,
      reason: "permission",
    });
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining(words.reasons.permission));
    const looks = folder.looks;
    await run(3000);
    expect(folder.looks).toBe(looks);
  });

  it("does not look while the page is hidden, and looks at once when it is shown", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    visibility = "hidden";
    const looks = folder.looks;
    folder.put(FILE, designJson({ ...DESIGN, document: retitled("Later") }));
    await run(5000);
    expect(folder.looks).toBe(looks);
    expect(hook.result.current.design.document).toEqual(DOC);
    visibility = "visible";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await run(0);
    expect(hook.result.current.design.document).toEqual(retitled("Later"));
  });

  it("leaves a file that does not read, and goes on once it reads again", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    folder.put(FILE, "{ broken");
    await run(1000);
    expect(hook.result.current.sync.status.kind).toBe("unreadable");
    expect(onRefused).toHaveBeenLastCalledWith(expect.arrayContaining([expect.anything()]));
    expect(hook.result.current.design.document).toEqual(DOC);
    // Nothing is written over it meanwhile.
    expect(folder.text()).toBe("{ broken");
    folder.put(FILE, designJson(DESIGN));
    await run(1000);
    expect(hook.result.current.sync.status.kind).toBe("syncing");
    expect(onRefused).toHaveBeenLastCalledWith([]);
  });

  it("never writes over a change it has not read: with one of its own, it asks", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    const agent = designJson({ ...DESIGN, document: retitled("Theirs") });
    folder.put(FILE, agent);
    const doc = retitled("Mine");
    act(() => {
      hook.result.current.setDesign({ ...DESIGN, document: doc });
      hook.result.current.setResult(diagnosed(doc, []));
    });
    await run(0);
    expect(folder.text()).toBe(agent);
    expect(onConflict).toHaveBeenCalledTimes(1);
    expect(hook.result.current.sync.status.kind).toBe("conflict");
    act(() => hook.result.current.sync.resolve("mine"));
    await run(0);
    expect(parseDesign(folder.text() ?? "").design?.document).toEqual(doc);
  });

  it("stops when the file is deleted", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    folder.files.delete(FILE);
    await run(1000);
    expect(hook.result.current.sync.status).toEqual({
      kind: "stopped",
      file: FILE,
      reason: "removed",
    });
  });

  it("asks at the start when the file holds another design, and takes the answer", async () => {
    const folder = new MemoryFolder();
    const theirs = { ...DESIGN, document: retitled("Theirs") };
    folder.put(FILE, designJson(theirs));
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    expect(onConflict).toHaveBeenCalledWith(theirs, FILE);
    expect(hook.result.current.sync.status.kind).toBe("conflict");
    act(() => hook.result.current.sync.resolve("theirs"));
    expect(hook.result.current.design.document).toEqual(theirs.document);
    expect(hook.result.current.sync.status.kind).toBe("syncing");
  });

  it("keeps this design over the file when asked to", async () => {
    const folder = new MemoryFolder();
    folder.put(FILE, designJson({ ...DESIGN, document: retitled("Theirs") }));
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    act(() => hook.result.current.sync.resolve("mine"));
    await run(0);
    expect(parseDesign(folder.text() ?? "").design?.document).toEqual(DOC);
  });

  it("does not start on a file that is not a design, nor write over it", async () => {
    const folder = new MemoryFolder();
    folder.put(FILE, "not a design");
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(3000);
    expect(hook.result.current.sync.status).toEqual({ kind: "refused", file: FILE });
    expect(folder.text()).toBe("not a design");
    expect(onRefused).toHaveBeenCalled();
  });

  it("stops, and writes no more, when told to", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    act(() => hook.result.current.sync.stop("user"));
    const doc = retitled("Dismiss");
    act(() => {
      hook.result.current.setDesign({ ...DESIGN, document: doc });
      hook.result.current.setResult(diagnosed(doc, []));
    });
    await run(3000);
    expect(parseDesign(folder.text() ?? "").design?.document).toEqual(DOC);
    expect(hook.result.current.sync.status).toMatchObject({ kind: "stopped", reason: "user" });
  });

  it("loads a file that changed only the design's name, and writes it back with its diagnostics", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    folder.put(FILE, designJson({ ...DESIGN, name: "Renamed" }));
    await run(1000);
    expect(hook.result.current.design.name).toBe("Renamed");
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining("loaded"));
    await run(0);
    const back = parseDesign(folder.text() ?? "");
    expect(back.design?.name).toBe("Renamed");
    expect(back.diagnostics).toMatchObject({ ok: true, handoff: { revision: revisionOf(DOC) } });
    expect(onConflict).not.toHaveBeenCalled();
  });

  it("leaves no status when it stops for another design; says the stop all the same", async () => {
    for (const reason of ["switched", "deleted"] as const) {
      const folder = new MemoryFolder();
      const hook = mount();
      await act(() => hook.result.current.sync.start(folder));
      await run(0);
      let note: string | undefined;
      act(() => {
        note = hook.result.current.sync.stop(reason, true);
      });
      expect(note).toContain(FILE);
      expect(hook.result.current.sync.status).toEqual({ kind: "off" });
      hook.unmount();
    }
  });

  it("keeps a stop of its own on this design, and clears it once another opens", async () => {
    const folder = new MemoryFolder();
    const hook = mount();
    await act(() => hook.result.current.sync.start(folder));
    await run(0);
    folder.files.delete(FILE);
    await run(1000);
    expect(hook.result.current.sync.status).toMatchObject({ kind: "stopped", reason: "removed" });
    // Nothing more to say: the stop was said as it happened.
    let note: string | undefined = "";
    act(() => {
      note = hook.result.current.sync.stop("switched", true);
    });
    expect(note).toBeUndefined();
    expect(hook.result.current.sync.status).toEqual({ kind: "off" });
  });
});
