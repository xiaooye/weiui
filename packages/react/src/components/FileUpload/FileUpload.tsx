"use client";
import { forwardRef, useEffect, useMemo, useRef } from "react";
import { useFileUpload } from "../../headless/components/FileUpload/use-file-upload";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export type FileUploadError = {
  reason: "size" | "type" | "count";
  file: File;
  message: string;
};

export interface FileUploadProps {
  /** Comma-separated list of accepted MIME types or file extensions. */
  accept?: string;
  /** Allows selecting multiple files. */
  multiple?: boolean;
  /** Maximum size per file, in bytes. */
  maxSize?: number;
  /** Maximum total number of files that may be selected. */
  maxFiles?: number;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Called when the accepted file list changes. */
  onChange?: (files: File[]) => void;
  /** Called when a file is rejected for size, type, or count. */
  onError?: (error: FileUploadError) => void;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label shown above the dropzone. */
  label?: string;
  /** Helper text shown below the dropzone. */
  hint?: string;
  /** Controlled file list. Pair with `onFilesChange`. */
  files?: File[];
  /** Controlled-mode callback when files change. */
  onFilesChange?: (files: File[]) => void;
  /** Upload progress per file keyed by `file.name` (0–100). */
  progress?: Record<string, number>;
  /** Render image thumbnail previews for image-typed files. */
  thumbnails?: boolean;
}

/** Keys for a list whose entries can repeat: a repeat is told from the first by its turn. */
function uniqueKeys(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const turn = seen.get(name) ?? 0;
    seen.set(name, turn + 1);
    return `${name}#${turn}`;
  });
}

export const FileUpload = forwardRef<HTMLDivElement, FileUploadProps>(
  (
    {
      accept,
      multiple,
      maxSize,
      maxFiles,
      disabled,
      onChange,
      onError,
      className,
      label = "Click or drag files here",
      hint,
      files: controlledFiles,
      onFilesChange,
      progress,
      thumbnails,
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const upload = useFileUpload({
      accept,
      multiple,
      maxSize,
      maxFiles,
      disabled,
      label,
      files: controlledFiles,
      progress,
      onFilesChange,
      onChange,
      onError,
      openPicker: () => inputRef.current?.click(),
    });
    const files = upload.getFiles();

    // Object URLs keyed by file reference so we can revoke on unmount / replace.
    const urlMapRef = useRef<Map<File, string>>(new Map());

    const previewUrls = useMemo(() => {
      if (!thumbnails) return new Map<File, string>();
      const fresh = new Map<File, string>();
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const existing = urlMapRef.current.get(file);
        if (existing) {
          fresh.set(file, existing);
        } else if (typeof URL !== "undefined" && URL.createObjectURL) {
          try {
            fresh.set(file, URL.createObjectURL(file));
          } catch {
            // ignore — some environments (SSR / old jsdom) lack support
          }
        }
      }
      // Revoke URLs no longer referenced.
      for (const [file, url] of urlMapRef.current) {
        if (!fresh.has(file) && typeof URL !== "undefined" && URL.revokeObjectURL) {
          try {
            URL.revokeObjectURL(url);
          } catch {
            /* ignore */
          }
        }
      }
      urlMapRef.current = fresh;
      return fresh;
    }, [files, thumbnails]);

    useEffect(() => {
      return () => {
        for (const url of urlMapRef.current.values()) {
          if (typeof URL !== "undefined" && URL.revokeObjectURL) {
            try {
              URL.revokeObjectURL(url);
            } catch {
              /* ignore */
            }
          }
        }
      };
    }, []);

    const rejections = upload.getState().rejections;
    const fileKeys = uniqueKeys(files.map((file) => file.name));
    const rejectionKeys = uniqueKeys(rejections.map((entry) => `${entry.reason}:${entry.message}`));

    return (
      <div
        ref={ref}
        {...domProps(upload.getRootProps(), { className: cn("wui-file-upload", className) })}
      >
        <input ref={inputRef} {...domProps(upload.getInputProps())} />
        <span className="wui-file-upload__text">{label}</span>
        {hint && <span className="wui-file-upload__hint">{hint}</span>}
        {files.length > 0 && (
          <div {...domProps(upload.getListProps(), { className: "wui-file-upload__list" })}>
            {files.map((file, i) => {
              const pct = upload.getProgress(i);
              const thumb = thumbnails ? previewUrls.get(file) : undefined;
              return (
                <div
                  key={fileKeys[i]}
                  {...domProps(upload.getItemProps(i), { className: "wui-file-upload__file" })}
                >
                  {thumb && (
                    <img src={thumb} alt="" className="wui-file-upload__thumb" aria-hidden="true" />
                  )}
                  <div className="wui-file-upload__file-body">
                    <span className="wui-file-upload__file-name">{file.name}</span>
                    {pct !== undefined && (
                      <div
                        {...domProps(upload.getProgressProps(i, pct), {
                          className: "wui-file-upload__progress",
                        })}
                      >
                        <div
                          {...domProps(upload.getProgressBarProps(pct), {
                            className: "wui-file-upload__progress-bar",
                          })}
                        />
                      </div>
                    )}
                  </div>
                  <button
                    {...domProps(upload.getItemRemoveProps(i), {
                      className: "wui-file-upload__file-remove",
                    })}
                  >
                    &times;
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {rejections.length > 0 && (
          <div {...domProps(upload.getErrorsProps(), { className: "wui-file-upload__errors" })}>
            {rejections.map((err, i) => (
              <div key={rejectionKeys[i]} className="wui-file-upload__error">
                {err.message}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
);
FileUpload.displayName = "FileUpload";
