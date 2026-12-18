// Generated from packages/core/src/blueprint/components/file-upload.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 808038f40ff7f4e2
import type { FileRejection } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface FileUploadProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "accept"
    | "multiple"
    | "maxSize"
    | "maxFiles"
    | "disabled"
    | "label"
    | "files"
    | "progress"
    | "onError"
    | "onFilesAdd"
    | "thumbnails"
    | "hint"
    | "name"
    | "form"
    | "required"
    | "onFilesChange"
  > {
  /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
  accept?: string;
  /**
   * Several files may be selected; otherwise a new file replaces the one held, and the others
   * given with it are turned away (`count`).
   */
  multiple?: boolean;
  /** The largest a file may be, in bytes. */
  maxSize?: number;
  /** The most files that may be held. */
  maxFiles?: number;
  disabled?: boolean;
  /** The drop zone's accessible name. */
  label?: string;
  /**
   * The owner's files, while it holds one: shown as given, and changes are only reported.
   * `bind:files`.
   */
  files?: readonly File[];
  /** Upload progress per file name, from 0 to 100. */
  progress?: Readonly<Record<string, number>>;
  /** Called with each file that was turned away. */
  onError?: (rejection: FileRejection<File>) => void;
  /**
   * Called after each attempt to add files — picked, dropped or given to `addFiles` — with the
   * files it took, and those it turned away in the details.
   */
  onFilesAdd?: (accepted: File[], details: { rejections: readonly FileRejection<File>[] }) => void;
  /**
   * Shows a thumbnail of each image file held: `getPreviewUrl` gives an object URL for it, kept
   * while the file is held. (Added 2026-12-17.)
   */
  thumbnails?: boolean;
  /** Helper text shown under the drop zone's label. */
  hint?: string;
  /** The name the files are submitted under with a form, by the native input. */
  name?: string;
  /** The ID of the form the files are submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while no file is held. */
  required?: boolean;
  /** Called with the files an interaction asks for. */
  onFilesChange?: (files: readonly File[]) => void;
}
