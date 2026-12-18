// Generated from packages/core/src/blueprint/components/file-upload.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5f7a81eeabfa52d0
import type { FileUploadController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What FileUpload shares with its parts. */
export const FileUploadContext =
  defineContext<CoreBinding<FileUploadController<File>>>("FileUpload");
