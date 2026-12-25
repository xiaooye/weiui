// Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 21f00b6a0c51d92a
"use client";
import { focusPart } from "@weiui/core";
import type { ConfirmationController, ConfirmationStatus } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useConfirmation } from "../../../ai/headless/activity/Confirmation/use-confirmation";
import { useAccessibleNameRef, useOverlayNameRef } from "../../../headless/hooks/use-diagnostics";
import { useFocusTrap } from "../../../headless/hooks/use-focus-trap";
import { useFollowing } from "../../../headless/hooks/use-page";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { mergeRefs } from "../../../headless/utils/merge-refs";
import { Slot } from "../../../headless/utils/slot";

/** What Confirmation gives its parts: a new object each render, so that each reads the controller afresh. */
const ConfirmationContext = /* @__PURE__ */ createContext<{
  readonly controller: ConfirmationController;
  readonly title: string;
  readonly description: string | undefined;
} | null>(null);

export interface ConfirmationProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "announce"
    | "approveLabel"
    | "children"
    | "denyLabel"
    | "description"
    | "destructive"
    | "details"
    | "editLabel"
    | "focusOnAppear"
    | "initialFocus"
    | "onApprove"
    | "onDeny"
    | "onEdit"
    | "presentation"
    | "status"
    | "streaming"
    | "title"
    | "variant"
  > {
  title: string;
  description?: string;
  /** Whether the action cannot be undone: a warning, a danger Approve, Deny always first. */
  destructive?: boolean;
  /** The owner's: the choice once it has acted on it. */
  status: ConfirmationStatus;
  /**
   * Whether the action's arguments are still arriving. Approve does nothing until they are
   * complete: no one approves what they have not seen whole.
   */
  streaming?: boolean;
  approveLabel?: string;
  denyLabel?: string;
  editLabel?: string;
  presentation?: "inline" | "dialog";
  /** Whether focus moves to it when it appears; a dialog always takes it. */
  focusOnAppear?: boolean;
  /** The button focus goes to. "approve" is ignored on a destructive confirmation. */
  initialFocus?: "deny" | "approve";
  /** Whether it says "Approval needed: …" and the decision. */
  announce?: boolean;
  /**
   * `framed`: a card of its own, its edge in the color of a warning. `bare`: no edge, ground or
   * padding, where what holds it has them; a dialog is framed always.
   */
  variant?: "framed" | "bare";
  /** Handles the approve event. */
  onApprove?: () => void;
  /** Handles the deny event. */
  onDeny?: () => void;
  /** Without it there is no Edit button. */
  onEdit?: () => void;
  /** The content of its `details` slot. */
  details?: ReactNode;
  /** Custom confirmation composition replacing the default title, description and actions. */
  children?: ReactNode;
}

