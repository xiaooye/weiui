/*
 * An action the agent may take only with the user's approval: a region (an alertdialog with
 * `presentation` "dialog") named by its title. Deny comes first and takes first focus; nothing
 * times out; Approve waits while the arguments stream. It says "Approval needed" once on the page,
 * focuses the safe choice when it should, keeps Tab inside a dialog, and moves focus to the result
 * when the decision removes the button that had it. Without content it renders its whole anatomy:
 * title, description and warning, details, Deny · Edit · Approve, the result.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  from,
  get,
  ifElse,
  list,
  listens,
  type Node,
  none,
  not,
  omit,
  or,
  type PartSpec,
  prop,
  rootProp,
  slot,
  slotted,
  text,
  use,
  when,
} from "../../format";

const hidden = (method: string) => get(get(call(method), "attributes"), "hidden");

/** A choice's button, while the choice is pending: its label, unless its content replaces it. */
const button = (part: "deny" | "edit" | "approve", description: string): PartSpec => ({
  description,
  childrenDescription:
    "Custom action-button content; defaults to its configured or localized label.",
  tag: "button",
  part,
  when: part === "edit" ? and(call("isPending"), call("canEdit")) : call("isPending"),
  children: [slot({ fallback: [text(get(call("getLabels"), part))] })],
});

const anatomy: Node[] = [
  use("ConfirmationTitle"),
  use("ConfirmationDescription"),
  when(slotted("details"), [use("ConfirmationDetails", { children: [slot({ name: "details" })] })]),
  use("ConfirmationActions"),
  use("ConfirmationResult"),
];

export const confirmation = blueprint({
  name: "Confirmation",
  controller: "Confirmation",
  entry: "ai",
  options: {
    title: asProp({ required: true, hostName: "confirmation-title" }),
    description: asProp(),
    destructive: asProp(),
    status: asProp({ required: true }),
    streaming: asProp(),
    onApprove: from(emit("approve")),
    onDeny: from(emit("deny")),
    onEdit: from(ifElse(listens("edit"), emit("edit"), none)),
    approveLabel: asProp({ optional: true }),
    denyLabel: asProp({ optional: true }),
    editLabel: asProp({ optional: true }),
    presentation: asProp(),
    focusOnAppear: asProp(),
    initialFocus: asProp(),
    announce: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    Confirmation: {
      childrenDescription:
        "Custom confirmation composition replacing the default title, description and actions.",
      tag: "div",
      part: "root",
      ref: "root",
      props: {
        variant: {
          type: { oneOf: ["framed", "bare"] },
          default: "framed",
          description:
            "`framed`: a card of its own, its edge in the color of a warning. `bare`: no edge, ground or padding, where what holds it has them; a dialog is framed always.",
        },
      },
      attrs: { "data-variant": ifElse(eq(prop("variant"), "bare"), "bare", none) },
      events: ["approve", "deny", "edit"],
      focus: { trap: call("isDialog") },
      effects: [
        // Once on the page: say it, and take focus only when asked to (a dialog always is).
        {
          run: list(
            call("appear"),
            ifElse(
              call("shouldFocusOnAppear"),
              core("focusPart", element("root"), "confirmation", call("getInitialFocus")),
              none,
            ),
          ),
        },
        // The owner's status, told to Core after each render that changes it: once the choice is
        // made, focus that went with its button goes to the result.
        {
          follows: prop("status"),
          run: ifElse(
            eq(call("syncStatus", prop("status")), "result"),
            core("focusPart", element("root"), "confirmation", "result"),
            none,
          ),
        },
      ],
      children: [slot({ fallback: anatomy })],
    },
    ConfirmationTitle: {
      childrenDescription: "Custom confirmation heading; defaults to the title prop.",
      description: "The title: the confirmation's `title`, unless its content replaces it.",
      tag: "h{headingLevel}",
      part: "title",
      props: {
        headingLevel: {
          type: { oneOf: [2, 3, 4, 5, 6] },
          default: 3,
          description: "The heading's level.",
        },
      },
      children: [slot({ fallback: [text(rootProp("title"))] })],
    },
    ConfirmationDescription: {
      childrenDescription: "Custom explanation; defaults to the description prop.",
      description:
        "The description (the confirmation's `description`, unless its content replaces it), then — for a destructive action — \"This can't be undone.\" Both describe the root.",
      forward: "description",
      render: [
        when(or(slotted(), defined(rootProp("description"))), [
          el("p", {
            part: "description",
            ref: "description",
            children: [slot({ fallback: [text(rootProp("description"))] })],
          }),
        ]),
        when(not(hidden("getWarningProps")), [
          el("p", { part: "warning", children: [text(call("getWarningText"))] }),
        ]),
      ],
    },
    ConfirmationDetails: {
      childrenDescription: "Additional details about the proposed action.",
      description: 'What the action would do: its arguments, a diff, an "always allow" checkbox.',
      tag: "div",
      part: "details",
    },
    ConfirmationActions: {
      childrenDescription: "Custom action controls replacing the default confirmation buttons.",
      description:
        "The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while the choice is pending; gone once it is made.",
      tag: "div",
      part: "actions",
      when: not(hidden("getActionsProps")),
      children: [
        slot({
          fallback: [
            use("ConfirmationDeny"),
            when(call("canEdit"), [use("ConfirmationEdit")]),
            use("ConfirmationApprove"),
          ],
        }),
      ],
    },
    ConfirmationDeny: button("deny", "The safe choice: first in order, first to take focus."),
    ConfirmationEdit: button("edit", "Asks to edit, when the owner listens for `edit`."),
    ConfirmationApprove: button(
      "approve",
      "Approves: last in order; a danger button when destructive; inert while the arguments stream.",
    ),
    ConfirmationEditor: {
      childrenDescription: "Editor content for modifying the proposed action.",
      description: "The consumer's editor, shown once Edit was chosen.",
      tag: "div",
      part: "editor",
      when: not(hidden("getEditorProps")),
    },
    ConfirmationResult: {
      childrenDescription: "Custom result message; defaults to the controller's result text.",
      description:
        'The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it); focus moves here when it was on a button that went.',
      tag: "p",
      part: "result",
      when: not(hidden("getResultProps")),
      children: [slot({ fallback: [text(call("getResultText"))] })],
    },
  },
});
