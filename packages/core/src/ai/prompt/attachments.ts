/*
 * PromptAttachments (docs/design/ai-components.md §7.2): files added to the prompt by paste, drop
 * or picker, each with its progress, its error, a retry and a remove. The file-upload controller
 * does the checking and the dropping: it holds the prompt's attachments, checks what is added
 * against the limits (type, size, count) in the AI strings' words, and is the drop target. Uploading
 * is the owner's: it is told of each file accepted (`onFilesAccepted`) and reports back through
 * `status`/`progress`.
 */

import {
  createFileUploadController,
  type FileInfo,
  type FileRejection,
} from "../../controllers/file-upload";
import {
  baseController,
  type Controller,
  clamp,
  type Live,
  live,
  prevent,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../../dom";
import type { FileUploadStrings } from "../../i18n";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import type { PromptAttachment } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";

export interface PromptAttachmentsState {
  attachments: readonly PromptAttachment[];
  /** The files the latest addition turned away, each with what is said about it. */
  rejections: readonly FileRejection[];
  /** Files are being dragged over the drop target. */
  dragOver: boolean;
}

export interface PromptAttachmentsOptions extends AiControllerOptions {
  id: string;
  /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
  accept?: Live<string | undefined>;
  /** The largest a file may be, in bytes. */
  maxSize?: Live<number | undefined>;
  /** The most files the prompt may hold. */
  maxFiles?: Live<number | undefined>;
  /** Several files at once; without, the prompt holds one. @default true */
  multiple?: Live<boolean>;
  /** @remarks Prevents adding or removing attachments through the prompt attachment controls. */
  disabled?: Live<boolean>;
  /** The owner's list, for an owner that holds it. */
  attachments?: () => readonly PromptAttachment[] | undefined;
  defaultAttachments?: readonly PromptAttachment[];
  onAttachmentsChange?: (attachments: readonly PromptAttachment[]) => void;
  /** The attachments just added, `pending`: the owner starts their uploads. */
  onFilesAccepted?: (added: readonly PromptAttachment[]) => void;
  /** A file turned away, with the reason and what was said about it. */
  onReject?: (rejection: FileRejection) => void;
  /** Retry was pressed for a failed upload. */
  onRetry?: (id: string) => void;
  /**
   * Opens the file picker. Without it, the pick button clicks the `input` part, found by its ID in
   * the document of the button.
   */
  openPicker?: () => void;
}

export interface PromptAttachmentsController extends Controller<PromptAttachmentsState> {
  getAttachments(): readonly PromptAttachment[];
  /** Checks `files` against the limits, attaches those that pass and says what happened. */
  addFiles(files: readonly FileInfo[]): void;
  remove(id: string): void;
  /** Asks the owner to upload again; a list the controller holds itself goes back to `pending`. */
  retry(id: string): void;
  /** Changes one attachment of a list the controller holds itself (status, progress, error). */
  update(id: string, patch: Partial<Omit<PromptAttachment, "id">>): void;
  /** Empties the list, saying nothing: the prompt was sent. */
  clear(): void;
  clearRejections(): void;
  /**
   * Tells the controller the list the owner now holds, so that a failure is announced. A runtime
   * calls it whenever the owner's list may have changed.
   */
  syncAttachments(attachments: readonly PromptAttachment[]): void;
  /** The ID to focus once `id` is removed: the next item's remove button, else the previous one's, else the pick button. */
  focusAfterRemove(id: string): string | undefined;
  /** The ID of the remove button of `id`, where focus goes when its retry button goes. */
  removeButtonId(id: string): string;
  /** Whether an upload is still running: the prompt waits for it before sending. */
  isPending(): boolean;
  /** Why the latest files were turned away, each reason once, in order. */
  getRejectionMessages(): readonly string[];
  /** The text a progress bar reads, for `id`. */
  getProgressText(id: string): string;
  /** Why the upload of `id` failed, as its error part shows it. */
  getErrorText(id: string): string;
  /** What the drop overlay shows: "Drop files to attach". */
  getDropText(): string;
  getDropTargetProps(): WeiDOMProps;
  getPasteTargetProps(): WeiDOMProps;
  getPickProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getListProps(): WeiDOMProps;
  getItemProps(id: string): WeiDOMProps;
  getItemNameProps(id: string): WeiDOMProps;
  getItemProgressProps(id: string): WeiDOMProps;
  getItemErrorProps(id: string): WeiDOMProps;
  getItemRetryProps(id: string): WeiDOMProps;
  getItemRemoveProps(id: string): WeiDOMProps;
  getDropOverlayProps(): WeiDOMProps;
  getRejectionsProps(): WeiDOMProps;
}

/** What Core reads of the page's clipboard and drag data, structurally. */
interface TransferLike {
  files?: unknown;
  types?: unknown;
  items?: unknown;
  getData?: (type: string) => string;
}
interface TransferFields {
  clipboardData?: TransferLike | null;
}

function isFileInfo(value: unknown): value is FileInfo {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as FileInfo).name === "string" &&
    typeof (value as FileInfo).size === "number" &&
    typeof (value as FileInfo).type === "string"
  );
}

