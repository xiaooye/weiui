// Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 66aa01139df04ce7
import type { FileRejection } from "@weiui/core";
import {
  type PromptAttachment as CorePromptAttachment,
  createPromptAttachmentsController,
  type PromptAttachmentsController,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const PromptAttachmentsContext =
  /* @__PURE__ */ createContext<BindingOf<PromptAttachmentsController>>("PromptAttachments");

const PromptAttachmentContext = /* @__PURE__ */ createContext<{
  readonly attachment: CorePromptAttachment;
}>("PromptAttachment");

/**
 * Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no
 * element of its own.
 */
export const PromptAttachments = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachments",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
    accept: String,
    /** The largest a file may be, in bytes. */
    maxSize: Number,
    /** The most files the prompt may hold. */
    maxFiles: Number,
    /** Several files at once; without, the prompt holds one. */
    multiple: { type: Boolean, default: true },
    disabled: Boolean,
    /**
     * The owner's attachments, while it holds one: shown as given, and changes are only reported.
     * `v-model:attachments`.
     */
    attachments: { type: Array as PropType<readonly CorePromptAttachment[]> },
    /** The attachments at first, while it holds its own state. */
    defaultAttachments: { type: Array as PropType<readonly CorePromptAttachment[]> },
  },
  emits: {
    "update:attachments": (_value: readonly CorePromptAttachment[]) => true,
    filesAccepted: (_added: readonly CorePromptAttachment[]) => true,
    reject: (_rejection: FileRejection) => true,
    retry: (_id: string) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("PromptAttachments", props, ["attachments"]);
    const binding = bindController(() =>
      createPromptAttachmentsController({
        id: props.id ?? generatedId,
        accept: () => props.accept,
        maxSize: () => props.maxSize,
        maxFiles: () => props.maxFiles,
        multiple: () => props.multiple,
        disabled: () => props.disabled,
        attachments: () => props.attachments,
        defaultAttachments: props.defaultAttachments,
        onAttachmentsChange: (value) => emit("update:attachments", [...value]),
        onFilesAccepted: listens("filesAccepted")
          ? (added: readonly CorePromptAttachment[]) => emit("filesAccepted", added)
          : undefined,
        onReject: listens("reject")
          ? (rejection: FileRejection) => emit("reject", rejection)
          : undefined,
        onRetry: listens("retry") ? (id: string) => emit("retry", id) : undefined,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    PromptAttachmentsContext.provide(binding);
    useSync(
      () => props.attachments,
      () =>
        props.attachments !== undefined
          ? binding.read().syncAttachments(props.attachments)
          : undefined,
    );
    return () => {
      binding.read();
      return slots.default?.();
    };
  },
});

/** The "Attach files" button, and the file picker's hidden input beside it. */
export const PromptAttachmentsPick = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentsPick",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentsPick");
    const pick = ref<HTMLElement | null>(null);
    return () => {
      const controller = root.read();
      return [
        h(
          "button",
          {
            ...partProps(controller.getPickProps(), attrs),
            ref: pick,
            ...diagnosed({ name: "PromptAttachmentsPick", visible: "PromptAttachmentsPick" }),
            class: [attrs.class],
          },
          slots.default?.() ?? glyph("attach"),
        ),
        h("input", {
          ...partProps(controller.getInputProps(), { style: attrs.style }),
          class: [attrs.class],
        }),
      ];
    };
  },
});

/** The attachments, a named list; nothing while there are none. */
export const PromptAttachmentsList = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentsList",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentsList");
    return () => {
      const controller = root.read();
      if (controller.getAttachments()?.length === 0) return null;
      return h(
        "ul",
        { ...partProps(controller.getListProps(), attrs), class: [attrs.class] },
        slots.default?.() ??
          controller
            .getAttachments()
            .map((attachment) =>
              h(Fragment, { key: attachment?.id }, [
                h(PromptAttachment, { attachment: attachment }),
              ]),
            ),
      );
    };
  },
});