export const Confirmation = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ConfirmationProps>(function Confirmation(
    {
      title,
      description,
      destructive = false,
      status,
      streaming = false,
      approveLabel,
      denyLabel,
      editLabel,
      presentation = "inline",
      focusOnAppear = false,
      initialFocus = "deny",
      announce = true,
      variant = "framed",
      onApprove,
      onDeny,
      onEdit,
      details,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const rootRef = useRef<HTMLDivElement>(null);
    const controller = useConfirmation({
      id: rest.id,
      title,
      description,
      destructive,
      status,
      streaming,
      onApprove: () => onApprove?.(),
      onDeny: () => onDeny?.(),
      onEdit: onEdit !== undefined ? () => onEdit?.() : undefined,
      approveLabel,
      denyLabel,
      editLabel,
      presentation,
      focusOnAppear,
      initialFocus,
      announce,
    });
    useFocusTrap(rootRef, controller.isDialog());
    useEffect(() => {
      controller.appear();
      controller.shouldFocusOnAppear()
        ? focusPart(rootRef.current, "confirmation", controller.getInitialFocus())
        : undefined;
    }, [controller]);
    const effect1 = status;
    const effect1Arg0 = status;
    useFollowing(effect1, () =>
      controller.syncStatus(effect1Arg0) === "result"
        ? focusPart(rootRef.current, "confirmation", "result")
        : undefined,
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, rootRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>(
      "Confirmation",
      "ConfirmationTitle",
      setRef,
    );
    return (
      <ConfirmationContext.Provider value={{ controller, title: title, description: description }}>
        <div
          ref={overlayNameRef}
          {...domProps<
            ComponentPropsWithoutRef<"div"> & Record<`data-${string}`, string | number | undefined>
          >(controller.getRootProps(), {
            ...rest,
            "data-variant": variant === "bare" ? "bare" : undefined,
          })}
          className={className}
        >
          {children ?? (
            <>
              <ConfirmationTitle />
              <ConfirmationDescription />
              {details != null ? <ConfirmationDetails>{details}</ConfirmationDetails> : null}
              <ConfirmationActions />
              <ConfirmationResult />
            </>
          )}
        </div>
      </ConfirmationContext.Provider>
    );
  }),
  { displayName: "Confirmation" },
);

/** The title: the confirmation's `title`, unless its content replaces it. */
export interface ConfirmationTitleProps
  extends Omit<ComponentPropsWithoutRef<"h2">, "children" | "headingLevel"> {
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Custom confirmation heading; defaults to the title prop. */
  children?: ReactNode;
}

/** The title: the confirmation's `title`, unless its content replaces it. */
export const ConfirmationTitle = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, ConfirmationTitleProps>(function ConfirmationTitle(
    { headingLevel = 3, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ConfirmationContext), "Confirmation", "ConfirmationTitle");
    const controller = root.controller;
    const Tag = `h${headingLevel}` as const;
    return (
      <Tag
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTitleProps(), rest)}
        className={className}
      >
        {children ?? root.title}
      </Tag>
    );
  }),
  { displayName: "ConfirmationTitle" },
);

/**
 * The description (the confirmation's `description`, unless its content replaces it), then — for
 * a destructive action — "This can't be undone." Both describe the root.
 */
export interface ConfirmationDescriptionProps
  extends Omit<ComponentPropsWithoutRef<"p">, "children"> {
  /** Custom explanation; defaults to the description prop. */
  children?: ReactNode;
}

/**
 * The description (the confirmation's `description`, unless its content replaces it), then — for
 * a destructive action — "This can't be undone." Both describe the root.
 */
export const ConfirmationDescription = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, ConfirmationDescriptionProps>(
    function ConfirmationDescription({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(ConfirmationContext),
        "Confirmation",
        "ConfirmationDescription",
      );
      const controller = root.controller;
      const descriptionRef = useRef<HTMLParagraphElement>(null);
      const setRef = useMemo(() => mergeRefs<HTMLParagraphElement>(ref, descriptionRef), [ref]);
      return (
        <>
          {children != null || root.description != null ? (
            <p
              ref={setRef}
              {...domProps<ComponentPropsWithoutRef<"p">>(controller.getDescriptionProps(), rest)}
              className={className}
            >
              {children ?? root.description}
            </p>
          ) : null}
          {!controller.getWarningProps()?.attributes?.hidden ? (
            <p
              {...domProps<ComponentPropsWithoutRef<"p">>(controller.getWarningProps())}
              className={className}
            >
              {controller.getWarningText()}
            </p>
          ) : null}
        </>
      );
    },
  ),
  { displayName: "ConfirmationDescription" },
);

/** What the action would do: its arguments, a diff, an "always allow" checkbox. */
export interface ConfirmationDetailsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Additional details about the proposed action. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** What the action would do: its arguments, a diff, an "always allow" checkbox. */
export const ConfirmationDetails = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ConfirmationDetailsProps>(function ConfirmationDetails(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(ConfirmationContext),
      "Confirmation",
      "ConfirmationDetails",
    );
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getDetailsProps(), rest),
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
  }),
  { displayName: "ConfirmationDetails" },
);

/**
 * The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while
 * the choice is pending; gone once it is made.
 */
export interface ConfirmationActionsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Custom action controls replacing the default confirmation buttons. */
  children?: ReactNode;
}

/**
 * The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while
 * the choice is pending; gone once it is made.
 */
