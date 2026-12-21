"use client";
import { partSelector } from "@weiui/core";
import type { ConfirmationController, ConfirmationStatus } from "@weiui/core/ai";
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useFocusTrap } from "../../../../headless/hooks/use-focus-trap";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { useIsomorphicLayoutEffect } from "../shared";
import { type UseConfirmationOptions, useConfirmation } from "./use-confirmation";

const part = (name: string) => partSelector("confirmation", name);

/**
 * What the confirmation does on the page: it says "Approval needed" once mounted, focuses the safe
 * choice when it should, keeps Tab inside a dialog, and moves focus to the result when the
 * decision removes the button that had it.
 */
function useConfirmationPage(
  controller: ConfirmationController,
  rootRef: RefObject<HTMLDivElement | null>,
  status: ConfirmationStatus,
): void {
  // Once, on mount: say it, and take focus only when asked to (a dialog always is).
  useEffect(() => {
    controller.appear();
    if (!controller.shouldFocusOnAppear()) return;
    const root = rootRef.current;
    root?.querySelector<HTMLElement>(part(controller.getInitialFocus()))?.focus();
  }, [controller, rootRef]);

  useIsomorphicLayoutEffect(() => {
    if (controller.syncStatus(status) !== "result") return;
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    // Only when focus was lost with its button, never taken from somewhere the user went.
    if (active != null && active !== root?.ownerDocument.body && !root?.contains(active)) return;
    root?.querySelector<HTMLElement>(part("result"))?.focus();
  }, [controller, status]);

  useFocusTrap(rootRef, controller.isDialog());
}

interface ConfirmationContextValue {
  controller: ConfirmationController;
  title: string;
  description: string | undefined;
}

const ConfirmationContext = createContext<ConfirmationContextValue | null>(null);

function useConfirmationContext(part: string): ConfirmationContextValue {
  return requireRoot(useContext(ConfirmationContext), "Confirmation", part);
}

export interface ConfirmationProps
  extends UseConfirmationOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  children?: ReactNode;
}

/**
 * An action the agent may take only with the user's approval: a `region` (an `alertdialog` with
 * `presentation="dialog"`) named by its title. Deny comes first and takes first focus; nothing
 * times out; Approve waits while the arguments stream.
 */
export function Confirmation({
  id,
  title,
  description,
  destructive,
  status,
  streaming,
  onApprove,
  onDeny,
  onEdit,
  approveLabel,
  denyLabel,
  editLabel,
  presentation,
  focusOnAppear,
  initialFocus,
  announce,
  children,
  ...props
}: ConfirmationProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const controller = useConfirmation({
    id,
    title,
    description,
    destructive,
    status,
    streaming,
    onApprove,
    onDeny,
    onEdit,
    approveLabel,
    denyLabel,
    editLabel,
    presentation,
    focusOnAppear,
    initialFocus,
    announce,
  });
  useConfirmationPage(controller, rootRef, status);
  return (
    <ConfirmationContext.Provider value={{ controller, title, description }}>
      <div ref={rootRef} {...domProps(controller.getRootProps(), props)}>
        {children}
      </div>
    </ConfirmationContext.Provider>
  );
}

export interface ConfirmationTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** The heading's level. @default 3 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** @default the confirmation's `title` */
  children?: ReactNode;
}

export function ConfirmationTitle({
  headingLevel = 3,
  children,
  ...props
}: ConfirmationTitleProps) {
  const { controller, title } = useConfirmationContext("ConfirmationTitle");
  const Heading = `h${headingLevel}` as const;
  return <Heading {...domProps(controller.getTitleProps(), props)}>{children ?? title}</Heading>;
}

export interface ConfirmationDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  /** @default the confirmation's `description` */
  children?: ReactNode;
}