/**
 * One attachment, described by its error once it fails. By default: its name, its progress while
 * uploading, its error and Retry when it failed, and Remove.
 */
export const PromptAttachment = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachment",
  inheritAttrs: false,
  props: {
    attachment: { type: Object as PropType<CorePromptAttachment>, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachment");
    PromptAttachmentContext.provide(props);
    return () => {
      const controller = root.read();
      return h(
        "li",
        {
          ...partProps(controller.getItemProps(props.attachment?.id), attrs),
          class: [attrs.class],
        },
        slots.default?.() ?? [
          h(PromptAttachmentName, null),
          props.attachment?.status === "uploading" ? h(PromptAttachmentProgress, null) : null,
          props.attachment?.status === "error"
            ? [h(PromptAttachmentError, null), h(PromptAttachmentRetry, null)]
            : null,
          h(PromptAttachmentRemove, null),
        ],
      );
    };
  },
});

/** The file's name: what the progress bar is named by. */
export const PromptAttachmentName = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentName",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentName");
    const promptAttachment = PromptAttachmentContext.use("PromptAttachmentName");
    return () => {
      const controller = root.read();
      return h(
        "span",
        {
          ...partProps(controller.getItemNameProps(promptAttachment.attachment?.id), attrs),
          class: [attrs.class],
        },
        slots.default?.() ?? promptAttachment.attachment?.name,
      );
    };
  },
});

/** The upload's progress bar, read as "Uploading {name}, {percent}%". */
export const PromptAttachmentProgress = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentProgress",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentProgress");
    const promptAttachment = PromptAttachmentContext.use("PromptAttachmentProgress");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getItemProgressProps(promptAttachment.attachment?.id), attrs),
        class: [attrs.class],
      });
    };
  },
});

/** Why the upload failed (its `error`, else "Upload failed"): the item's description. */
export const PromptAttachmentError = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentError",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentError");
    const promptAttachment = PromptAttachmentContext.use("PromptAttachmentError");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getItemErrorProps(promptAttachment.attachment?.id), attrs),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getErrorText(promptAttachment.attachment?.id),
      );
    };
  },
});

/** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
export const PromptAttachmentRetry = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentRetry",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentRetry");
    const promptAttachment = PromptAttachmentContext.use("PromptAttachmentRetry");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getItemRetryProps(promptAttachment.attachment?.id), attrs),
          ...diagnosed({ name: "PromptAttachmentRetry", visible: "PromptAttachmentRetry" }),
          class: [attrs.class],
        },
        slots.default?.() ?? glyph("retry"),
      );
    };
  },
});

/**
 * "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else
 * Attach.
 */
export const PromptAttachmentRemove = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentRemove",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentRemove");
    const promptAttachment = PromptAttachmentContext.use("PromptAttachmentRemove");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getItemRemoveProps(promptAttachment.attachment?.id), attrs),
          ...diagnosed({ name: "PromptAttachmentRemove", visible: "PromptAttachmentRemove" }),
          class: [attrs.class],
        },
        slots.default?.() ?? glyph("remove"),
      );
    };
  },
});

/** What the prompt shows while files are dragged over it; hidden from assistive technology. */
export const PromptAttachmentsDropOverlay = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentsDropOverlay",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentsDropOverlay");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getDropOverlayProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getDropText(),
      );
    };
  },
});

/** Why the latest files were turned away, as text (they were also announced); nothing otherwise. */
export const PromptAttachmentsRejections = /* @__PURE__ */ defineComponent({
  name: "WuiPromptAttachmentsRejections",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = PromptAttachmentsContext.use("PromptAttachmentsRejections");
    return () => {
      const controller = root.read();
      if (controller.getRejectionMessages()?.length === 0) return null;
      return h(
        "div",
        { ...partProps(controller.getRejectionsProps(), attrs), class: [attrs.class] },
        controller
          .getRejectionMessages()
          .map((message) => h(Fragment, { key: message }, [h("p", null, message)])),
      );
    };
  },
});
