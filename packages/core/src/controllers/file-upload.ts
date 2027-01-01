import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type FileUploadStrings,
  fileUploadStrings,
  type LocalizedOptions,
  localized,
} from "../i18n";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  holdsFocus,
  keyIs,
  type Live,
  live,
  prevent,
} from "./shared";

/** What Core knows of a file: the page's `File` has all of it, and Core keeps the file as given. */
export interface FileInfo {
  name: string;
  /** In bytes. */
  size: number;
  /** The MIME type, or an empty string when it is not known. */
  type: string;
}
export type FileRejectionReason = "size" | "type" | "count";
export interface FileRejection<Item extends FileInfo = FileInfo> {
  reason: FileRejectionReason;
  file: Item;
  message: string;
}
export interface FileUploadState<Item extends FileInfo = FileInfo> {
  /** The accepted files, as far as the controller holds them. */
  files: readonly Item[];
  /** Why files were turned away by the latest attempt to add some. */
  rejections: readonly FileRejection<Item>[];
  /** Files are being dragged over the drop zone. */
  dragOver: boolean;
}
export interface FileUploadOptions<Item extends FileInfo = FileInfo>
  extends LocalizedOptions<FileUploadStrings> {
  /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
  accept?: Live<string | undefined>;
  /**
   * Several files may be selected; otherwise a new file replaces the one held, and the others given
   * with it are turned away (`count`).
   */
  multiple?: Live<boolean | undefined>;
  /** The largest a file may be, in bytes. */
  maxSize?: Live<number | undefined>;
  /** The most files that may be held. */
  maxFiles?: Live<number | undefined>;
  /** @remarks Prevents selecting or dropping new files. */
  disabled?: Live<boolean | undefined>;
  /** The drop zone's accessible name. @default the strings table's `fileUpload.dropzone` */
  label?: Live<string | undefined>;
  /** What stands under its label in the drop zone, said after that. */
  hint?: Live<string | undefined>;
  /** The IDs of the elements that name the drop zone, over `label`. */
  labelledBy?: Live<string | undefined>;
  /** The IDs of the elements that describe the drop zone. */
  describedBy?: Live<string | undefined>;
  /** The owner's file list, for an owner that holds it: what is shown, whatever has been added. */
  files?: () => readonly Item[] | undefined;
  /** Upload progress per file name, from 0 to 100. */
  progress?: Live<Readonly<Record<string, number>> | undefined>;
  /** Called with the new file list whenever it changes, whoever holds it. */
  onFilesChange?: (files: Item[]) => void;
  /** Called with each file that was turned away. */
  onError?: (rejection: FileRejection<Item>) => void;
  /**
   * Called after each attempt to add files — picked, dropped or given to `addFiles` — with the
   * files it took, and those it turned away in the details.
   */
  onFilesAdd?: (accepted: Item[], details: { rejections: readonly FileRejection<Item>[] }) => void;
  /** Called when the drop zone asks for the file picker: the runtime opens its own. */
  openPicker?: () => void;
  /**
   * Shows a thumbnail of each image file held: `getPreviewUrl` gives an object URL for it, kept
   * while the file is held. (Added 2026-12-17.)
   */
  thumbnails?: Live<boolean | undefined>;
}
export interface FileUploadController<Item extends FileInfo = FileInfo>
  extends Controller<FileUploadState<Item>> {
  /** The files held: the owner's when it holds them, the controller's own otherwise. */
  getFiles(): readonly Item[];
  /** Checks `incoming` against the limits, adds the files it takes and reports the rest. */
  addFiles(incoming: readonly Item[]): void;
  removeFile(index: number): void;
  /**
   * Empties the list (the files the owner holds are only asked to go) and forgets the
   * rejections, as the form's reset does.
   */
  reset(): void;
  /** The upload progress of the file at `index`, if the owner reports any. */
  getProgress(index: number): number | undefined;
  /**
   * The thumbnail of the file at `index` while `thumbnails` holds: an object URL of an image file
   * (one per file, made the first time it is asked for), else `undefined`. (Added 2026-12-17.)
   */
  getPreviewUrl(index: number): string | undefined;
  /** Lets go of the thumbnails of files no longer held (all of them while `thumbnails` is off). */
  releasePreviews(): void;
  /** Lets go of every thumbnail: the component goes. */
  dispose(): void;
  /**
   * The root: the area files are dropped on (its drag listeners are `getDropTargetProps`'s),
   * holding the drop zone button and, beside it, the list of files and the rejections.
   */
  getRootProps(): WeiDOMProps;
  /**
   * The drop zone button, named by the label: it opens the picker by click, Enter and Space. A
   * button's content is read as plain text, so the files' own buttons are not in it. `id`, when
   * its owner gives it one, is what a field's label names it by.
   */
  getDropzoneProps(id?: string): WeiDOMProps;
  /**
   * What makes an element a drop target for files: it answers only a drag that carries files (not
   * text, not a link), is marked `data-dragover` while one is over it — crossing its own children
   * included — and takes the files dropped. For a drop target that is not the drop zone button.
   */
  getDropTargetProps(): WeiDOMProps;
  /** The native file input the drop zone opens. */
  getInputProps(): WeiDOMProps;
  getListProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  getItemRemoveProps(index: number): WeiDOMProps;
  /** The progress bar of the file at `index`; give the percentage `getProgress` reported. */
  getProgressProps(index: number, percent: number): WeiDOMProps;
  /** The filled part of a progress bar. */
  getProgressBarProps(percent: number): WeiDOMProps;
  getErrorsProps(): WeiDOMProps;
}

