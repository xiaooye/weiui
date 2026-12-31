// Generated from packages/core/src/blueprint/components/file-upload.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 6dcf7e0438fa10ff
import {
  announceFormValue,
  createFileUploadController,
  type FileRejection,
  type FileUploadController,
  fieldValidityProps,
  fileNames,
  fileUploadStrings,
  fillFileInput,
  formFieldInvalid,
  keyedEntries,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, useId } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { openFilePicker, useFormReset, useSync } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const FileUploadContext =
  /* @__PURE__ */ createContext<BindingOf<FileUploadController>>("FileUpload");

export const FileUpload = /* @__PURE__ */ defineComponent({
  name: "WuiFileUpload",
  inheritAttrs: false,
  props: {
    /** Comma-separated MIME types (`image/*`, `image/png`) or extensions (`.pdf`). */
    accept: String,
    /**
     * Several files may be selected; otherwise a new file replaces the one held, and the others
     * given with it are turned away (`count`).
     */
    multiple: Boolean,
    /** The largest a file may be, in bytes. */
    maxSize: Number,
    /** The most files that may be held. */
    maxFiles: Number,
    disabled: Boolean,
    /**
     * The owner's files, while it holds one: shown as given, and changes are only reported.
     * `v-model:files`.
     */
    files: { type: Array as PropType<readonly File[]> },
    /** Upload progress per file name, from 0 to 100. */
    progress: { type: Object as PropType<Readonly<Record<string, number>>> },
    /** Called with each file that was turned away. */
    onError: { type: Function as PropType<(rejection: FileRejection<File>) => void> },
    /**
     * Called after each attempt to add files — picked, dropped or given to `addFiles` — with the
     * files it took, and those it turned away in the details.
     */
    onFilesAdd: {
      type: Function as PropType<
        (accepted: File[], details: { rejections: readonly FileRejection<File>[] }) => void
      >,
    },
    /**
     * Shows a thumbnail of each image file held: `getPreviewUrl` gives an object URL for it, kept
     * while the file is held. (Added 2026-12-17.)
     */
    thumbnails: Boolean,
    /**
     * The drop zone's accessible name (the strings table's `fileUpload.dropzone` by default).
     * Without it, the `aria-label` written on the file upload.
     */
    label: String,
    /** Helper text shown under the drop zone's label. */
    hint: String,
    /** The name the files are submitted under with a form, by the native input. */
    name: String,
    /** The ID of the form the files are submitted with, when not the one it sits in. */
    form: String,
    /** The form is invalid while no file is held. */
    required: Boolean,
  },
  emits: { "update:files": (_value: readonly File[]) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const input = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    const binding = bindController(
      () =>
        createFileUploadController({
          accept: () => props.accept,
          multiple: () => props.multiple,
          maxSize: () => props.maxSize,
          maxFiles: () => props.maxFiles,
          disabled: () => props.disabled,
          label: () => props.label ?? (attrs["aria-label"] as string | undefined),
          hint: () => props.hint,
          labelledBy: () => attrs["aria-labelledby"] as string | undefined,
          describedBy: () => attrs["aria-describedby"] as string | undefined,
          files: () => props.files,
          onFilesChange: (value) => emit("update:files", [...value]),
          progress: () => props.progress,
          get onError() {
            return props.onError;
          },
          get onFilesAdd() {
            return props.onFilesAdd;
          },
          openPicker: () => openFilePicker(input.value),
          thumbnails: () => props.thumbnails,
          locale: () => env().locale,
          strings: () => env().strings?.fileUpload,
        }),
      (controller) => controller.dispose(),
    );
    FileUploadContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().reset(),
    );
    const partId = useId();
    useSync(
      () => binding.read().getFiles(),
      () => fillFileInput(input.value, binding.read().getFiles()),
    );
    useSync(
      () => binding.read().getFiles(),
      () => binding.read().releasePreviews(),
    );
    useSync(
      () => binding.read().getFiles(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          ...diagnosed({ label: "FileUpload", visible: "FileUpload" }),
          class: ["wui-file-upload", attrs.class],
        },
        [
          h("input", {
            ...partProps(controller.getInputProps(), { name: props.name, form: props.form }),
            ref: input,
          }),
          h("input", {
            "data-wui-component": "file-upload",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": partId,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: fileNames(controller.getFiles()),
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
          h(
            "div",
            {
              ...partProps(
                fieldValidityProps(
                  controller.getDropzoneProps(partId),
                  field?.read(),
                  formFieldInvalid(form?.read(), props.name),
                ),
              ),
              class: "wui-file-upload__dropzone",
            },
            [
              h(
                "span",
                { class: "wui-file-upload__text" },
                props.label ??
                  (attrs["aria-label"] as string | undefined) ??
                  stringsOf(env, "fileUpload", fileUploadStrings).dropzone,
              ),
              props.hint !== undefined
                ? [" ", h("span", { class: "wui-file-upload__hint" }, props.hint)]
                : null,
            ],
          ),
          !(controller.getFiles().length === 0)
            ? h(
                "div",
                { ...partProps(controller.getListProps()), class: "wui-file-upload__list" },
                keyedEntries(controller.getFiles()).map((entry) =>
                  h(Fragment, { key: entry?.key }, [
                    h(
                      "div",
                      {
                        ...partProps(controller.getItemProps(entry?.index)),
                        class: "wui-file-upload__file",
                      },
                      [
                        controller.getPreviewUrl(entry?.index) !== undefined
                          ? h("img", {
                              src: controller.getPreviewUrl(entry?.index),
                              alt: "",
                              "aria-hidden": "true",
                              class: "wui-file-upload__thumb",
                            })
                          : null,
                        h("div", { class: "wui-file-upload__file-body" }, [
                          h("span", { class: "wui-file-upload__file-name" }, entry?.item?.name),
                          controller.getProgress(entry?.index) !== undefined
                            ? h(
                                "div",
                                {
                                  ...partProps(
                                    controller.getProgressProps(
                                      entry?.index,
                                      controller.getProgress(entry?.index) ?? 0,
                                    ),
                                  ),
                                  class: "wui-file-upload__progress",
                                },
                                h("div", {
                                  ...partProps(
                                    controller.getProgressBarProps(
                                      controller.getProgress(entry?.index) ?? 0,
                                    ),
                                  ),
                                  class: "wui-file-upload__progress-bar",
                                }),
                              )
                            : null,
                        ]),
                        h(
                          "button",
                          {
                            ...partProps(controller.getItemRemoveProps(entry?.index)),
                            class: "wui-file-upload__file-remove",
                          },
                          "×",
                        ),
                      ],
                    ),
                  ]),
                ),
              )
            : null,
          !(binding.state.value.rejections.length === 0)
            ? h(
                "div",
                { ...partProps(controller.getErrorsProps()), class: "wui-file-upload__errors" },
                keyedEntries(binding.state.value.rejections).map((entry) =>
                  h(Fragment, { key: entry?.key }, [
                    h("div", { class: "wui-file-upload__error" }, entry?.item?.message),
                  ]),
                ),
              )
            : null,
        ],
      );
    };
  },
});
