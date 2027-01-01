// Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 35acfcccbc3d6bad
"use client";
import type { FileRejection } from "@weiui/core";
import type {
  PromptAttachment as CorePromptAttachment,
  PromptAttachmentsController,
} from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { usePromptAttachments } from "../../../ai/headless/prompt/PromptAttachments/use-prompt-attachments";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { useFollowing } from "../../../headless/hooks/use-page";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";
import { Slot } from "../../../headless/utils/slot";

/** What PromptAttachments gives its parts: a new object each render, so that each reads the controller afresh. */
export const PromptAttachmentsContext = /* @__PURE__ */ createContext<{
  readonly controller: PromptAttachmentsController;
} | null>(null);

/** What PromptAttachment gives the parts inside it. */
const PromptAttachmentContext = /* @__PURE__ */ createContext<{
  readonly attachment: CorePromptAttachment;
} | null>(null);

/**
 * Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no
 * element of its own.
 */
export interface PromptAttachmentsProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
  accept?: string;
  /** The largest a file may be, in bytes. */
  maxSize?: number;
  /** The most files the prompt may hold. */
  maxFiles?: number;
  /** Several files at once; without, the prompt holds one. */
  multiple?: boolean;
  disabled?: boolean;
  /**
   * The owner's attachments, while it holds one: shown as given, and changes are only reported.
   * With `onAttachmentsChange`, the owner holds it.
   */
  attachments?: readonly CorePromptAttachment[];
  /** The attachments at first, while it holds its own state. */
  defaultAttachments?: readonly CorePromptAttachment[];
  /** Called with the attachments an interaction asks for. */
  onAttachmentsChange?: (attachments: readonly CorePromptAttachment[]) => void;
  /** The attachments just added, `pending`: the owner starts their uploads. */
  onFilesAccepted?: (added: readonly CorePromptAttachment[]) => void;
  /** A file turned away, with the reason and what was said about it. */
  onReject?: (rejection: FileRejection) => void;
  /** Retry was pressed for a failed upload. */
  onRetry?: (id: string) => void;
  /** Attachment picker, list, drop overlay and rejection parts. */
  children?: ReactNode;
}

/**
 * Place it around a PromptInput, with the attachments' parts inside the prompt. It renders no
 * element of its own.
 */
export const PromptAttachments = /* @__PURE__ */ Object.assign(
  function PromptAttachments({
    accept,
    maxSize,
    maxFiles,
    multiple = true,
    disabled = false,
    attachments,
    defaultAttachments,
    onAttachmentsChange,
    onFilesAccepted,
    onReject,
    onRetry,
    children,
    ...rest
  }: PromptAttachmentsProps) {
    const controller = usePromptAttachments({
      id: rest.id,
      accept,
      maxSize,
      maxFiles,
      multiple,
      disabled,
      attachments,
      defaultAttachments,
      onAttachmentsChange,
      onFilesAccepted:
        onFilesAccepted !== undefined
          ? (added: readonly CorePromptAttachment[]) => onFilesAccepted?.(added)
          : undefined,
      onReject:
        onReject !== undefined ? (rejection: FileRejection) => onReject?.(rejection) : undefined,
      onRetry: onRetry !== undefined ? (id: string) => onRetry?.(id) : undefined,
    });
    const effect0 = attachments;
    const effect0Arg0 = attachments;
    useFollowing(effect0, () =>
      effect0Arg0 != null ? controller.syncAttachments(effect0Arg0) : undefined,
    );
    return (
      <PromptAttachmentsContext.Provider value={{ controller }}>
        {children}
      </PromptAttachmentsContext.Provider>
    );
  },
  { displayName: "PromptAttachments" },
);

/** The "Attach files" button, and the file picker's hidden input beside it. */
export interface PromptAttachmentsPickProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom attachment picker-button content. */
  children?: ReactNode;
}

/** The "Attach files" button, and the file picker's hidden input beside it. */
export const PromptAttachmentsPick = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PromptAttachmentsPickProps>(
    function PromptAttachmentsPick({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentsPick",
      );
      const controller = root.controller;
      const pickRef = useRef<HTMLButtonElement>(null);
      const setRef = useMemo(() => mergeRefs<HTMLButtonElement>(ref, pickRef), [ref]);
      const nameRef = useAccessibleNameRef<HTMLButtonElement>(
        "PromptAttachmentsPick",
        false,
        setRef,
      );
      return (
        <>
          <button
            ref={nameRef}
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPickProps(), rest)}
            className={className}
          >
            {children ?? (
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
                focusable="false"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10 17.4a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />
              </svg>
            )}
          </button>
          <input
            {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps())}
            className={className}
          />
        </>
      );
    },
  ),
  { displayName: "PromptAttachmentsPick" },
);

