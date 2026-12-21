import { describe, expect, it, vi } from "vitest";
import { createFileUploadController, matchesAccept } from "../index";

const file = (name: string, size = 1, type = "text/plain") => ({ name, size, type });
/** A drag over the zone, carrying files unless other types are given. */
const dragging = (types: string[] = ["Files"]) => ({
  dataTransfer: { types },
  preventDefault: vi.fn(),
});
/** A drag of files over `zone`, coming from or going to `relatedTarget`. */
const crossing = (zone: unknown, relatedTarget: unknown) =>
  Object.assign(dragging(), { currentTarget: zone, relatedTarget });
const dropped = (...files: ReturnType<typeof file>[]) => ({
  dataTransfer: { files },
  preventDefault: vi.fn(),
});

describe("file-upload: accept", () => {
  it("matches by extension, by wildcard type and by exact type", () => {
    expect(matchesAccept(file("a.PDF", 1, ""), ".pdf")).toBe(true);
    expect(matchesAccept(file("a.png", 1, "image/png"), "image/*")).toBe(true);
    expect(matchesAccept(file("a.txt", 1, "text/plain"), "image/*")).toBe(false);
    expect(matchesAccept(file("a", 1, "application/pdf"), "image/*, application/pdf")).toBe(true);
    expect(matchesAccept(file("a", 1, "x/y"), " , ")).toBe(true);
  });
});

describe("file-upload: adding files", () => {
  it("holds what it accepts and reports the new list", () => {
    const onFilesChange = vi.fn();
    const upload = createFileUploadController({ onFilesChange });
    const ok = file("ok.txt");
    upload.addFiles([ok]);
    expect(upload.getFiles()).toEqual([ok]);
    expect(onFilesChange).toHaveBeenCalledWith([ok]);
  });

  it("turns away a file that is too big, with the reason", () => {
    const onError = vi.fn();
    const upload = createFileUploadController({ maxSize: 10, onError });
    const big = file("big.txt", 100);
    upload.addFiles([big]);
    expect(onError).toHaveBeenCalledWith({
      reason: "size",
      file: big,
      message: "big.txt exceeds the maximum size of 10 bytes.",
    });
    expect(upload.getFiles()).toEqual([]);
    expect(upload.getState().rejections).toHaveLength(1);
  });

  it("turns away a file of another type, and a file past the count", () => {
    const onError = vi.fn();
    const upload = createFileUploadController({
      accept: "image/*",
      multiple: true,
      maxFiles: 1,
      onError,
    });
    upload.addFiles([file("doc.pdf", 1, "application/pdf")]);
    expect(onError).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reason: "type",
        message: "doc.pdf is not an accepted file type.",
      }),
    );
    upload.addFiles([file("a.png", 1, "image/png"), file("b.png", 1, "image/png")]);
    expect(onError).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reason: "count",
        file: expect.objectContaining({ name: "b.png" }),
        message: "b.png exceeds the maximum of 1 file.",
      }),
    );
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a.png"]);
  });

  it("adds to the list when several files are allowed, and replaces them when not", () => {
    const several = createFileUploadController({ multiple: true });
    several.addFiles([file("a")]);
    several.addFiles([file("b"), file("c")]);
    expect(several.getFiles().map((entry) => entry.name)).toEqual(["a", "b", "c"]);
    const single = createFileUploadController();
    single.addFiles([file("a")]);
    single.addFiles([file("b")]);
    expect(single.getFiles().map((entry) => entry.name)).toEqual(["b"]);
  });

  it("takes one of several files given at once without multiple, and turns the rest away", () => {
    const onError = vi.fn();
    const onFilesChange = vi.fn();
    const single = createFileUploadController({ onError, onFilesChange });
    single.addFiles([file("a"), file("b"), file("c")]);
    expect(single.getFiles().map((entry) => entry.name)).toEqual(["a"]);
    expect(onFilesChange).toHaveBeenCalledTimes(1);
    expect(single.getState().rejections).toEqual([
      { reason: "count", file: file("b"), message: "b is not added: only one file can be chosen." },
      { reason: "count", file: file("c"), message: "c is not added: only one file can be chosen." },
    ]);
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it("keeps the files it holds when an addition takes none of the new ones", () => {
    const onFilesChange = vi.fn();
    const single = createFileUploadController({ accept: ".txt", onFilesChange });
    single.addFiles([file("a.txt")]);
    single.addFiles([file("b.pdf", 1, "application/pdf")]);
    expect(single.getFiles().map((entry) => entry.name)).toEqual(["a.txt"]);
    expect(onFilesChange).toHaveBeenCalledTimes(1);
  });

  it("counts only the new files against the limit, never the ones it holds", () => {
    const onError = vi.fn();
    const held = [file("a"), file("b"), file("c")];
    const upload = createFileUploadController({
      multiple: true,
      maxFiles: 2,
      files: () => held,
      onError,
    });
    upload.addFiles([file("d")]);
    expect(onError.mock.calls.map(([rejection]) => rejection.file.name)).toEqual(["d"]);
  });

  it("reports each addition: the files it took and those it turned away", () => {
    const onFilesAdd = vi.fn();
    const upload = createFileUploadController({ multiple: true, maxSize: 5, onFilesAdd });
    upload.addFiles([file("ok", 1), file("big", 9)]);
    expect(onFilesAdd).toHaveBeenCalledWith([file("ok", 1)], {
      rejections: [expect.objectContaining({ reason: "size", file: file("big", 9) })],
    });
  });

  it("says why a file is turned away in the strings table's words", () => {
    const upload = createFileUploadController({
      maxSize: 5,
      strings: { tooLarge: (name) => `${name}: too big`, onlyOne: (name) => `${name}: one only` },
    });
    upload.addFiles([file("a", 9), file("b", 1), file("c", 1)]);
    expect(upload.getState().rejections.map((entry) => entry.message)).toEqual([
      "a: too big",
      "c: one only",
    ]);
  });

  it("forgets the last rejections when the next addition has none", () => {
    const upload = createFileUploadController({ maxSize: 5 });
    upload.addFiles([file("big", 9)]);
    expect(upload.getState().rejections).toHaveLength(1);
    upload.addFiles([file("ok", 1)]);
    expect(upload.getState().rejections).toEqual([]);
  });

  it("leaves the list to an owner that holds it, and reports what it asks for", () => {
    const onFilesChange = vi.fn();
    const held = [file("held")];
    const upload = createFileUploadController({
      multiple: true,
      files: () => held,
      onFilesChange,
    });
    upload.addFiles([file("new")]);
    expect(onFilesChange).toHaveBeenCalledWith([held[0], expect.objectContaining({ name: "new" })]);
    expect(upload.getFiles()).toBe(held);
    expect(upload.getState().files).toEqual([]);
  });

  it("removes a file by its position, and reports it", () => {
    const onFilesChange = vi.fn();
    const upload = createFileUploadController({ multiple: true, onFilesChange });
    upload.addFiles([file("a"), file("b"), file("c")]);
    upload.removeFile(1);
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a", "c"]);
    expect(onFilesChange).toHaveBeenLastCalledWith(upload.getFiles());
  });
});

