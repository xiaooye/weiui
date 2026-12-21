import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPromptAttachmentsController,
  filesOf,
  formatFileSize,
  isTextWithImages,
  type PromptAttachment,
  type PromptAttachmentsOptions,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, file, fire, listen } from "./helpers";

function setup(overrides: Partial<PromptAttachmentsOptions> = {}) {
  const clock = fakeClock();
  const { announcer, heard } = listen(clock);
  const controller = createPromptAttachmentsController({
    id: "a",
    announcer,
    scheduler: clock.scheduler,
    ...overrides,
  });
  const said = () => {
    clock.advance(200);
    return heard;
  };
  return { controller, said };
}

const clipboard = (files: unknown[], text?: string) => ({
  files,
  types: [...(files.length > 0 ? ["Files"] : []), ...(text === undefined ? [] : ["text/plain"])],
  getData: (type: string) => (type === "text/plain" ? (text ?? "") : ""),
});

beforeEach(() => resetDiagnostics());

describe("createPromptAttachmentsController", () => {
  it("attaches files as pending, with ids of its own, and says so", () => {
    const onFilesAccepted = vi.fn();
    const onAttachmentsChange = vi.fn();
    const { controller, said } = setup({ onFilesAccepted, onAttachmentsChange });
    controller.addFiles([file("notes.txt", 12)]);
    said();
    const [first] = controller.getAttachments();
    expect(first).toMatchObject({
      id: "a-attachment-1",
      name: "notes.txt",
      size: 12,
      mediaType: "text/plain",
      status: "pending",
    });
    expect(onFilesAccepted).toHaveBeenCalledWith([first]);
    expect(onAttachmentsChange).toHaveBeenCalledWith([first]);
    controller.addFiles([file("a.png", 1, "image/png"), file("b.png", 1, "image/png")]);
    expect(controller.getAttachments().map((each) => each.id)).toEqual([
      "a-attachment-1",
      "a-attachment-2",
      "a-attachment-3",
    ]);
    expect(said()).toEqual(["notes.txt attached", "2 files attached"]);
  });

  it("turns away files by type, size and count, and says why in its own words", () => {
    const onReject = vi.fn();
    const { controller, said } = setup({
      accept: "image/*",
      maxSize: 1024 * 1024,
      maxFiles: 2,
      onReject,
    });
    controller.addFiles([
      file("doc.pdf", 10, "application/pdf"),
      file("huge.png", 5 * 1024 * 1024, "image/png"),
      file("a.png", 10, "image/png"),
      file("b.png", 10, "image/png"),
      file("c.png", 10, "image/png"),
      file("d.png", 10, "image/png"),
    ]);
    expect(controller.getAttachments().map((each) => each.name)).toEqual(["a.png", "b.png"]);
    expect(controller.getState().rejections.map((each) => each.message)).toEqual([
      "doc.pdf is not a supported file type",
      "huge.png is larger than 1 MB",
      "Only 2 files can be attached",
      "Only 2 files can be attached",
    ]);
    expect(onReject).toHaveBeenCalledTimes(4);
    // "Too many" is said once, however many files it turned away.
    expect(said()).toEqual([
      "2 files attached doc.pdf is not a supported file type huge.png is larger than 1 MB Only 2 files can be attached",
    ]);
    controller.clearRejections();
    expect(controller.getState().rejections).toEqual([]);
  });

  it("holds one file without multiple", () => {
    const { controller } = setup({ multiple: false });
    controller.addFiles([file("one.txt"), file("two.txt")]);
    expect(controller.getAttachments()).toHaveLength(1);
    expect(controller.getState().rejections[0]?.message).toBe("Only 1 file can be attached");
    expect(controller.getInputProps().attributes?.multiple).toBe(false);
  });

  it("takes pasted files and leaves pasted text to the browser", () => {
    const { controller } = setup();
    const paste = controller.getPasteTargetProps();
    const text = fire(paste, "paste", { clipboardData: clipboard([], "hello") });
    expect(text.defaultPrevented).toBe(false);
    const files = fire(paste, "paste", {
      clipboardData: clipboard([file("shot.png", 5, "image/png")]),
    });
    expect(files.defaultPrevented).toBe(true);
    expect(controller.getAttachments()).toHaveLength(1);
    // A spreadsheet's cells: text with a picture of itself. The text is meant.
    const cells = fire(paste, "paste", {
      clipboardData: clipboard([file("image.png", 5, "image/png")], "A1\tB1"),
    });
    expect(cells.defaultPrevented).toBe(false);
    expect(controller.getAttachments()).toHaveLength(1);
    // A file copied with its name as text: the file is meant.
    const copied = fire(paste, "paste", {
      clipboardData: clipboard([file("report.pdf", 5, "application/pdf")], "report.pdf"),
    });
    expect(copied.defaultPrevented).toBe(true);
    expect(controller.getAttachments()).toHaveLength(2);
  });

  it("reads files from a transfer's items when its files list is empty", () => {
    const shot = file("shot.png", 5, "image/png");
    expect(
      filesOf({ files: [], items: [{ kind: "string" }, { kind: "file", getAsFile: () => shot }] }),
    ).toEqual([shot]);
    expect(isTextWithImages({ files: [shot], types: ["Files"] })).toBe(false);
  });

  it("accepts a drag of files, shows it, and attaches what is dropped", () => {
    const { controller } = setup();
    const drop = controller.getDropTargetProps();
    const transfer = { files: [file("x.txt")], types: ["Files"] };
    expect(fire(drop, "dragenter", { dataTransfer: transfer }).defaultPrevented).toBe(true);
    expect(fire(drop, "dragover", { dataTransfer: transfer }).defaultPrevented).toBe(true);
    expect(controller.getState().dragOver).toBe(true);
    expect(controller.getDropTargetProps().attributes?.["data-drag-over"]).toBe("");
    expect(controller.getDropOverlayProps().attributes).toMatchObject({
      "aria-hidden": "true",
      "data-state": "open",
    });
    expect(fire(drop, "drop", { dataTransfer: transfer }).defaultPrevented).toBe(true);
    expect(controller.getState().dragOver).toBe(false);
    expect(controller.getAttachments()).toHaveLength(1);
  });

  it("refuses a drag of text, and stays over while moving onto a child", () => {
    const { controller } = setup();
    const drop = controller.getDropTargetProps();
    expect(
      fire(drop, "dragover", { dataTransfer: { files: [], types: ["text/plain"] } })
        .defaultPrevented,
    ).toBe(false);
    fire(drop, "dragenter", { dataTransfer: { types: ["Files"] } });
    const child = {};
    fire(drop, "dragleave", {
      currentTarget: { contains: (node: unknown) => node === child },
      relatedTarget: child,
    });
    expect(controller.getState().dragOver).toBe(true);
    fire(drop, "dragleave", { currentTarget: { contains: () => false }, relatedTarget: null });
    expect(controller.getState().dragOver).toBe(false);
  });

  it("does nothing while disabled", () => {
    const { controller } = setup({ disabled: true });
    controller.addFiles([file("x.txt")]);
    expect(controller.getAttachments()).toEqual([]);
    expect(
      fire(controller.getDropTargetProps(), "dragover", { dataTransfer: { types: ["Files"] } })
        .defaultPrevented,
    ).toBe(false);
    expect(controller.getPickProps().attributes?.["aria-disabled"]).toBe("true");
  });

  it("reads upload progress as a named progress bar", () => {
    const { controller } = setup({
      defaultAttachments: [
        {
          id: "f",
          name: "deck.pdf",
          size: 1,
          mediaType: "application/pdf",
          status: "uploading",
          progress: 42.4,
        },
      ],
    });
    expect(controller.getItemProgressProps("f").attributes).toMatchObject({
      role: "progressbar",
      "aria-labelledby": "a-name-f",
      "aria-valuenow": 42,
      "aria-valuetext": "Uploading deck.pdf, 42%",
    });
    expect(controller.getItemNameProps("f").attributes?.id).toBe("a-name-f");
    expect(controller.isPending()).toBe(true);
    controller.update("f", { progress: undefined });
    expect(controller.getProgressText("f")).toBe("Uploading deck.pdf");
  });

  it("says when an upload fails, describes the item by its error, and retries", () => {
    const onRetry = vi.fn();
    const { controller, said } = setup({ onRetry });
    controller.addFiles([file("deck.pdf")]);
    said();
    const [{ id } = { id: "" }] = controller.getAttachments();
    controller.update(id, { status: "uploading", progress: 10 });
    controller.update(id, { status: "error", error: "Network lost" });
    expect(said()).toEqual(["deck.pdf attached", "deck.pdf failed to upload: Network lost"]);
    expect(controller.getItemProps(id).attributes).toMatchObject({
      "data-status": "error",
      "aria-describedby": `a-error-${id}`,
    });
    expect(controller.getItemErrorProps(id).attributes?.id).toBe(`a-error-${id}`);
    expect(controller.getErrorText(id)).toBe("Network lost");
    expect(controller.getItemRetryProps(id).attributes?.["aria-label"]).toBe("Retry deck.pdf");
    fire(controller.getItemRetryProps(id), "click");
    expect(onRetry).toHaveBeenCalledWith(id);
    expect(controller.getAttachments()[0]).toMatchObject({ status: "pending", error: undefined });
  });

  it("hears a failure in a list the owner holds, once", () => {
    let held: readonly PromptAttachment[] = [
      { id: "f", name: "a.txt", size: 1, mediaType: "text/plain", status: "uploading" },
    ];
    const { controller, said } = setup({ attachments: () => held });
    controller.syncAttachments(held);
    held = [{ ...held[0]!, status: "error" }];
    controller.syncAttachments(held);
    controller.syncAttachments(held);
    expect(said()).toEqual(["a.txt failed to upload"]);
    expect(controller.getErrorText("f")).toBe("Upload failed");
    const state = controller.getState();
    expect(state.attachments).toBe(held);
    expect(controller.getState()).toBe(state);
  });

  it("leaves a held list to the owner: retry only asks", () => {
    const onRetry = vi.fn();
    const held: PromptAttachment[] = [
      { id: "f", name: "a.txt", size: 1, mediaType: "text/plain", status: "error" },
    ];
    const onAttachmentsChange = vi.fn();
    const { controller } = setup({ attachments: () => held, onRetry, onAttachmentsChange });
    controller.retry("f");
    expect(onRetry).toHaveBeenCalledWith("f");
    expect(onAttachmentsChange).not.toHaveBeenCalled();
  });

  it("removes with a named button, says so, and knows where focus goes next", () => {
    const { controller, said } = setup();
    controller.addFiles([file("one.txt"), file("two.txt"), file("three.txt")]);
    said();
    const [one, two, three] = controller.getAttachments().map((each) => each.id) as [
      string,
      string,
      string,
    ];
    expect(controller.getItemRemoveProps(two).attributes).toMatchObject({
      type: "button",
      "aria-label": "Remove two.txt",
      id: `a-remove-${two}`,
    });
    expect(controller.focusAfterRemove(two)).toBe(`a-remove-${three}`);
    expect(controller.focusAfterRemove(three)).toBe(`a-remove-${two}`);
    fire(controller.getItemRemoveProps(two), "click");
    expect(controller.getAttachments().map((each) => each.id)).toEqual([one, three]);
    controller.remove(three);
    expect(controller.focusAfterRemove(one)).toBe("a-pick");
    expect(said().at(-1)).toBe("two.txt removed three.txt removed");
  });

  it("names the pick button and opens the input, or the owner's picker", () => {
    const click = vi.fn();
    const { controller } = setup();
    expect(controller.getPickProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Attach files",
      id: "a-pick",
    });
    expect(controller.getInputProps().attributes).toMatchObject({
      type: "file",
      tabindex: -1,
      hidden: true,
      multiple: true,
    });
    fire(controller.getPickProps(), "click", {
      currentTarget: {
        ownerDocument: { getElementById: (id: string) => (id === "a-input" ? { click } : null) },
      },
    });
    expect(click).toHaveBeenCalledOnce();
    const openPicker = vi.fn();
    const own = setup({ openPicker });
    fire(own.controller.getPickProps(), "click");
    expect(openPicker).toHaveBeenCalledOnce();
  });

  it("takes the picked files and empties the input, so the same file can be picked again", () => {
    const { controller } = setup();
    const input = { files: [file("x.txt")], value: "C:\\fakepath\\x.txt" };
    fire(controller.getInputProps(), "change", { currentTarget: input });
    expect(controller.getAttachments()).toHaveLength(1);
    expect(input.value).toBe("");
  });

  it("names the list, and clears quietly once the prompt is sent", () => {
    const { controller, said } = setup();
    expect(controller.getListProps().attributes).toMatchObject({ "aria-label": "Attachments" });
    controller.addFiles([file("x.txt")]);
    controller.clear();
    expect(controller.getAttachments()).toEqual([]);
    expect(said()).toEqual(["x.txt attached"]);
  });

  it("formats a size as a person reads it", () => {
    expect(formatFileSize(512)).toBe("512 byte");
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10 MB");
    expect(formatFileSize(1536, "de")).toBe("1,5 kB");
  });
});