/** The names of `files`, in order: what a form knows of the files held (added 2026-12-17). */
export function fileNames(files: readonly FileInfo[]): string[] {
  return files.map((file) => file.name);
}

/** Whether `file` matches one of the comma-separated `accept` patterns. */
export function matchesAccept(file: FileInfo, accept: string): boolean {
  const patterns = accept
    .split(",")
    .map((pattern) => pattern.trim())
    .filter(Boolean);
  if (patterns.length === 0) return true;
  return patterns.some((pattern) => {
    if (pattern.startsWith(".")) return file.name.toLowerCase().endsWith(pattern.toLowerCase());
    if (pattern.endsWith("/*")) return file.type.startsWith(pattern.slice(0, -1));
    return file.type === pattern;
  });
}

function isFileInfo(value: unknown): value is FileInfo {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "size" in value &&
    typeof value.size === "number" &&
    "type" in value &&
    typeof value.type === "string"
  );
}

/** The files a list of the page's (a `FileList`) holds. */
function filesIn(list: unknown): FileInfo[] {
  if (typeof list !== "object" || list === null || !("length" in list)) return [];
  return Array.from(list as ArrayLike<unknown>).filter(isFileInfo);
}

/** What Core reads of the events it takes files from. */
interface TransferFields {
  dataTransfer?: { files?: unknown; types?: unknown } | null;
  relatedTarget?: unknown;
}

/**
 * Whether a drag carries files: its `types` name `Files` (while it is dragged, the files
 * themselves are not readable yet), or it holds files already.
 */
function dragCarriesFiles(event: WeiUIEvent): boolean {
  const transfer = (event as WeiUIEvent & TransferFields).dataTransfer;
  const types = transfer?.types;
  if (typeof types === "object" && types !== null && "length" in types)
    if (Array.from(types as ArrayLike<unknown>).includes("Files")) return true;
  return filesIn(transfer?.files).length > 0;
}

/** What was dropped on the zone. */
function filesDropped(event: WeiUIEvent): FileInfo[] {
  return filesIn((event as WeiUIEvent & TransferFields).dataTransfer?.files);
}

/** What the file input holds after the reader's choice. */
function filesChosen(event: WeiUIEvent): FileInfo[] {
  const input = event.currentTarget as { files?: unknown } | null | undefined;
  return filesIn(input?.files);
}

/**
 * Puts `files` in a native file input, so its form submits them, where the page can build a file
 * list (`DataTransfer`); none empties it. The input's own `change` is not sent: nothing was chosen.
 */
export function fillFileInput(input: unknown, files: readonly unknown[]): void {
  const target = input as { value?: unknown; files?: unknown } | null | undefined;
  if (typeof target?.value !== "string") return;
  if (files.length === 0) {
    target.value = "";
    return;
  }
  if (typeof DataTransfer !== "function") return;
  const transfer = new DataTransfer();
  for (const file of files) if (file instanceof File) transfer.items.add(file);
  target.files = transfer.files;
}

