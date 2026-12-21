import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileUpload } from "../FileUpload";

describe("FileUpload", () => {
  it("fires onError when file exceeds maxSize", async () => {
    const onError = vi.fn();
    const user = userEvent.setup();
    render(<FileUpload maxSize={10} onError={onError} />);
    const input = screen.getByLabelText(/upload/i) as HTMLInputElement;
    const tooBig = new File(["x".repeat(100)], "big.txt", { type: "text/plain" });
    await user.upload(input, tooBig);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "size",
        file: expect.objectContaining({ name: "big.txt" }),
      }),
    );
  });

  it("fires onError when file type is not accepted", async () => {
    const onError = vi.fn();
    const user = userEvent.setup({ applyAccept: false });
    render(<FileUpload accept="image/*" onError={onError} />);
    const input = screen.getByLabelText(/upload/i) as HTMLInputElement;
    const wrongType = new File(["x"], "doc.pdf", { type: "application/pdf" });
    await user.upload(input, wrongType);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ reason: "type" }));
  });

  it("fires onChange with accepted files", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FileUpload onFilesChange={onChange} />);
    const input = screen.getByLabelText(/upload/i) as HTMLInputElement;
    const file = new File(["abc"], "ok.txt", { type: "text/plain" });
    await user.upload(input, file);
    expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ name: "ok.txt" })]);
  });

  it("renders hint text when provided", () => {
    render(<FileUpload hint="PNG or JPG, up to 5MB" />);
    expect(screen.getByText("PNG or JPG, up to 5MB")).toBeInTheDocument();
  });

  it("sets data-disabled when disabled, and the drop zone button says so", () => {
    const { container } = render(<FileUpload disabled />);
    expect(container.querySelector(".wui-file-upload")).toHaveAttribute("data-disabled");
    const dropzone = screen.getByRole("button");
    expect(dropzone).toHaveAttribute("tabindex", "-1");
    expect(dropzone).toHaveAttribute("aria-disabled", "true");
  });

  it("shows drag-over state while files are dragged over it", () => {
    const { container } = render(<FileUpload />);
    const dropzone = container.querySelector(".wui-file-upload")!;
    fireEvent.dragOver(dropzone, { dataTransfer: { types: ["Files"] } });
    expect(dropzone).toHaveAttribute("data-dragover");
    fireEvent.dragLeave(dropzone, { dataTransfer: { types: ["Files"] } });
    expect(dropzone).not.toHaveAttribute("data-dragover");
  });

  it("leaves a drag of text alone", () => {
    const { container } = render(<FileUpload />);
    const dropzone = container.querySelector(".wui-file-upload")!;
    const allowed = fireEvent.dragOver(dropzone, { dataTransfer: { types: ["text/plain"] } });
    // Not prevented: the browser does not offer to drop text here.
    expect(allowed).toBe(true);
    expect(dropzone).not.toHaveAttribute("data-dragover");
  });

  it("keeps the drag-over state while the pointer crosses its own parts", () => {
    const { container } = render(<FileUpload hint="Up to 5 MB" />);
    const dropzone = container.querySelector(".wui-file-upload")!;
    const hint = screen.getByText("Up to 5 MB");
    const files = { types: ["Files"] };
    fireEvent.dragEnter(dropzone, { dataTransfer: files });
    // Onto the hint: its dragenter comes first, then the zone's dragleave towards it.
    fireEvent.dragEnter(hint, { dataTransfer: files, relatedTarget: dropzone });
    fireEvent.dragLeave(dropzone, { dataTransfer: files, relatedTarget: hint });
    expect(dropzone).toHaveAttribute("data-dragover");
    fireEvent.dragLeave(hint, { dataTransfer: files, relatedTarget: document.body });
    expect(dropzone).not.toHaveAttribute("data-dragover");
  });

  it("takes one of several files dropped without multiple, and says why not the rest", () => {
    const onError = vi.fn();
    const onFilesChange = vi.fn();
    const { container } = render(<FileUpload onError={onError} onFilesChange={onFilesChange} />);
    const dropzone = container.querySelector(".wui-file-upload")!;
    const fileA = new File(["a"], "a.txt", { type: "text/plain" });
    const fileB = new File(["b"], "b.txt", { type: "text/plain" });
    fireEvent.drop(dropzone, { dataTransfer: { files: [fileA, fileB] } });
    expect(onFilesChange).toHaveBeenCalledWith([fileA]);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ reason: "count", file: fileB }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "b.txt is not added: only one file can be chosen.",
    );
  });

  it("fires onError when dropping more than maxFiles", () => {
    const onError = vi.fn();
    const { container } = render(<FileUpload multiple maxFiles={1} onError={onError} />);
    const dropzone = container.querySelector(".wui-file-upload")!;
    const fileA = new File(["a"], "a.txt", { type: "text/plain" });
    const fileB = new File(["b"], "b.txt", { type: "text/plain" });
    fireEvent.drop(dropzone, {
      dataTransfer: { files: [fileA, fileB] },
    });
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ reason: "count" }));
  });

  describe("P1 features", () => {
    it("progress renders per-file progress bar", async () => {
      const file = new File(["abc"], "ok.txt", { type: "text/plain" });
      render(<FileUpload files={[file]} progress={{ "ok.txt": 42 }} onFilesChange={() => {}} />);
      const bar = screen.getByRole("progressbar", { name: /ok\.txt/i });
      expect(bar).toBeInTheDocument();
      expect(bar).toHaveAttribute("aria-valuenow", "42");
    });

    it("thumbnails render preview image for image files", () => {
      // jsdom URL.createObjectURL may not be defined — add a stub
      const original = URL.createObjectURL;
      URL.createObjectURL = (() => "blob:preview-url") as typeof URL.createObjectURL;
      const file = new File(["x"], "pic.png", { type: "image/png" });
      const { container } = render(
        <FileUpload files={[file]} thumbnails onFilesChange={() => {}} />,
      );
      const img = container.querySelector(".wui-file-upload__thumb");
      expect(img).toBeInTheDocument();
      URL.createObjectURL = original;
    });

    it("controlled files + onFilesChange", async () => {
      const user = userEvent.setup();
      const onFilesChange = vi.fn();
      render(<FileUpload files={[]} onFilesChange={onFilesChange} />);
      const input = screen.getByLabelText(/upload/i) as HTMLInputElement;
      const file = new File(["a"], "a.txt", { type: "text/plain" });
      await user.upload(input, file);
      expect(onFilesChange).toHaveBeenCalledWith([expect.objectContaining({ name: "a.txt" })]);
    });
  });
});
