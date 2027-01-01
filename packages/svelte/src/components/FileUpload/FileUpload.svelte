<!-- Generated from packages/core/src/blueprint/components/file-upload.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e0ded1c47171d5c6 -->
<script lang="ts">
import {
  announceFormValue,
  createFileUploadController,
  fieldValidityProps,
  fileNames,
  fileUploadStrings as fileUploadDefaults,
  fillFileInput,
  formFieldInvalid,
  keyedEntries,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { openFilePicker, useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { FileUploadContext } from "./context.ts";
import { type FileUploadProps } from "./types.ts";

let {
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  disabled = false,
  files = $bindable(),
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
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: FileUploadProps = $props();
const env = useConfig();
const partId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let inputElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const filesModel = ownerModel(
  () => files,
  (next) => (files = next),
  true,
);
const binding = bindController(
  () =>
    createFileUploadController<File>({
      accept: () => accept,
      multiple: () => multiple,
      maxSize: () => maxSize,
      maxFiles: () => maxFiles,
      disabled: () => disabled,
      label: () => label ?? ariaLabelAttribute,
      hint: () => hint,
      labelledBy: () => ariaLabelledbyAttribute ?? undefined,
      describedBy: () => ariaDescribedbyAttribute ?? undefined,
      files: () => filesModel.current,
      onFilesChange: (next) => {
        const value = [...next];
        filesModel.set(value);
        onFilesChange?.(value);
      },
      progress: () => progress,
      get onError() {
        return onError;
      },
      get onFilesAdd() {
        return onFilesAdd;
      },
      openPicker: () => openFilePicker(inputElement),
      thumbnails: () => thumbnails,
      locale: () => env().locale,
      strings: () => env().strings?.fileUpload,
    }),
  (controller) => controller.dispose(),
);
FileUploadContext.set(binding);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.reset(),
);
useSync(
  () => binding.controller.getFiles(),
  () => fillFileInput(inputElement, binding.controller.getFiles()),
);
useSync(
  () => binding.controller.getFiles(),
  () => binding.controller.releasePreviews(),
);
useSync(
  () => binding.controller.getFiles(),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-file-upload", className]}
  {@attach diagnosed({"label":"FileUpload","visible":"FileUpload"})}
>
  <input
    {...partProps(binding.controller.getInputProps(), { name: name, form: form })}
    bind:this={inputElement}
  /><input
    data-wui-component="file-upload"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={partId}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={disabled}
    value={fileNames(binding.controller.getFiles())}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  /><div
    {...partProps(fieldValidityProps(binding.controller.getDropzoneProps(partId), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
    class="wui-file-upload__dropzone"
  >
    <span class="wui-file-upload__text">
      {(label ?? ariaLabelAttribute) ?? stringsOf(env, "fileUpload", fileUploadDefaults).dropzone}
    </span>{#if hint !== undefined}
      {" "}<span class="wui-file-upload__hint">
        {hint}
      </span>
    {/if}
  </div>{#if !(binding.controller.getFiles().length === 0)}
    <div {...partProps(binding.controller.getListProps())} class="wui-file-upload__list">
      {#each keyedEntries(binding.controller.getFiles()) as entry (entry?.key)}
        <div
          {...partProps(binding.controller.getItemProps(entry?.index))}
          class="wui-file-upload__file"
        >
          {#if binding.controller.getPreviewUrl(entry?.index) !== undefined}
            <img
              src={binding.controller.getPreviewUrl(entry?.index)}
              alt=""
              aria-hidden="true"
              class="wui-file-upload__thumb"
            />
          {/if}<div class="wui-file-upload__file-body">
            <span class="wui-file-upload__file-name">
              {entry?.item?.name}
            </span>{#if binding.controller.getProgress(entry?.index) !== undefined}
              <div
                {...partProps(binding.controller.getProgressProps(entry?.index, binding.controller.getProgress(entry?.index) ?? 0))}
                class="wui-file-upload__progress"
              >
                <div
                  {...partProps(binding.controller.getProgressBarProps(binding.controller.getProgress(entry?.index) ?? 0))}
                  class="wui-file-upload__progress-bar"
                ></div>
              </div>
            {/if}
          </div><button
            {...partProps(binding.controller.getItemRemoveProps(entry?.index))}
            class="wui-file-upload__file-remove"
          >
            ×
          </button>
        </div>
      {/each}
    </div>
  {/if}{#if !(binding.state.rejections.length === 0)}
    <div {...partProps(binding.controller.getErrorsProps())} class="wui-file-upload__errors">
      {#each keyedEntries(binding.state.rejections) as entry (entry?.key)}
        <div class="wui-file-upload__error">
          {entry?.item?.message}
        </div>
      {/each}
    </div>
  {/if}
</div>
