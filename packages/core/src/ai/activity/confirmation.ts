/*
 * Confirmation (docs/design/ai-components.md §8.4, D15): an action the agent may take only with
 * the user's approval. A safety surface, so the rules are strict:
 *
 * - the safe choice (Deny) comes first and takes first focus; a destructive confirmation never
 *   focuses Approve first (WUI205);
 * - approving is a deliberate act on the Approve button itself — no shortcut, no Enter elsewhere in
 *   the region, no held-down key that started somewhere else;
 * - Approve does nothing while the arguments still stream (`streaming`), nor twice: after a choice
 *   every button is `aria-disabled` until the owner's `status` moves on;
 * - nothing times out, nothing dismisses itself.
 *
 * Inline it is a `region`; as a dialog (`presentation: "dialog"`) it is the `alertdialog` of a
 * `createDialogController`, whose Escape is Deny.
 */

import { createDialogController } from "../../controllers/dialog";
import {
  baseController,
  type Controller,
  joinIds,
  type Live,
  live,
  prevent,
  updateStore,
} from "../../controllers/shared";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export type ConfirmationStatus = "pending" | "approved" | "denied" | "edited";

export interface ConfirmationState {
  status: ConfirmationStatus;
  /** A choice was made and the owner has not answered yet: every button is `aria-disabled`. */
  resolving: boolean;
  /** Edit was chosen: the editor slot shows. */
  editing: boolean;
}

export interface ConfirmationOptions extends AiControllerOptions {
  id: string;
  /** @remarks Approval request title. */
  title: Live<string>;
  /** @remarks Details of the proposed action. */
  description?: Live<string | undefined>;
  /** Whether the action cannot be undone: a warning, a danger Approve, Deny always first. @default false */
  destructive?: Live<boolean>;
  /** The owner's: the choice once it has acted on it. */
  status: Live<ConfirmationStatus>;
  /**
   * Whether the action's arguments are still arriving. Approve does nothing until they are
   * complete: no one approves what they have not seen whole. @default false
   */
  streaming?: Live<boolean>;
  onApprove: () => void;
  onDeny: () => void;
  /** Without it there is no Edit button. */
  onEdit?: () => void;
  /** @remarks Approve button label.  @default "Approve" */
  approveLabel?: Live<string | undefined>;
  /** @remarks Deny button label.  @default "Deny" */
  denyLabel?: Live<string | undefined>;
  /** @remarks Edit button label.  @default "Edit" */
  editLabel?: Live<string | undefined>;
  /** @remarks Whether the confirmation sits in the conversation or appears in a dialog.  @default "inline" */
  presentation?: Live<"inline" | "dialog">;
  /** Whether focus moves to it when it appears; a dialog always takes it. @default false */
  focusOnAppear?: Live<boolean>;
  /** The button focus goes to. "approve" is ignored on a destructive confirmation. @default "deny" */
  initialFocus?: Live<"deny" | "approve">;
  /** Whether it says "Approval needed: …" and the decision. @default true */
  announce?: Live<boolean>;
}

/** What the binding does after `syncStatus`: move focus to the result. */
export type ConfirmationFocus = "result" | undefined;