export const ConfirmationActions = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ConfirmationActionsProps>(function ConfirmationActions(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(ConfirmationContext),
      "Confirmation",
      "ConfirmationActions",
    );
    const controller = root.controller;
    if (controller.getActionsProps()?.attributes?.hidden) return null;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getActionsProps(), rest)}
        className={className}
      >
        {children ?? (
          <>
            <ConfirmationDeny />
            {controller.canEdit() ? <ConfirmationEdit /> : null}
            <ConfirmationApprove />
          </>
        )}
      </div>
    );
  }),
  { displayName: "ConfirmationActions" },
);

/** The safe choice: first in order, first to take focus. */
export interface ConfirmationDenyProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom action-button content; defaults to its configured or localized label. */
  children?: ReactNode;
}

/** The safe choice: first in order, first to take focus. */
export const ConfirmationDeny = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ConfirmationDenyProps>(function ConfirmationDeny(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ConfirmationContext), "Confirmation", "ConfirmationDeny");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("ConfirmationDeny", false, ref);
    if (!controller.isPending()) return null;
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getDenyProps(), rest)}
        className={className}
      >
        {children ?? controller.getLabels()?.deny}
      </button>
    );
  }),
  { displayName: "ConfirmationDeny" },
);

/** Asks to edit, when the owner listens for `edit`. */
export interface ConfirmationEditProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom action-button content; defaults to its configured or localized label. */
  children?: ReactNode;
}

/** Asks to edit, when the owner listens for `edit`. */
export const ConfirmationEdit = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ConfirmationEditProps>(function ConfirmationEdit(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ConfirmationContext), "Confirmation", "ConfirmationEdit");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("ConfirmationEdit", false, ref);
    if (!(controller.isPending() && controller.canEdit())) return null;
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getEditProps(), rest)}
        className={className}
      >
        {children ?? controller.getLabels()?.edit}
      </button>
    );
  }),
  { displayName: "ConfirmationEdit" },
);

/** Approves: last in order; a danger button when destructive; inert while the arguments stream. */
export interface ConfirmationApproveProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** Custom action-button content; defaults to its configured or localized label. */
  children?: ReactNode;
}

/** Approves: last in order; a danger button when destructive; inert while the arguments stream. */
export const ConfirmationApprove = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ConfirmationApproveProps>(
    function ConfirmationApprove({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(ConfirmationContext),
        "Confirmation",
        "ConfirmationApprove",
      );
      const controller = root.controller;
      const nameRef = useAccessibleNameRef<HTMLButtonElement>("ConfirmationApprove", false, ref);
      if (!controller.isPending()) return null;
      return (
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(controller.getApproveProps(), rest)}
          className={className}
        >
          {children ?? controller.getLabels()?.approve}
        </button>
      );
    },
  ),
  { displayName: "ConfirmationApprove" },
);

/** The consumer's editor, shown once Edit was chosen. */
export interface ConfirmationEditorProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Editor content for modifying the proposed action. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The consumer's editor, shown once Edit was chosen. */
export const ConfirmationEditor = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ConfirmationEditorProps>(function ConfirmationEditor(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ConfirmationContext), "Confirmation", "ConfirmationEditor");
    const controller = root.controller;
    if (controller.getEditorProps()?.attributes?.hidden) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getEditorProps(), rest),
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
  }),
  { displayName: "ConfirmationEditor" },
);

/**
 * The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it);
 * focus moves here when it was on a button that went.
 */
export interface ConfirmationResultProps extends Omit<ComponentPropsWithoutRef<"p">, "children"> {
  /** Custom result message; defaults to the controller's result text. */
  children?: ReactNode;
}

/**
 * The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it);
 * focus moves here when it was on a button that went.
 */
export const ConfirmationResult = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, ConfirmationResultProps>(
    function ConfirmationResult({ children, className, ...rest }, ref) {
      const root = requireRoot(
        useContext(ConfirmationContext),
        "Confirmation",
        "ConfirmationResult",
      );
      const controller = root.controller;
      if (controller.getResultProps()?.attributes?.hidden) return null;
      return (
        <p
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"p">>(controller.getResultProps(), rest)}
          className={className}
        >
          {children ?? controller.getResultText()}
        </p>
      );
    },
  ),
  { displayName: "ConfirmationResult" },
);
