// Generated from packages/core/src/blueprint/components/file-upload.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 4b3b16ab33abff8e
"use client";
import {
  announceFormValue,
  type FileRejection,
  type FileUploadController,
  fieldValidityProps,
  fileNames,
  fileUploadStrings as fileUploadDefaults,
  fillFileInput,
  formFieldInvalid,
  keyedEntries,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useId,
  useRef,
} from "react";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import { useFileUpload } from "../../headless/components/FileUpload/use-file-upload";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { openFilePicker, useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What FileUpload gives its parts: a new object each render, so that each reads the controller afresh. */
const FileUploadContext = /* @__PURE__ */ createContext<{
  readonly controller: FileUploadController<File>;
} | null>(null);

export interface FileUploadProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "accept"
    | "children"
    | "disabled"
    | "files"
    | "form"
    | "hint"
    | "label"
    | "maxFiles"
    | "maxSize"
    | "multiple"
    | "name"
    | "onError"
    | "onFilesAdd"
    | "onFilesChange"
    | "progress"
    | "required"
    | "thumbnails"
  > {
  /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
  accept?: string;
  /**
   * Several files may be selected; otherwise a new file replaces the one held, and the others given
   * with it are turned away (`count`).
   */
  multiple?: boolean;
  /** The largest a file may be, in bytes. */
  maxSize?: number;
  /** The most files that may be held. */
  maxFiles?: number;
  disabled?: boolean;
  /**
   * The owner's files, while it holds one: shown as given, and changes are only reported. With
   * `onFilesChange`, the owner holds it.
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
  /**
   * The drop zone's accessible name (the strings table's `fileUpload.dropzone` by default). Without
   * it, the `aria-label` written on the file upload.
   */
  label?: string;
  /** Helper text shown under the drop zone's label. */
  hint?: string;
  /** The name the files are submitted under with a form, by the native input. */
  name?: string;
  /** The ID of the form the files are submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while no file is held. */
  required?: boolean;
  /** Called with the new file list whenever it changes, whoever holds it. */
  onFilesChange?: (files: File[]) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const FileUpload = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, FileUploadProps>(function FileUpload(
    {
      accept,
      multiple = false,
      maxSize,
      maxFiles,
      disabled = false,
      files,
      progress,
      onError,
      onFilesAdd,
      thumbnails = false,
      label,
      hint,
      name,
      form,
      required = false,
      onFilesChange,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const partId = useId();
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const fileUploadStrings = useGroupStrings("fileUpload", fileUploadDefaults);
    const inputRef = useRef<HTMLInputElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useFileUpload({
      accept,
      multiple,
      maxSize,
      maxFiles,
      disabled,
      label: label ?? attrAriaLabel,
      hint,
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      files,
      onFilesChange,
      progress,
      onError,
      onFilesAdd,
      openPicker: () => openFilePicker(inputRef.current),
      thumbnails,
    });
    useFormReset(formAnchorRef, () => controller.reset());
    const effect0 = controller.getFiles();
    useFollowing(effect0, () => fillFileInput(inputRef.current, controller.getFiles()));
    const effect1 = controller.getFiles();
    useFollowing(effect1, () => controller.releasePreviews());
    const effect2 = controller.getFiles();
    useFollowing(effect2, () => announceFormValue(formAnchorRef.current));
    const labelRef = useControlLabelRef<HTMLDivElement>("FileUpload", ref);
    return (
      <FileUploadContext.Provider value={{ controller }}>
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-file-upload", className)}
        >
          <input
            ref={inputRef}
            {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps(), {
              name,
              form,
            })}
          />
          <input
            ref={formAnchorRef}
            data-wui-component="file-upload"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={partId}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={disabled}
            value={fileNames(controller.getFiles())}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(
              fieldValidityProps(
                controller.getDropzoneProps(partId),
                field,
                formFieldInvalid(formContext, name),
              ),
            )}
            className="wui-file-upload__dropzone"
          >
            <span className="wui-file-upload__text">
              {label ?? attrAriaLabel ?? fileUploadStrings.dropzone}
            </span>
            {hint != null ? (
              <>
                {" "}
                <span className="wui-file-upload__hint">{hint}</span>
              </>
            ) : null}
          </div>
          {!(controller.getFiles().length === 0) ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps())}
              className="wui-file-upload__list"
            >
              {keyedEntries(controller.getFiles()).map((entry) => (
                <Fragment key={entry.key}>
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(
                      controller.getItemProps(entry.index),
                    )}
                    className="wui-file-upload__file"
                  >
                    {controller.getPreviewUrl(entry.index) != null ? (
                      <img
                        src={controller.getPreviewUrl(entry.index)}
                        alt=""
                        aria-hidden="true"
                        className="wui-file-upload__thumb"
                      />
                    ) : null}
                    <div className="wui-file-upload__file-body">
                      <span className="wui-file-upload__file-name">{entry.item?.name}</span>
                      {controller.getProgress(entry.index) != null ? (
                        <div
                          {...domProps<ComponentPropsWithoutRef<"div">>(
                            controller.getProgressProps(
                              entry.index,
                              controller.getProgress(entry.index) ?? 0,
                            ),
                          )}
                          className="wui-file-upload__progress"
                        >
                          <div
                            {...domProps<ComponentPropsWithoutRef<"div">>(
                              controller.getProgressBarProps(
                                controller.getProgress(entry.index) ?? 0,
                              ),
                            )}
                            className="wui-file-upload__progress-bar"
                          />
                        </div>
                      ) : null}
                    </div>
                    <button
                      {...domProps<ComponentPropsWithoutRef<"button">>(
                        controller.getItemRemoveProps(entry.index),
                      )}
                      className="wui-file-upload__file-remove"
                    >
                      {"×"}
                    </button>
                  </div>
                </Fragment>
              ))}
            </div>
          ) : null}
          {!(controller.getState().rejections.length === 0) ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getErrorsProps())}
              className="wui-file-upload__errors"
            >
              {keyedEntries(controller.getState().rejections).map((entry) => (
                <Fragment key={entry.key}>
                  <div className="wui-file-upload__error">{entry.item?.message}</div>
                </Fragment>
              ))}
            </div>
          ) : null}
        </div>
      </FileUploadContext.Provider>
    );
  }),
  { displayName: "FileUpload" },
);