export interface ConfirmationController extends Controller<ConfirmationState> {
  /** Approves: only while pending, not resolving, and not streaming. */
  approve(): void;
  /** Denies: only while pending and not resolving. */
  deny(): void;
  /** Asks to edit: only while pending, not resolving, and with `onEdit`. */
  edit(): void;
  /**
   * Tells the controller the owner's status now. Returns `"result"` when the choice is made and
   * focus was on one of its buttons, which are gone: the binding focuses the result.
   */
  syncStatus(status: ConfirmationStatus): ConfirmationFocus;
  /** Says "Approval needed: {title}" when it is pending: the binding calls it once, on mount. */
  appear(): void;
  /** Whether the choice is still to be made (the owner's status, as it is now). */
  isPending(): boolean;
  /** Whether the dialog presentation applies now (only while pending). */
  isDialog(): boolean;
  /** Whether focus moves to it when it appears. */
  shouldFocusOnAppear(): boolean;
  /** The button that takes focus first: Deny, unless asked otherwise and not destructive. */
  getInitialFocus(): "deny" | "approve";
  /** Whether the Edit button exists. */
  canEdit(): boolean;
  /** The labels of the three buttons. */
  getLabels(): { approve: string; deny: string; edit: string };
  /** The warning a destructive confirmation shows: "This can't be undone." */
  getWarningText(): string;
  /** The result's text: "Approved", "Denied" or "Edited"; empty while pending. */
  getResultText(): string;
  getRootProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  getWarningProps(): WeiDOMProps;
  getDetailsProps(): WeiDOMProps;
  getActionsProps(): WeiDOMProps;
  getDenyProps(): WeiDOMProps;
  getEditProps(): WeiDOMProps;
  getApproveProps(): WeiDOMProps;
  getEditorProps(): WeiDOMProps;
  getResultProps(): WeiDOMProps;
}

const COMPONENT = "confirmation";
const BUTTONS = new Set(["deny", "edit", "approve"]);

/** The `data-part` of an event's target, when it is one of this component's buttons. */
function buttonPart(target: unknown): string | undefined {
  const element = target as { getAttribute?: (name: string) => string | null } | null | undefined;
  if (typeof element?.getAttribute !== "function") return undefined;
  if (element.getAttribute("data-wui-component") !== COMPONENT) return undefined;
  const part = element.getAttribute("data-part") ?? undefined;
  return part !== undefined && BUTTONS.has(part) ? part : undefined;
}