export function createFileUploadController<Item extends FileInfo = FileInfo>(
  options: FileUploadOptions<Item> = {},
): FileUploadController<Item> {
  const text = localized(fileUploadStrings, options);
  const store = createStore<FileUploadState<Item>>({
    files: [],
    rejections: [],
    dragOver: false,
  });
  const disabled = () => live(options.disabled) ?? false;
  // The page hands over its own `File`s: they are kept as they came.
  const asItems = (files: FileInfo[]) => files as Item[];
  const getFiles = (): readonly Item[] => options.files?.() ?? store.getState().files;
  /** Takes a new list as the owner's: its own state unless the owner holds it. */
  const setFiles = (files: Item[]) => {
    if (options.files?.() === undefined) store.setState({ ...store.getState(), files });
    options.onFilesChange?.(files);
  };
  const setDragOver = (dragOver: boolean) => {
    if (dragOver !== store.getState().dragOver) store.setState({ ...store.getState(), dragOver });
  };
  const removeFile = (index: number) =>
    setFiles(getFiles().filter((_, position) => position !== index));
  /** Each image file's object URL, while it is held and thumbnails are shown. */
  const previews = new Map<Item, string>();
  const canPreview = () =>
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function" &&
    typeof Blob !== "undefined";
  const release = (keep: ReadonlySet<Item>) => {
    for (const [file, url] of previews)
      if (!keep.has(file)) {
        previews.delete(file);
        URL.revokeObjectURL(url);
      }
  };
  const getPreviewUrl = (index: number): string | undefined => {
    const file = getFiles()[index];
    if (file === undefined || !live(options.thumbnails) || !file.type.startsWith("image/"))
      return undefined;
    const known = previews.get(file);
    if (known !== undefined || !canPreview() || !(file instanceof Blob)) return known;
    const url = URL.createObjectURL(file);
    previews.set(file, url);
    return url;
  };
  /**
   * Before the removal button at `index` goes with its file: focus moves on, on the page, to the
   * next file's removal, else the one before, else the drop zone — never to the page itself. The
   * elements it goes to stay as the list renders again (a runtime keys its files).
   */
  const focusAfterRemoval = (event: WeiUIEvent, index: number) => {
    const button = event.currentTarget;
    if (!isPartElement(button)) return;
    const root = button.closest(partSelector("file-upload", "root"));
    if (!isPartElement(root)) return;
    const removes = ownParts(root, "file-upload", "remove");
    const next =
      removes[index + 1] ?? removes[index - 1] ?? ownParts(root, "file-upload", "dropzone")[0];
    next?.focus();
  };
  const countRejection = (file: Item, message: string): FileRejection<Item> => ({
    reason: "count",
    file,
    message,
  });
  const addFiles = (incoming: readonly Item[]) => {
    const accepted: Item[] = [];
    const rejections: FileRejection<Item>[] = [];
    const maxSize = live(options.maxSize);
    const accept = live(options.accept);
    for (const file of incoming) {
      if (maxSize !== undefined && file.size > maxSize) {
        rejections.push({
          reason: "size",
          file,
          message: text.strings().tooLarge(file.name, maxSize, text.format()),
        });
        continue;
      }
      if (accept && !matchesAccept(file, accept)) {
        rejections.push({
          reason: "type",
          file,
          message: text.strings().wrongType(file.name),
        });
        continue;
      }
      accepted.push(file);
    }
    const limit = live(options.maxFiles);
    const multiple = live(options.multiple) ?? false;
    const held = multiple ? getFiles() : [];
    // One file at most without `multiple`: it replaces the one held, and the rest are turned away.
    let taken = multiple ? accepted : accepted.slice(0, 1);
    if (!multiple)
      for (const file of accepted.slice(1))
        rejections.push(countRejection(file, text.strings().onlyOne(file.name)));
    // The limit counts the new files against the room the held ones leave.
    if (limit !== undefined && taken.length > Math.max(0, limit - held.length)) {
      const room = Math.max(0, limit - held.length);
      for (const file of taken.slice(room))
        rejections.push(
          countRejection(file, text.strings().tooMany(file.name, limit, text.format())),
        );
      taken = taken.slice(0, room);
    }
    for (const rejection of rejections) options.onError?.(rejection);
    store.setState({ ...store.getState(), rejections });
    // Nothing taken: the files held stay as they are.
    if (taken.length > 0) setFiles([...held, ...taken]);
    options.onFilesAdd?.(taken, { rejections });
  };
  /** How many times a drag has entered the target or one of its children, less its leavings. */
  let dragDepth = 0;
  const endDrag = () => {
    dragDepth = 0;
    setDragOver(false);
  };
  const getDropTargetProps = (): WeiDOMProps => ({
    attributes: { "data-dragover": store.getState().dragOver ? "" : undefined },
    listeners: {
      dragenter: (event) => {
        if (disabled() || !dragCarriesFiles(event)) return;
        prevent(event);
        dragDepth += 1;
        setDragOver(true);
      },
      // A prevented dragover is what lets the browser drop here at all.
      dragover: (event) => {
        if (disabled() || !dragCarriesFiles(event)) return;
        prevent(event);
        // A drag that began inside the target never entered it.
        dragDepth = Math.max(dragDepth, 1);
        setDragOver(true);
      },
      dragleave: (event) => {
        if (!store.getState().dragOver) return;
        dragDepth = Math.max(0, dragDepth - 1);
        const to = (event as WeiUIEvent & TransferFields).relatedTarget;
        // Onto the target's own child (or back onto the target from one): still over it, whichever
        // of the child's dragenter and this dragleave came first.
        if (holdsFocus(event.currentTarget, to)) return;
        // Onto an element elsewhere it has left; where the browser names no element (out of the
        // window, or a browser that does not say), the count of entries decides.
        if (to != null || dragDepth === 0) endDrag();
      },
      drop: (event) => {
        endDrag();
        const files = filesDropped(event);
        if (disabled() || files.length === 0) return;
        prevent(event);
        addFiles(asItems(files));
      },
    },
  });
  return {
    ...baseController(store),
    getFiles,
    addFiles,
    removeFile,
    getProgress: (index) => {
      const name = getFiles()[index]?.name;
      return name === undefined ? undefined : live(options.progress)?.[name];
    },
    getPreviewUrl,
    releasePreviews: () => release(new Set(live(options.thumbnails) ? getFiles() : [])),
    dispose: () => release(new Set()),
    reset: () => {
      endDrag();
      if (store.getState().rejections.length > 0)
        store.setState({ ...store.getState(), rejections: [] });
      if (getFiles().length > 0) setFiles([]);
    },
    getDropTargetProps,
    getRootProps: () => {
      const target = getDropTargetProps();
      return {
        attributes: {
          ...semanticPart("file-upload", "root", { disabled: disabled() }),
          ...target.attributes,
        },
        listeners: target.listeners,
      };
    },
    getDropzoneProps: (id) => ({
      attributes: {
        ...semanticPart("file-upload", "dropzone", { disabled: disabled() }),
        id,
        role: "button",
        tabindex: disabled() ? -1 : 0,
        "aria-labelledby": live(options.labelledBy) || undefined,
        "aria-label": live(options.labelledBy)
          ? undefined
          : [live(options.label) || text.strings().dropzone, live(options.hint)]
              .filter(Boolean)
              .join(" "),
        "aria-describedby": live(options.describedBy) || undefined,
        "aria-disabled": disabled() || undefined,
      },
      listeners: {
        click: () => {
          if (!disabled()) options.openPicker?.();
        },
        keydown: (event) => {
          if (keyIs(event, "Enter", " ") && !disabled()) {
            prevent(event);
            options.openPicker?.();
          }
        },
      },
    }),
    getInputProps: () => ({
      attributes: {
        ...semanticPart("file-upload", "input"),
        type: "file",
        accept: live(options.accept),
        multiple: live(options.multiple),
        disabled: disabled() || undefined,
        "aria-label": text.strings().input,
        tabindex: -1,
      },
      style: { display: "none" },
      listeners: {
        // A browser reports no choice of what the input already holds: it is empty while its
        // chooser is open, and holds the upload's files again after that.
        click: (event) => fillFileInput(event.currentTarget, []),
        change: (event) => {
          addFiles(asItems(filesChosen(event)));
          fillFileInput(event.currentTarget, getFiles());
        },
        cancel: (event) => fillFileInput(event.currentTarget, getFiles()),
      },
    }),
    getListProps: () => ({ attributes: semanticPart("file-upload", "list") }),
    getItemProps: () => ({ attributes: semanticPart("file-upload", "item") }),
    getItemRemoveProps: (index) => ({
      attributes: {
        ...semanticPart("file-upload", "remove"),
        type: "button",
        "aria-label": text.strings().remove(getFiles()[index]?.name ?? ""),
      },
      listeners: {
        click: (event) => {
          focusAfterRemoval(event, index);
          removeFile(index);
        },
      },
    }),
    getProgressProps: (index, percent) => ({
      attributes: {
        ...semanticPart("file-upload", "progress"),
        role: "progressbar",
        "aria-label": text.strings().progress(getFiles()[index]?.name ?? ""),
        "aria-valuenow": percent,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
      },
    }),
    getProgressBarProps: (percent) => ({
      attributes: semanticPart("file-upload", "progress-bar"),
      style: { "inline-size": `${clamp(percent, 0, 100)}%` },
    }),
    getErrorsProps: () => ({
      attributes: {
        ...semanticPart("file-upload", "errors"),
        role: "alert",
        "aria-live": "polite",
      },
    }),
  };
}