/** The files a transfer (a paste's, a drop's) carries: its `files`, else its file items. */
export function filesOf(transfer: TransferLike | null | undefined): FileInfo[] {
  if (transfer == null) return [];
  const listed =
    typeof transfer.files === "object" && transfer.files !== null && "length" in transfer.files
      ? Array.from(transfer.files as ArrayLike<unknown>).filter(isFileInfo)
      : [];
  if (listed.length > 0) return listed;
  const items =
    typeof transfer.items === "object" && transfer.items !== null && "length" in transfer.items
      ? Array.from(transfer.items as ArrayLike<{ kind?: string; getAsFile?: () => unknown }>)
      : [];
  return items
    .filter((item) => item?.kind === "file")
    .map((item) => item.getAsFile?.())
    .filter(isFileInfo);
}

function typesOf(transfer: TransferLike | null | undefined): string[] {
  const types = transfer?.types;
  return typeof types === "object" && types !== null && "length" in types
    ? Array.from(types as ArrayLike<unknown>).filter(
        (type): type is string => typeof type === "string",
      )
    : [];
}

/**
 * Whether a paste is text with a picture of it — a spreadsheet's cells, a word processor's
 * selection — rather than files: it has plain text, and every file it carries is an image. The
 * text is what the person meant; the browser pastes it.
 */
export function isTextWithImages(transfer: TransferLike | null | undefined): boolean {
  const files = filesOf(transfer);
  if (files.length === 0) return true;
  const textPlain = typesOf(transfer).includes("text/plain")
    ? (transfer?.getData?.("text/plain") ?? "")
    : "";
  return textPlain.trim() !== "" && files.every((file) => file.type.startsWith("image/"));
}

const BYTE_UNITS = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

/** A size in bytes, as a person reads it: "10 MB" (1024 to a step). */
export function formatFileSize(bytes: number, locale = "en"): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: BYTE_UNITS[unit],
    unitDisplay: "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}

