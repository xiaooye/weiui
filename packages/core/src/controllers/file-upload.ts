import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  keyIs,
  type Live,
  live,
  prevent,
  stopPropagation,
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
export interface FileUploadOptions<Item extends FileInfo = FileInfo> {
  /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
  accept?: Live<string | undefined>;
  /** Several files may be selected; otherwise a new selection replaces the file. */
  multiple?: Live<boolean | undefined>;
  /** The largest a file may be, in bytes. */
  maxSize?: Live<number | undefined>;
  /** The most files that may be held. */
  maxFiles?: Live<number | undefined>;
  disabled?: Live<boolean | undefined>;
  /** The drop zone's accessible name. */
  label?: Live<string>;
  /** The owner's file list, for an owner that holds it: what is shown, whatever has been added. */
  files?: () => readonly Item[] | undefined;
  /** Upload progress per file name, from 0 to 100. */
  progress?: Live<Readonly<Record<string, number>> | undefined>;
  /** Called with the new file list whenever it changes, whoever holds it. */
  onFilesChange?: (files: Item[]) => void;
  /** Called with the new file list when an addition or a removal changes it. */
  onChange?: (files: Item[]) => void;
  /** Called with each file that was turned away. */
  onError?: (rejection: FileRejection<Item>) => void;
  /** Called when the drop zone asks for the file picker: the runtime opens its own. */
  openPicker?: () => void;
}
export interface FileUploadController<Item extends FileInfo = FileInfo>
  extends Controller<FileUploadState<Item>> {
  /** The files held: the owner's when it holds them, the controller's own otherwise. */
  getFiles(): readonly Item[];
  /** Checks `incoming` against the limits, adds the files it takes and reports the rest. */
  addFiles(incoming: readonly Item[]): void;
  removeFile(index: number): void;
  /** The upload progress of the file at `index`, if the owner reports any. */
  getProgress(index: number): number | undefined;
  /** The drop zone: the root. */
  getRootProps(): WeiDOMProps;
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
  dataTransfer?: { files?: unknown } | null;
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

export function createFileUploadController<Item extends FileInfo = FileInfo>(
  options: FileUploadOptions<Item> = {},
): FileUploadController<Item> {
  const store = createStore<FileUploadState<Item>>({
    files: [],
    rejections: [],
    dragOver: false,
  });
  const disabled = () => live(options.disabled) ?? false;
  const getFiles = (): readonly Item[] => options.files?.() ?? store.getState().files;
  /** Takes a new list as the owner's: its own state unless the owner holds it. */
  const setFiles = (files: Item[]) => {
    if (options.files?.() === undefined) store.setState({ ...store.getState(), files });
    options.onFilesChange?.(files);
    options.onChange?.(files);
  };
  const setDragOver = (dragOver: boolean) => {
    if (dragOver !== store.getState().dragOver) store.setState({ ...store.getState(), dragOver });
  };
  const removeFile = (index: number) =>
    setFiles(getFiles().filter((_, position) => position !== index));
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
          message: `${file.name} exceeds the maximum size of ${maxSize} bytes.`,
        });
        continue;
      }
      if (accept && !matchesAccept(file, accept)) {
        rejections.push({
          reason: "type",
          file,
          message: `${file.name} is not an accepted file type.`,
        });
        continue;
      }
      accepted.push(file);
    }
    const limit = live(options.maxFiles);
    let final = live(options.multiple) ? [...getFiles(), ...accepted] : accepted.slice(0, 1);
    if (limit !== undefined && final.length > limit) {
      const overflow = final.slice(limit);
      final = final.slice(0, limit);
      for (const file of overflow) {
        rejections.push({
          reason: "count",
          file,
          message: `${file.name} exceeds the maximum of ${limit} files.`,
        });
      }
    }
    for (const rejection of rejections) options.onError?.(rejection);
    store.setState({ ...store.getState(), rejections });
    setFiles(final);
  };
  // The page hands over its own `File`s: they are kept as they came.
  const asItems = (files: FileInfo[]) => files as Item[];
  return {
    ...baseController(store),
    getFiles,
    addFiles,
    removeFile,
    getProgress: (index) => {
      const name = getFiles()[index]?.name;
      return name === undefined ? undefined : live(options.progress)?.[name];
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("file-upload", "root", { disabled: disabled() }),
        "data-dragover": store.getState().dragOver ? "" : undefined,
        role: "button",
        tabindex: disabled() ? -1 : 0,
        "aria-label": live(options.label) ?? "Click or drag files here",
      },
      listeners: {
        click: () => {
          if (!disabled()) options.openPicker?.();
        },
        keydown: (event) => {
          // A key pressed on a button inside the zone (a file's remove button) is that button's.
          if (event.target !== undefined && event.target !== event.currentTarget) return;
          if (keyIs(event, "Enter", " ") && !disabled()) {
            prevent(event);
            options.openPicker?.();
          }
        },
        dragover: (event) => {
          prevent(event);
          if (!disabled()) setDragOver(true);
        },
        dragleave: () => setDragOver(false),
        drop: (event) => {
          prevent(event);
          setDragOver(false);
          if (!disabled()) addFiles(asItems(filesDropped(event)));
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
        "aria-label": "Upload file",
        tabindex: -1,
      },
      style: { display: "none" },
      listeners: { change: (event) => addFiles(asItems(filesChosen(event))) },
    }),
    getListProps: () => ({
      attributes: semanticPart("file-upload", "list"),
      // A press on a part stays off the drop zone around it, which would open the picker.
      listeners: { click: stopPropagation },
    }),
    getItemProps: () => ({ attributes: semanticPart("file-upload", "item") }),
    getItemRemoveProps: (index) => ({
      attributes: {
        ...semanticPart("file-upload", "remove"),
        type: "button",
        "aria-label": `Remove ${getFiles()[index]?.name ?? ""}`,
      },
      listeners: {
        click: (event) => {
          stopPropagation(event);
          removeFile(index);
        },
      },
    }),
    getProgressProps: (index, percent) => ({
      attributes: {
        ...semanticPart("file-upload", "progress"),
        role: "progressbar",
        "aria-label": `${getFiles()[index]?.name ?? ""} upload progress`,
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
      listeners: { click: stopPropagation },
    }),
  };
}