describe("file-upload: the drop zone", () => {
  it("is a button that opens the picker by click, Enter and Space", () => {
    const openPicker = vi.fn();
    const upload = createFileUploadController({ openPicker, label: "Pick" });
    const zone = upload.getDropzoneProps();
    expect(zone.attributes).toMatchObject({
      "data-wui-component": "file-upload",
      "data-part": "dropzone",
      role: "button",
      tabindex: 0,
      "aria-label": "Pick",
    });
    expect(zone.attributes?.["aria-disabled"]).toBeUndefined();
    zone.listeners?.click?.({});
    const enter = { key: "Enter", preventDefault: vi.fn() };
    zone.listeners?.keydown?.(enter);
    zone.listeners?.keydown?.({ key: " ", preventDefault: vi.fn() });
    zone.listeners?.keydown?.({ key: "a", preventDefault: vi.fn() });
    expect(openPicker).toHaveBeenCalledTimes(3);
    expect(enter.preventDefault).toHaveBeenCalled();
  });

  it("is a root that holds the drop zone button and, beside it, the files' own buttons", () => {
    const upload = createFileUploadController();
    const root = upload.getRootProps().attributes ?? {};
    // A button's content is read as plain text: the remove buttons cannot be in it.
    expect(root.role).toBeUndefined();
    expect(root.tabindex).toBeUndefined();
    expect(root["data-part"]).toBe("root");
    expect(upload.getRootProps().listeners?.click).toBeUndefined();
  });

  it("does nothing while disabled, says so, and leaves the tab order", () => {
    const openPicker = vi.fn();
    const upload = createFileUploadController({ openPicker, disabled: true });
    const root = upload.getRootProps();
    const zone = upload.getDropzoneProps();
    expect(root.attributes).toMatchObject({ "data-disabled": "" });
    expect(zone.attributes).toMatchObject({ tabindex: -1, "aria-disabled": true });
    zone.listeners?.click?.({});
    zone.listeners?.keydown?.({ key: "Enter", preventDefault: vi.fn() });
    const over = dragging();
    root.listeners?.dragover?.(over);
    expect(over.preventDefault).not.toHaveBeenCalled();
    root.listeners?.drop?.(dropped(file("a")));
    expect(openPicker).not.toHaveBeenCalled();
    expect(upload.getState().dragOver).toBe(false);
    expect(upload.getFiles()).toEqual([]);
    expect(upload.getInputProps().attributes?.disabled).toBe(true);
  });

  it("marks a drag of files over it, and ends the mark on leaving and on a drop", () => {
    const upload = createFileUploadController();
    upload.getRootProps().listeners?.dragover?.(dragging());
    expect(upload.getRootProps().attributes?.["data-dragover"]).toBe("");
    upload.getRootProps().listeners?.dragleave?.(dragging());
    expect(upload.getRootProps().attributes?.["data-dragover"]).toBeUndefined();
    upload.getRootProps().listeners?.dragover?.(dragging());
    const drop = dropped(file("d.txt"));
    upload.getRootProps().listeners?.drop?.(drop);
    expect(drop.preventDefault).toHaveBeenCalled();
    expect(upload.getState().dragOver).toBe(false);
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["d.txt"]);
  });

  it("leaves a drag that carries no files alone: text, a link", () => {
    const upload = createFileUploadController();
    const root = upload.getRootProps();
    for (const type of ["dragenter", "dragover"]) {
      const event = dragging(["text/plain", "text/uri-list"]);
      root.listeners?.[type]?.(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
    expect(upload.getState().dragOver).toBe(false);
    const files = dragging();
    root.listeners?.dragenter?.(files);
    expect(files.preventDefault).toHaveBeenCalled();
    expect(upload.getState().dragOver).toBe(true);
  });

  it("stays marked while the pointer crosses the zone's own parts", () => {
    const upload = createFileUploadController();
    const root = upload.getRootProps().listeners ?? {};
    const child = {};
    // An element contains itself, as `Node.contains` says.
    const zone: { contains(node: unknown): boolean } = {
      contains: (node) => node === child || node === zone,
    };
    const changes: boolean[] = [];
    upload.subscribe(() => changes.push(upload.getState().dragOver));
    // Into the zone, onto a child (its dragenter comes before the zone's dragleave), and back.
    root.dragenter?.(crossing(zone, null));
    root.dragenter?.(crossing(zone, zone));
    root.dragleave?.(crossing(zone, child));
    root.dragenter?.(crossing(zone, child));
    root.dragleave?.(crossing(zone, zone));
    expect(changes).toEqual([true]);
    // A browser that names no related target: the count of entries says when it has left.
    root.dragleave?.(crossing(zone, null));
    expect(upload.getState().dragOver).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it("leaves at once when the pointer goes to an element outside the zone", () => {
    const upload = createFileUploadController();
    const root = upload.getRootProps().listeners ?? {};
    const zone = { contains: () => false };
    root.dragenter?.({ ...dragging(), currentTarget: zone });
    root.dragenter?.({ ...dragging(), currentTarget: zone });
    root.dragleave?.(crossing(zone, {}));
    expect(upload.getState().dragOver).toBe(false);
  });

  it("takes the files a native input holds when it changes", () => {
    const upload = createFileUploadController({ accept: ".txt", multiple: true });
    const input = upload.getInputProps();
    expect(input.attributes).toMatchObject({
      type: "file",
      accept: ".txt",
      multiple: true,
      "aria-label": "Upload file",
    });
    expect(input.style).toEqual({ display: "none" });
    input.listeners?.change?.({ currentTarget: { files: [file("a.txt")] } });
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a.txt"]);
  });

  it("ignores what is not a file", () => {
    const upload = createFileUploadController();
    upload.getRootProps().listeners?.drop?.({
      preventDefault: vi.fn(),
      dataTransfer: { files: [{ name: "x" }, "text", file("ok")] },
    } as never);
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["ok"]);
  });
});

describe("file-upload: the list", () => {
  it("names each removal, and removes on its click", () => {
    const upload = createFileUploadController({ multiple: true });
    upload.addFiles([file("a.txt"), file("b.txt")]);
    const remove = upload.getItemRemoveProps(1);
    expect(remove.attributes).toMatchObject({ type: "button", "aria-label": "Remove b.txt" });
    remove.listeners?.click?.({});
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a.txt"]);
  });

  it("moves focus as a file goes: to the next file's removal, the one before, then the zone", () => {
    const element = () => ({
      focus: vi.fn(),
      closest: (): unknown => root,
      querySelectorAll: () => [] as unknown[],
    });
    const zone = element();
    const [a, b, c] = [element(), element(), element()];
    const removes = [a, b, c];
    const root = {
      closest: () => root,
      focus: vi.fn(),
      querySelectorAll: (selector: string) =>
        selector.includes('"remove"') ? removes : selector.includes('"dropzone"') ? [zone] : [],
    };
    const upload = createFileUploadController({ multiple: true });
    upload.addFiles([file("a"), file("b"), file("c")]);
    upload.getItemRemoveProps(0).listeners?.click?.({ currentTarget: a });
    expect(b.focus).toHaveBeenCalledTimes(1);
    // The page has caught up: two files, two buttons. The last goes: focus to the one before.
    removes.splice(0, 1);
    upload.getItemRemoveProps(1).listeners?.click?.({ currentTarget: c });
    expect(b.focus).toHaveBeenCalledTimes(2);
    removes.splice(1, 1);
    upload.getItemRemoveProps(0).listeners?.click?.({ currentTarget: b });
    expect(zone.focus).toHaveBeenCalledTimes(1);
    expect(upload.getFiles()).toEqual([]);
  });

  it("empties the list and forgets the rejections on reset", () => {
    const onFilesChange = vi.fn();
    const upload = createFileUploadController({ multiple: true, maxSize: 5, onFilesChange });
    upload.addFiles([file("a"), file("big", 50)]);
    upload.reset();
    expect(upload.getFiles()).toEqual([]);
    expect(upload.getState().rejections).toEqual([]);
    expect(onFilesChange).toHaveBeenLastCalledWith([]);
  });

  it("describes a progress bar, and keeps its fill within 0 to 100", () => {
    const upload = createFileUploadController({ progress: { "a.txt": 42 } });
    upload.addFiles([file("a.txt")]);
    expect(upload.getProgress(0)).toBe(42);
    expect(upload.getProgress(5)).toBeUndefined();
    expect(upload.getProgressProps(0, 42).attributes).toMatchObject({
      role: "progressbar",
      "aria-label": "a.txt upload progress",
      "aria-valuenow": 42,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
    });
    expect(upload.getProgressBarProps(150).style).toEqual({ "inline-size": "100%" });
    expect(upload.getProgressBarProps(-5).style).toEqual({ "inline-size": "0%" });
  });

  it("announces the rejections as an alert", () => {
    expect(createFileUploadController().getErrorsProps().attributes).toMatchObject({
      role: "alert",
      "aria-live": "polite",
    });
  });
});

describe("file-upload: thumbnails", () => {
  it("gives an image file held an object URL while thumbnails show, and lets it go", () => {
    let made = 0;
    const revoked: string[] = [];
    vi.stubGlobal("URL", {
      createObjectURL: () => `blob:${++made}`,
      revokeObjectURL: (url: string) => revoked.push(url),
    });
    let thumbnails = true;
    const image = new File(["x"], "a.png", { type: "image/png" });
    const text = new File(["x"], "b.txt", { type: "text/plain" });
    const upload = createFileUploadController<File>({
      multiple: true,
      thumbnails: () => thumbnails,
    });
    upload.addFiles([image, text]);
    expect(upload.getPreviewUrl(0)).toBe("blob:1");
    expect(upload.getPreviewUrl(0)).toBe("blob:1");
    expect(upload.getPreviewUrl(1)).toBeUndefined();
    upload.removeFile(0);
    upload.releasePreviews();
    expect(revoked).toEqual(["blob:1"]);
    upload.addFiles([image]);
    expect(upload.getPreviewUrl(1)).toBe("blob:2");
    thumbnails = false;
    expect(upload.getPreviewUrl(1)).toBeUndefined();
    upload.releasePreviews();
    expect(revoked).toEqual(["blob:1", "blob:2"]);
    thumbnails = true;
    upload.getPreviewUrl(1);
    upload.dispose();
    expect(revoked).toEqual(["blob:1", "blob:2", "blob:3"]);
    vi.unstubAllGlobals();
  });
});