/** The description, then — for a destructive action — "This can't be undone." Both describe the root. */
export function ConfirmationDescription({ children, ...props }: ConfirmationDescriptionProps) {
  const { controller, description } = useConfirmationContext("ConfirmationDescription");
  const warning = controller.getWarningProps();
  return (
    <>
      {(children ?? description) === undefined ? null : (
        <p {...domProps(controller.getDescriptionProps(), props)}>{children ?? description}</p>
      )}
      {warning.attributes?.hidden ? null : (
        <p {...domProps(warning)}>{controller.getWarningText()}</p>
      )}
    </>
  );
}

export interface ConfirmationDetailsProps extends HTMLAttributes<HTMLDivElement> {
  /** The arguments, a diff, an "always allow" checkbox: the consumer's. */
  children?: ReactNode;
}

export function ConfirmationDetails({ children, ...props }: ConfirmationDetailsProps) {
  const { controller } = useConfirmationContext("ConfirmationDetails");
  return <div {...domProps(controller.getDetailsProps(), props)}>{children}</div>;
}

export interface ConfirmationActionsProps extends HTMLAttributes<HTMLDivElement> {
  /** @default Deny, Edit (with `onEdit`), Approve — in that order */
  children?: ReactNode;
}

/** The buttons, while the choice is pending; gone once it is made. */
export function ConfirmationActions({ children, ...props }: ConfirmationActionsProps) {
  const { controller } = useConfirmationContext("ConfirmationActions");
  const actions = controller.getActionsProps();
  if (actions.attributes?.hidden) return null;
  return (
    <div {...domProps(actions, props)}>
      {children ?? (
        <>
          <ConfirmationDeny />
          {controller.canEdit() ? <ConfirmationEdit /> : null}
          <ConfirmationApprove />
        </>
      )}
    </div>
  );
}

export interface ConfirmationButtonProps extends HTMLAttributes<HTMLButtonElement> {
  /** @default the label the confirmation was given, else "Deny" / "Edit" / "Approve" */
  children?: ReactNode;
}

/** The safe choice: first in order, first to take focus. */
export function ConfirmationDeny({ children, ...props }: ConfirmationButtonProps) {
  const { controller } = useConfirmationContext("ConfirmationDeny");
  if (!controller.isPending()) return null;
  return (
    <button {...domProps(controller.getDenyProps(), props)}>
      {children ?? controller.getLabels().deny}
    </button>
  );
}

export function ConfirmationEdit({ children, ...props }: ConfirmationButtonProps) {
  const { controller } = useConfirmationContext("ConfirmationEdit");
  if (!controller.isPending() || !controller.canEdit()) return null;
  return (
    <button {...domProps(controller.getEditProps(), props)}>
      {children ?? controller.getLabels().edit}
    </button>
  );
}

/** Approves: last in order; a danger button when destructive; inert while the arguments stream. */
export function ConfirmationApprove({ children, ...props }: ConfirmationButtonProps) {
  const { controller } = useConfirmationContext("ConfirmationApprove");
  if (!controller.isPending()) return null;
  return (
    <button {...domProps(controller.getApproveProps(), props)}>
      {children ?? controller.getLabels().approve}
    </button>
  );
}

export interface ConfirmationEditorProps extends HTMLAttributes<HTMLDivElement> {
  /** The consumer's editor, shown once Edit was chosen. */
  children?: ReactNode;
}

export function ConfirmationEditor({ children, ...props }: ConfirmationEditorProps) {
  const { controller } = useConfirmationContext("ConfirmationEditor");
  const editor = controller.getEditorProps();
  if (editor.attributes?.hidden) return null;
  return <div {...domProps(editor, props)}>{children}</div>;
}

export interface ConfirmationResultProps extends HTMLAttributes<HTMLParagraphElement> {
  /** @default "Approved", "Denied" or "Edited" */
  children?: ReactNode;
}

/** The decision, once made; focus moves here when it was on a button that went. */
export function ConfirmationResult({ children, ...props }: ConfirmationResultProps) {
  const { controller } = useConfirmationContext("ConfirmationResult");
  const result = controller.getResultProps();
  if (result.attributes?.hidden) return null;
  return <p {...domProps(result, props)}>{children ?? controller.getResultText()}</p>;
}
