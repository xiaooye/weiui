import { describe, expect, it, vi } from "vitest";
import { createFileUploadController, matchesAccept } from "../index";

const file = (name: string, size = 1, type = "text/plain") => ({ name, size, type });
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
    const onChange = vi.fn();
    const onFilesChange = vi.fn();
    const upload = createFileUploadController({ onChange, onFilesChange });
    const ok = file("ok.txt");
    upload.addFiles([ok]);
    expect(upload.getFiles()).toEqual([ok]);
    expect(onChange).toHaveBeenCalledWith([ok]);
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
        message: "b.png exceeds the maximum of 1 files.",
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
    single.addFiles([file("b"), file("c")]);
    expect(single.getFiles().map((entry) => entry.name)).toEqual(["b"]);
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
    const onChange = vi.fn();
    const upload = createFileUploadController({ multiple: true, onChange });
    upload.addFiles([file("a"), file("b"), file("c")]);
    upload.removeFile(1);
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a", "c"]);
    expect(onChange).toHaveBeenLastCalledWith(upload.getFiles());
  });
});

describe("file-upload: the drop zone", () => {
  it("is a button that opens the picker by click, Enter and Space", () => {
    const openPicker = vi.fn();
    const upload = createFileUploadController({ openPicker, label: "Pick" });
    const root = upload.getRootProps();
    expect(root.attributes).toMatchObject({
      "data-wui-component": "file-upload",
      role: "button",
      tabindex: 0,
      "aria-label": "Pick",
    });
    root.listeners?.click?.({});
    const enter = { key: "Enter", preventDefault: vi.fn() };
    root.listeners?.keydown?.(enter);
    root.listeners?.keydown?.({ key: " ", preventDefault: vi.fn() });
    root.listeners?.keydown?.({ key: "a", preventDefault: vi.fn() });
    expect(openPicker).toHaveBeenCalledTimes(3);
    expect(enter.preventDefault).toHaveBeenCalled();
  });

  it("leaves Enter and Space pressed on a part inside it to that part", () => {
    const openPicker = vi.fn();
    const upload = createFileUploadController({ openPicker });
    const root = upload.getRootProps();
    const remove = {};
    for (const key of ["Enter", " "]) {
      const event = { key, target: remove, currentTarget: root, preventDefault: vi.fn() };
      root.listeners?.keydown?.(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
    expect(openPicker).not.toHaveBeenCalled();
    const self = { key: "Enter", target: root, currentTarget: root, preventDefault: vi.fn() };
    root.listeners?.keydown?.(self);
    expect(openPicker).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled, and leaves the tab order", () => {
    const openPicker = vi.fn();
    const upload = createFileUploadController({ openPicker, disabled: true });
    const root = upload.getRootProps();
    expect(root.attributes).toMatchObject({ tabindex: -1, "data-disabled": "" });
    root.listeners?.click?.({});
    root.listeners?.keydown?.({ key: "Enter", preventDefault: vi.fn() });
    root.listeners?.dragover?.({ preventDefault: vi.fn() });
    root.listeners?.drop?.(dropped(file("a")));
    expect(openPicker).not.toHaveBeenCalled();
    expect(upload.getState().dragOver).toBe(false);
    expect(upload.getFiles()).toEqual([]);
    expect(upload.getInputProps().attributes?.disabled).toBe(true);
  });

  it("marks a drag over it, and ends the mark on leaving and on a drop", () => {
    const upload = createFileUploadController();
    upload.getRootProps().listeners?.dragover?.({ preventDefault: vi.fn() });
    expect(upload.getRootProps().attributes?.["data-dragover"]).toBe("");
    upload.getRootProps().listeners?.dragleave?.({});
    expect(upload.getRootProps().attributes?.["data-dragover"]).toBeUndefined();
    upload.getRootProps().listeners?.dragover?.({ preventDefault: vi.fn() });
    const drop = dropped(file("d.txt"));
    upload.getRootProps().listeners?.drop?.(drop);
    expect(drop.preventDefault).toHaveBeenCalled();
    expect(upload.getState().dragOver).toBe(false);
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["d.txt"]);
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
  it("names each removal, and removes on its click without reaching the drop zone", () => {
    const upload = createFileUploadController({ multiple: true });
    upload.addFiles([file("a.txt"), file("b.txt")]);
    const remove = upload.getItemRemoveProps(1);
    expect(remove.attributes).toMatchObject({ type: "button", "aria-label": "Remove b.txt" });
    const stopPropagation = vi.fn();
    remove.listeners?.click?.({ stopPropagation } as never);
    expect(stopPropagation).toHaveBeenCalled();
    expect(upload.getFiles().map((entry) => entry.name)).toEqual(["a.txt"]);
    const list = vi.fn();
    upload.getListProps().listeners?.click?.({ stopPropagation: list } as never);
    expect(list).toHaveBeenCalled();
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