export function createPromptAttachmentsController(
  options: PromptAttachmentsOptions,
): PromptAttachmentsController {
  const ids = createIds("prompt-attachments", options.id);
  const text = aiTextFor(options);
  const store = createStore<PromptAttachmentsState>({
    attachments: options.defaultAttachments ?? [],
    rejections: [],
    dragOver: false,
  });
  let counter = 0;
  /** The status each attachment had when last seen, to hear it turn to `error`. */
  let seen = new Map<string, PromptAttachment["status"]>(
    (options.attachments?.() ?? options.defaultAttachments ?? []).map((each) => [
      each.id,
      each.status,
    ]),
  );
  const disabled = () => live(options.disabled ?? false);
  const getAttachments = () => options.attachments?.() ?? store.getState().attachments;
  const find = (id: string) => getAttachments().find((each) => each.id === id);
  const locale = () => live(options.locale ?? "en");
  const say = (message: string) => announceThrough(options.announcer, "PromptAttachments", message);
  const limit = () => {
    const max = live(options.maxFiles);
    return live(options.multiple ?? true) ? max : Math.min(max ?? 1, 1);
  };

  const failureText = (attachment: PromptAttachment) =>
    attachment.error
      ? text("attachments.failedWithReason", { name: attachment.name, reason: attachment.error })
      : text("attachments.failed", { name: attachment.name });

  /** Announces each attachment that has newly failed. */
  const syncAttachments = (attachments: readonly PromptAttachment[]) => {
    const next = new Map<string, PromptAttachment["status"]>();
    for (const attachment of attachments) {
      const before = seen.get(attachment.id);
      if (attachment.status === "error" && before !== undefined && before !== "error")
        say(failureText(attachment));
      next.set(attachment.id, attachment.status);
    }
    seen = next;
  };

  const commit = (attachments: readonly PromptAttachment[]) => {
    if (options.attachments?.() === undefined) updateStore(store, { attachments });
    // What the controller set, it has seen: only a later change by the owner is news.
    for (const attachment of attachments)
      if (!seen.has(attachment.id)) seen.set(attachment.id, attachment.status);
    options.onAttachmentsChange?.(attachments);
  };

  /** What is said about a file turned away: the file upload's reasons, in the AI strings. */
  const rejectionStrings: Partial<FileUploadStrings> = {
    tooLarge: (name, maxBytes) =>
      text("attachments.rejected.size", { name, max: formatFileSize(maxBytes, locale()) }),
    wrongType: (name) => text("attachments.rejected.type", { name }),
    tooMany: (_name, maxFiles) => text("attachments.rejected.count", { count: maxFiles }),
    onlyOne: () => text("attachments.rejected.count", { count: 1 }),
  };

  /** Attaches what the file upload took, and says what happened. */
  const attach = (accepted: readonly FileInfo[], turnedAway: readonly FileRejection[]) => {
    const rejections = [...turnedAway];
    const added: PromptAttachment[] = accepted.map((file) => {
      counter += 1;
      return {
        id: `${options.id}-attachment-${counter}`,
        name: file.name,
        size: file.size,
        mediaType: file.type,
        status: "pending",
        file,
      };
    });
    updateStore(store, { rejections });
    if (added.length > 0) commit([...getAttachments(), ...added]);
    for (const rejection of rejections) options.onReject?.(rejection);
    if (added.length > 0) options.onFilesAccepted?.(added);
    // What is said: what was attached, then each file turned away; "too many" once, however many.
    const said: string[] = [];
    if (added.length === 1)
      said.push(text("attachments.added", { count: 1, name: added[0]?.name ?? "" }));
    else if (added.length > 1) said.push(text("attachments.added", { count: added.length }));
    let countSaid = false;
    for (const rejection of rejections) {
      if (rejection.reason === "count") {
        if (countSaid) continue;
        countSaid = true;
      }
      said.push(rejection.message);
    }
    for (const message of said) say(message);
  };

  const upload = createFileUploadController<FileInfo>({
    strings: rejectionStrings,
    accept: () => live(options.accept),
    maxSize: () => live(options.maxSize),
    // The prompt adds to the files it holds; `limit` holds it to one where it takes one.
    multiple: true,
    maxFiles: limit,
    disabled,
    files: () =>
      getAttachments().map((each) => ({ name: each.name, size: each.size, type: each.mediaType })),
    onFilesAdd: (accepted, { rejections }) => attach(accepted, rejections),
  });
  // The file upload is the drop target: whether a drag of files is over it is its to say.
  upload.subscribe(() => updateStore(store, { dragOver: upload.getState().dragOver }));

  const addFiles = (files: readonly FileInfo[]) => {
    if (disabled() || files.length === 0) return;
    upload.addFiles(files);
  };

  const remove = (id: string) => {
    const attachment = find(id);
    if (attachment === undefined || disabled()) return;
    commit(getAttachments().filter((each) => each.id !== id));
    seen.delete(id);
    say(text("attachments.removed", { name: attachment.name }));
  };

  const update = (id: string, patch: Partial<Omit<PromptAttachment, "id">>) => {
    const list = getAttachments();
    if (!list.some((each) => each.id === id)) return;
    const next = list.map((each) => (each.id === id ? { ...each, ...patch, id } : each));
    commit(next);
    syncAttachments(next);
  };

  const retry = (id: string) => {
    const attachment = find(id);
    if (attachment === undefined || attachment.status !== "error" || disabled()) return;
    if (options.attachments?.() === undefined) {
      const next = getAttachments().map((each) =>
        each.id === id
          ? { ...each, status: "pending" as const, error: undefined, progress: undefined }
          : each,
      );
      updateStore(store, { attachments: next });
      seen.set(id, "pending");
      options.onAttachmentsChange?.(next);
    }
    options.onRetry?.(id);
  };

  const removeButtonId = (id: string) => ids.part("remove", id);

  /** The element with `id` on the page `from` (an element) is on. */
  const byId = (from: unknown, id: string) =>
    (
      from as { ownerDocument?: { getElementById(id: string): unknown } } | null
    )?.ownerDocument?.getElementById(id) as { focus?: () => void } | null | undefined;

  /**
   * Once the page has rendered what a press caused: when `element`, focused, has left the page and
   * focus with it, focus goes to `id`.
   */
  const focusWhenGone = (element: unknown, id: string) => {
    const button = element as {
      isConnected?: boolean;
      ownerDocument?: { activeElement?: unknown; body?: unknown };
    } | null;
    const document = button?.ownerDocument;
    if (document === undefined || document.activeElement !== button) return;
    // The runtime renders the change before this microtask, which was queued after its own.
    queueMicrotask(() => {
      if (button?.isConnected !== false) return;
      const active = document.activeElement;
      if (active === null || active === undefined || active === document.body)
        byId(button, id)?.focus?.();
    });
  };

  const focusAfterRemove = (id: string) => {
    const list = getAttachments();
    const index = list.findIndex((each) => each.id === id);
    if (index < 0) return undefined;
    const neighbour = list[index + 1] ?? list[index - 1];
    return neighbour === undefined ? ids.part("pick") : removeButtonId(neighbour.id);
  };

  const getProgressText = (id: string) => {
    const attachment = find(id);
    if (attachment === undefined) return "";
    return attachment.progress === undefined
      ? text("attachments.uploadingUnknown", { name: attachment.name })
      : text("attachments.uploading", {
          name: attachment.name,
          percent: Math.round(clamp(attachment.progress, 0, 100)),
        });
  };
  const getErrorText = (id: string) => find(id)?.error ?? text("attachments.errorUnknown");

  // The owner's list, when it holds one, in a state object that stays the same while nothing changed.
  let snapshot: PromptAttachmentsState | undefined;
  const getState = (): PromptAttachmentsState => {
    const state = store.getState();
    const attachments = getAttachments();
    if (attachments === state.attachments) return state;
    if (
      snapshot === undefined ||
      snapshot.attachments !== attachments ||
      snapshot.rejections !== state.rejections ||
      snapshot.dragOver !== state.dragOver
    )
      snapshot = { ...state, attachments };
    return snapshot;
  };

  const clipboardOf = (event: WeiUIEvent) => (event as WeiUIEvent & TransferFields).clipboardData;

  return {
    ...baseController(store),
    getState,
    getAttachments,
    addFiles,
    remove,
    retry,
    update,
    clear: () => {
      if (getAttachments().length === 0) return;
      seen = new Map();
      commit([]);
    },
    clearRejections: () => updateStore(store, { rejections: [] }),
    syncAttachments,
    focusAfterRemove,
    removeButtonId,
    isPending: () =>
      getAttachments().some((each) => each.status === "pending" || each.status === "uploading"),
    getRejectionMessages: () => [
      ...new Set(store.getState().rejections.map((rejection) => rejection.message)),
    ],
    getProgressText,
    getErrorText,
    getDropText: () => text("attachments.drop"),
    getDropTargetProps: () => ({
      attributes: { "data-drag-over": store.getState().dragOver ? "" : undefined },
      listeners: upload.getDropTargetProps().listeners,
    }),
    getPasteTargetProps: () => ({
      listeners: {
        paste: (event) => {
          const data = clipboardOf(event);
          // Text — and text that comes with a picture of itself — is the browser's to paste.
          if (disabled() || isTextWithImages(data)) return;
          prevent(event);
          addFiles(filesOf(data));
        },
      },
    }),
    getPickProps: () => ({
      attributes: {
        ...semanticPart("prompt-attachments", "pick", { disabled: disabled() }),
        id: ids.part("pick"),
        type: "button",
        "aria-label": text("attachments.pick"),
        "aria-controls": ids.part("input"),
        "aria-disabled": disabled() ? "true" : undefined,
      },
      listeners: {
        click: (event) => {
          if (disabled()) return;
          if (options.openPicker !== undefined) {
            options.openPicker();
            return;
          }
          const owner = (
            event.currentTarget as {
              ownerDocument?: { getElementById(id: string): unknown };
            } | null
          )?.ownerDocument;
          const input = owner?.getElementById(ids.part("input")) as
            | { click?: () => void }
            | null
            | undefined;
          input?.click?.();
        },
      },
    }),
    getInputProps: () => ({
      attributes: {
        ...semanticPart("prompt-attachments", "input"),
        id: ids.part("input"),
        type: "file",
        accept: live(options.accept),
        multiple: live(options.multiple ?? true),
        tabindex: -1,
        hidden: true,
        "aria-hidden": "true",
        disabled: disabled() || undefined,
      },
      listeners: {
        change: (event) => {
          const input = event.currentTarget as
            | { files?: unknown; value?: string }
            | null
            | undefined;
          addFiles(filesOf({ files: input?.files }));
          // The same file may be picked again, after a removal.
          if (input && typeof input.value === "string") input.value = "";
        },
      },
    }),
    getListProps: () => ({
      attributes: {
        ...semanticPart("prompt-attachments", "list"),
        id: ids.part("list"),
        "aria-label": text("attachments.list"),
      },
    }),
    getItemProps: (id) => {
      const attachment = find(id);
      const failed = attachment?.status === "error";
      return {
        attributes: {
          ...semanticPart("prompt-attachments", "item"),
          id: ids.part("item", id),
          "data-status": attachment?.status,
          "aria-describedby": failed ? ids.part("error", id) : undefined,
        },
      };
    },
    getItemNameProps: (id) => ({
      attributes: { ...semanticPart("prompt-attachments", "itemName"), id: ids.part("name", id) },
    }),
    getItemProgressProps: (id) => {
      const progress = find(id)?.progress;
      return {
        attributes: {
          ...semanticPart("prompt-attachments", "itemProgress"),
          role: "progressbar",
          "aria-labelledby": ids.part("name", id),
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": progress === undefined ? undefined : Math.round(clamp(progress, 0, 100)),
          "aria-valuetext": getProgressText(id),
        },
        style:
          progress === undefined
            ? undefined
            : { "--wui-prompt-attachment-progress": `${clamp(progress, 0, 100)}%` },
      };
    },
    getItemErrorProps: (id) => ({
      attributes: { ...semanticPart("prompt-attachments", "itemError"), id: ids.part("error", id) },
    }),
    getItemRetryProps: (id) => ({
      attributes: {
        ...semanticPart("prompt-attachments", "itemRetry"),
        id: ids.part("retry", id),
        type: "button",
        "aria-label": text("attachments.retry", { name: find(id)?.name ?? "" }),
        "aria-disabled": disabled() ? "true" : undefined,
      },
      listeners: {
        click: (event) => {
          const button = event.currentTarget;
          retry(id);
          // Retry goes once the upload starts again: focus goes to the item's Remove.
          focusWhenGone(button, removeButtonId(id));
        },
      },
    }),
    getItemRemoveProps: (id) => ({
      attributes: {
        ...semanticPart("prompt-attachments", "itemRemove"),
        id: removeButtonId(id),
        type: "button",
        "aria-label": text("attachments.remove", { name: find(id)?.name ?? "" }),
      },
      listeners: {
        click: (event) => {
          // The neighbour is on the page still: focus moves before the item goes.
          const next = focusAfterRemove(id);
          if (next !== undefined) byId(event.currentTarget, next)?.focus?.();
          remove(id);
        },
      },
    }),
    getDropOverlayProps: () => ({
      attributes: {
        ...semanticPart("prompt-attachments", "dropOverlay", {
          state: store.getState().dragOver ? "open" : "closed",
        }),
        "aria-hidden": "true",
        hidden: !store.getState().dragOver || undefined,
      },
    }),
    getRejectionsProps: () => ({
      attributes: {
        ...semanticPart("prompt-attachments", "rejections"),
        id: ids.part("rejections"),
      },
    }),
  };
}
