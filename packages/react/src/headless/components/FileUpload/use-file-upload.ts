import {
  createFileUploadController,
  type FileRejection,
  type FileUploadController,
} from "@weiui/core";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseFileUploadOptions {
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  disabled?: boolean;
  /** The drop zone's accessible name. */
  label?: string;
  /** What stands under its label in the drop zone, said after that. */
  hint?: string;
  /** The IDs of the elements that name the drop zone, over `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the drop zone. */
  describedBy?: string;
  /** The file list, when the owner holds it. */
  files?: readonly File[];
  /** Upload progress per file name, from 0 to 100. */
  progress?: Record<string, number>;
  /** Called with the new file list whenever it changes, whoever holds it. */
  onFilesChange?: (files: File[]) => void;
  onError?: (rejection: FileRejection<File>) => void;
  /** Called after each attempt to add files, with those taken and, in the details, those turned away. */
  onFilesAdd?: (accepted: File[], details: { rejections: readonly FileRejection<File>[] }) => void;
  /** Opens the page's file picker. */
  openPicker?: () => void;
  /** Shows a thumbnail of each image file held. */
  thumbnails?: boolean;
}

/**
 * Core's file upload, bound to the calling component: the component renders again when the files,
 * the rejections or the drag state change, and the controller always reads the options of the
 * latest render.
 */
export function useFileUpload(options: UseFileUploadOptions): FileUploadController<File> {
  const latest = useLatest(options);
  const text = useLocalizedOptions("fileUpload");
  const [controller] = useCoreController(() =>
    createFileUploadController<File>({
      ...text,
      accept: () => latest.current.accept,
      multiple: () => latest.current.multiple,
      maxSize: () => latest.current.maxSize,
      maxFiles: () => latest.current.maxFiles,
      disabled: () => latest.current.disabled,
      // Without one, the strings table's `fileUpload.dropzone`, in the provider's language.
      label: () => latest.current.label,
      hint: () => latest.current.hint,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      files: () => latest.current.files,
      progress: () => latest.current.progress,
      onFilesChange: (files) => latest.current.onFilesChange?.(files),
      onError: (rejection) => latest.current.onError?.(rejection),
      openPicker: () => latest.current.openPicker?.(),
      onFilesAdd: (accepted, details) => latest.current.onFilesAdd?.(accepted, details),
      thumbnails: () => latest.current.thumbnails,
    }),
  );
  // The thumbnails go with the upload.
  useEffect(() => () => controller.dispose(), [controller]);
  return controller;
}
