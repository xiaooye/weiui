import {
  createFileUploadController,
  type FileRejection,
  type FileUploadController,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseFileUploadOptions {
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  disabled?: boolean;
  /** The drop zone's accessible name. */
  label?: string;
  /** The file list, when the owner holds it. */
  files?: File[];
  /** Upload progress per file name, from 0 to 100. */
  progress?: Record<string, number>;
  onFilesChange?: (files: File[]) => void;
  onChange?: (files: File[]) => void;
  onError?: (rejection: FileRejection<File>) => void;
  /** Opens the page's file picker. */
  openPicker?: () => void;
}

/**
 * Core's file upload, bound to the calling component: the component renders again when the files,
 * the rejections or the drag state change, and the controller always reads the options of the
 * latest render.
 */
export function useFileUpload(options: UseFileUploadOptions): FileUploadController<File> {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createFileUploadController<File>({
      accept: () => latest.current.accept,
      multiple: () => latest.current.multiple,
      maxSize: () => latest.current.maxSize,
      maxFiles: () => latest.current.maxFiles,
      disabled: () => latest.current.disabled,
      label: () => latest.current.label ?? "Click or drag files here",
      files: () => latest.current.files,
      progress: () => latest.current.progress,
      onFilesChange: (files) => latest.current.onFilesChange?.(files),
      onChange: (files) => latest.current.onChange?.(files),
      onError: (rejection) => latest.current.onError?.(rejection),
      openPicker: () => latest.current.openPicker?.(),
    }),
  );
  return controller;
}