export function createConfirmationController(options: ConfirmationOptions): ConfirmationController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const store = createStore<ConfirmationState>({
    status: live(options.status),
    resolving: false,
    editing: false,
  });
  const dialog = createDialogController({
    id: options.id,
    component: COMPONENT,
    // Open for as long as it is pending: Escape asks to close, and that is Deny, the safe way out.
    open: () => true,
    onOpenChange: (open) => {
      if (!open) deny();
    },
  });

  /** Whether focus was on one of the buttons last time it moved. */
  let focusOnButton = false;
  let appeared = false;

  // The owner's status, read as it is now: the parts follow it in the same render that changes it.
  const status = () => live(options.status);
  const pending = () => status() === "pending";
  const streaming = () => live(options.streaming ?? false);
  const destructive = () => live(options.destructive ?? false);
  const resolving = () => store.getState().resolving;
  const isDialog = () => live(options.presentation ?? "inline") === "dialog" && pending();
  const say = (said: string) => {
    if (live(options.announce ?? true)) announceThrough(options.announcer, "Confirmation", said);
  };

  function deny() {
    if (!pending() || resolving()) return;
    updateStore(store, { resolving: true });
    options.onDeny();
  }
  const approve = () => {
    if (!pending() || resolving() || streaming()) return;
    updateStore(store, { resolving: true });
    options.onApprove();
  };
  const edit = () => {
    if (!pending() || resolving() || options.onEdit === undefined) return;
    updateStore(store, { editing: true });
    options.onEdit();
  };

  const initialFocus = (): "deny" | "approve" => {
    if (live(options.initialFocus ?? "deny") !== "approve") return "deny";
    if (destructive()) {
      warnOnce(
        "WUI205",
        describeDiagnostic(
          "A destructive confirmation was asked to focus Approve first, so one stray Enter would approve what cannot be undone; Deny is focused instead",
          'leave `initialFocus` at "deny" for a destructive confirmation',
        ),
      );
      return "deny";
    }
    return streaming() ? "deny" : "approve";
  };

  const button = (part: "deny" | "edit" | "approve", act: () => void) => {
    const blocked = !pending() || resolving() || (part === "approve" && streaming());
    return {
      attributes: {
        ...semanticPart(COMPONENT, part),
        type: "button",
        "aria-disabled": blocked ? true : undefined,
        "data-destructive": part === "approve" && destructive() ? "" : undefined,
        "data-resolving": resolving() ? "" : undefined,
      },
      listeners: {
        click: (event: WeiUIEvent) => {
          prevent(event);
          act();
        },
        keydown: (event: WeiUIEvent) => {
          // A key held down since before this button had focus is not a choice: its repeats would
          // otherwise click whatever focus lands on.
          if ((event.key === "Enter" || event.key === " ") && repeated(event)) prevent(event);
        },
      },
    };
  };

  return {
    ...baseController(store),
    approve,
    deny,
    edit,
    syncStatus(next) {
      const previous = store.getState().status;
      if (previous === next) {
        // The owner kept its status: a choice it turned down leaves the buttons usable again.
        if (resolving() && next === "pending") updateStore(store, { resolving: false });
        return undefined;
      }
      updateStore(store, {
        status: next,
        resolving: false,
        editing: next === "pending" ? store.getState().editing : false,
      });
      if (next === "pending") {
        say(text("confirmation.announce", { title: live(options.title) }));
        return undefined;
      }
      say(text(`confirmation.${next}`));
      if (previous !== "pending") return undefined;
      const move = focusOnButton;
      focusOnButton = false;
      return move ? "result" : undefined;
    },
    appear() {
      // Once, though a mount effect runs twice or the element is moved.
      if (appeared) return;
      appeared = true;
      if (pending()) say(text("confirmation.announce", { title: live(options.title) }));
    },
    isPending: pending,
    isDialog,
    shouldFocusOnAppear: () => isDialog() || live(options.focusOnAppear ?? false),
    getInitialFocus: initialFocus,
    canEdit: () => options.onEdit !== undefined,
    getLabels: () => ({
      approve: live(options.approveLabel) ?? text("confirmation.approve"),
      deny: live(options.denyLabel) ?? text("confirmation.deny"),
      edit: live(options.editLabel) ?? text("confirmation.edit"),
    }),
    getWarningText: () => text("confirmation.irreversible"),
    getResultText: () => {
      const decided = status();
      return decided === "pending" ? "" : text(`confirmation.${decided}`);
    },
    getRootProps() {
      const inDialog = isDialog();
      const content = inDialog ? dialog.getContentProps() : {};
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root", { state: status() }),
          id: ids.root,
          role: inDialog ? "alertdialog" : "region",
          "aria-modal": inDialog ? true : undefined,
          "aria-labelledby": ids.part("title"),
          "aria-describedby": joinIds(
            live(options.description) === undefined ? undefined : ids.part("description"),
            destructive() ? ids.part("warning") : undefined,
          ),
          "data-destructive": destructive() ? "" : undefined,
          "data-resolving": resolving() ? "" : undefined,
          "data-streaming": streaming() ? "" : undefined,
          "data-presentation": inDialog ? "dialog" : "inline",
        },
        listeners: {
          ...content.listeners,
          focusin: (event) => {
            focusOnButton = buttonPart(event.target) !== undefined;
          },
          focusout: (event) => {
            // Focus that leaves for nowhere — its button was removed — still counts as on it.
            const next = (event as WeiUIEvent & { relatedTarget?: unknown }).relatedTarget;
            if (next !== null && next !== undefined) focusOnButton = buttonPart(next) !== undefined;
          },
        },
      };
    },
    getTitleProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "title"), id: ids.part("title") },
    }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "description"), id: ids.part("description") },
    }),
    getWarningProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "warning"),
        id: ids.part("warning"),
        hidden: !destructive(),
      },
    }),
    getDetailsProps: () => ({ attributes: semanticPart(COMPONENT, "details") }),
    getActionsProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "actions"), hidden: !pending() },
    }),
    getDenyProps: () => button("deny", deny),
    getEditProps: () => button("edit", edit),
    getApproveProps: () => button("approve", approve),
    getEditorProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "editor"),
        hidden: !(pending() && store.getState().editing),
      },
    }),
    getResultProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "result", { state: status() }),
        id: ids.part("result"),
        tabindex: -1,
        hidden: pending(),
      },
    }),
  };
}

function repeated(event: WeiUIEvent): boolean {
  return (event as WeiUIEvent & { repeat?: unknown }).repeat === true;
}