/** The attachments, a named list; nothing while there are none. */
export interface PromptAttachmentsListProps
  extends Omit<ComponentPropsWithoutRef<"ul">, "children"> {
  /** Custom attachment list replacing the default generated list. */
  children?: ReactNode;
}

/** The attachments, a named list; nothing while there are none. */
export const PromptAttachmentsList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLUListElement, PromptAttachmentsListProps>(
    function PromptAttachmentsList({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentsList",
      );
      const controller = root.controller;
      if (controller.getAttachments()?.length === 0) return null;
      return (
        <ul
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"ul">>(controller.getListProps(), rest)}
          className={className}
        >
          {children ??
            controller.getAttachments().map((attachment) => (
              <Fragment key={attachment.id}>
                <PromptAttachment attachment={attachment} />
              </Fragment>
            ))}
        </ul>
      );
    },
  ),
  { displayName: "PromptAttachmentsList" },
);

/**
 * One attachment, described by its error once it fails. By default: its name, its progress while
 * uploading, its error and Retry when it failed, and Remove.
 */
export interface PromptAttachmentProps
  extends Omit<ComponentPropsWithoutRef<"li">, "attachment" | "children"> {
  attachment: CorePromptAttachment;
  /**
   * One attachment, described by its error once it fails. By default: its name, its progress while
   * uploading, its error and Retry when it failed, and Remove.
   */
  children?: ReactNode;
}

/**
 * One attachment, described by its error once it fails. By default: its name, its progress while
 * uploading, its error and Retry when it failed, and Remove.
 */
export const PromptAttachment = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, PromptAttachmentProps>(function PromptAttachment(
    { attachment, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(PromptAttachmentsContext),
      "PromptAttachments",
      "PromptAttachment",
    );
    const controller = root.controller;
    return (
      <PromptAttachmentContext.Provider value={{ attachment }}>
        <li
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"li">>(
            controller.getItemProps(attachment?.id),
            rest,
          )}
          className={className}
        >
          {children ?? (
            <>
              <PromptAttachmentName />
              {attachment?.status === "uploading" ? <PromptAttachmentProgress /> : null}
              {attachment?.status === "error" ? (
                <>
                  <PromptAttachmentError />
                  <PromptAttachmentRetry />
                </>
              ) : null}
              <PromptAttachmentRemove />
            </>
          )}
        </li>
      </PromptAttachmentContext.Provider>
    );
  }),
  { displayName: "PromptAttachment" },
);

/** The file's name: what the progress bar is named by. */
export interface PromptAttachmentNameProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The file's name: what the progress bar is named by. */
  children?: ReactNode;
}

/** The file's name: what the progress bar is named by. */
export const PromptAttachmentName = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, PromptAttachmentNameProps>(
    function PromptAttachmentName({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentName",
      );
      const controller = root.controller;
      const promptAttachment = requireRoot(
        useContext(PromptAttachmentContext),
        "PromptAttachment",
        "PromptAttachmentName",
      );
      return (
        <span
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"span">>(
            controller.getItemNameProps(promptAttachment.attachment?.id),
            rest,
          )}
          className={className}
        >
          {children ?? promptAttachment.attachment?.name}
        </span>
      );
    },
  ),
  { displayName: "PromptAttachmentName" },
);

/** The upload's progress bar, read as "Uploading {name}, {percent}%". */
export interface PromptAttachmentProgressProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** The upload's progress bar, read as "Uploading {name}, {percent}%". */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The upload's progress bar, read as "Uploading {name}, {percent}%". */
export const PromptAttachmentProgress = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptAttachmentProgressProps>(
    function PromptAttachmentProgress({ asChild = false, children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentProgress",
      );
      const controller = root.controller;
      const promptAttachment = requireRoot(
        useContext(PromptAttachmentContext),
        "PromptAttachment",
        "PromptAttachmentProgress",
      );
      const elementProps = {
        ...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getItemProgressProps(promptAttachment.attachment?.id),
          rest,
        ),
        className,
      } as const;
      return asChild ? (
        <Slot ref={ref} {...elementProps}>
          {children}
        </Slot>
      ) : (
        <div ref={ref} {...elementProps}>
          {children}
        </div>
      );
    },
  ),
  { displayName: "PromptAttachmentProgress" },
);

/** Why the upload failed (its `error`, else "Upload failed"): the item's description. */
export interface PromptAttachmentErrorProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Why the upload failed (its `error`, else "Upload failed"): the item's description. */
  children?: ReactNode;
}

/** Why the upload failed (its `error`, else "Upload failed"): the item's description. */
export const PromptAttachmentError = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptAttachmentErrorProps>(
    function PromptAttachmentError({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentError",
      );
      const controller = root.controller;
      const promptAttachment = requireRoot(
        useContext(PromptAttachmentContext),
        "PromptAttachment",
        "PromptAttachmentError",
      );
      return (
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(
            controller.getItemErrorProps(promptAttachment.attachment?.id),
            rest,
          )}
          className={className}
        >
          {children ?? controller.getErrorText(promptAttachment.attachment?.id)}
        </div>
      );
    },
  ),
  { displayName: "PromptAttachmentError" },
);

/** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
export interface PromptAttachmentRetryProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
  children?: ReactNode;
}

/** "Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove. */
export const PromptAttachmentRetry = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PromptAttachmentRetryProps>(
    function PromptAttachmentRetry({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentRetry",
      );
      const controller = root.controller;
      const promptAttachment = requireRoot(
        useContext(PromptAttachmentContext),
        "PromptAttachment",
        "PromptAttachmentRetry",
      );
      const nameRef = useAccessibleNameRef<HTMLButtonElement>("PromptAttachmentRetry", false, ref);
      return (
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(
            controller.getItemRetryProps(promptAttachment.attachment?.id),
            rest,
          )}
          className={className}
        >
          {children ?? (
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
              <path d="M3 21v-5h5" />
            </svg>
          )}
        </button>
      );
    },
  ),
  { displayName: "PromptAttachmentRetry" },
);

/**
 * "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else
 * Attach.
 */
export interface PromptAttachmentRemoveProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /**
   * "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else
   * Attach.
   */
  children?: ReactNode;
}

/**
 * "Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else
 * Attach.
 */
export const PromptAttachmentRemove = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PromptAttachmentRemoveProps>(
    function PromptAttachmentRemove({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentRemove",
      );
      const controller = root.controller;
      const promptAttachment = requireRoot(
        useContext(PromptAttachmentContext),
        "PromptAttachment",
        "PromptAttachmentRemove",
      );
      const nameRef = useAccessibleNameRef<HTMLButtonElement>("PromptAttachmentRemove", false, ref);
      return (
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(
            controller.getItemRemoveProps(promptAttachment.attachment?.id),
            rest,
          )}
          className={className}
        >
          {children ?? (
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          )}
        </button>
      );
    },
  ),
  { displayName: "PromptAttachmentRemove" },
);

/** What the prompt shows while files are dragged over it; hidden from assistive technology. */
export interface PromptAttachmentsDropOverlayProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom drop instruction; defaults to the controller's localized text. */
  children?: ReactNode;
}

/** What the prompt shows while files are dragged over it; hidden from assistive technology. */
export const PromptAttachmentsDropOverlay = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptAttachmentsDropOverlayProps>(
    function PromptAttachmentsDropOverlay({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentsDropOverlay",
      );
      const controller = root.controller;
      return (
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getDropOverlayProps(), rest)}
          className={className}
        >
          {children ?? controller.getDropText()}
        </div>
      );
    },
  ),
  { displayName: "PromptAttachmentsDropOverlay" },
);

/** Why the latest files were turned away, as text (they were also announced); nothing otherwise. */
export interface PromptAttachmentsRejectionsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** Why the latest files were turned away, as text (they were also announced); nothing otherwise. */
export const PromptAttachmentsRejections = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptAttachmentsRejectionsProps>(
    function PromptAttachmentsRejections({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(PromptAttachmentsContext),
        "PromptAttachments",
        "PromptAttachmentsRejections",
      );
      const controller = root.controller;
      if (controller.getRejectionMessages()?.length === 0) return null;
      return (
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRejectionsProps(), rest)}
          className={className}
        >
          {controller.getRejectionMessages().map((message) => (
            <Fragment key={message}>
              <p>{message}</p>
            </Fragment>
          ))}
        </div>
      );
    },
  ),
  { displayName: "PromptAttachmentsRejections" },
);
