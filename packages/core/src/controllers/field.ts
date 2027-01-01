import {
  partSelector,
  semanticPart,
  type WeiAttributeValue,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { formControlName, formControlOf } from "../form";
import type { FormStrings } from "../i18n";
import { createIds } from "../ids";
import type { StandardSchemaV1 } from "../standard-schema";
import {
  createFormValidationController,
  type FormCheckReason,
  type FormValidationController,
  type FormValidationState,
} from "./form-validation";
import { type Controller, type Live, live } from "./shared";

export interface FieldOptions {
  /** The field's ID; the IDs of its control, description and messages are derived from it. */
  id: Live<string>;
  /** The error message. A field with one is invalid, and shows it. */
  error?: Live<string | undefined>;
  /** `true`, or a message: the field reports success. An error takes its place. */
  success?: Live<boolean | string | undefined>;
  /** A check is pending. */
  validating?: Live<boolean>;
  /** @remarks Marks the field as required and presents the required indication to the reader. */
  required?: Live<boolean>;
  /** Disables the field's control. */
  disabled?: Live<boolean>;
  /** The field renders a description, which then describes its control. */
  hasDescription?: Live<boolean>;
  /**
   * The field renders a label, which then names a control that no `<label for>` can name: a
   * composite control's trigger, field or group (`fieldValidityProps`).
   */
  labelled?: Live<boolean>;
  /**
   * The error interrupts as it appears (`role="alert"`). A field whose form announces its errors
   * itself, once and politely, turns this off. @default true
   */
  announceError?: Live<boolean | undefined>;
  /**
   * The form the field is in (added 2026-12-17): the field shows the error and the pending check
   * the form has for its `name`, and the form checks the field's `validate` with its own.
   */
  form?: Live<FormValidationController<unknown> | null | undefined>;
  /** The `name` of the field's control: what its form's values and errors are keyed by. */
  name?: Live<string | undefined>;
  /**
   * What the field's value must be: a Standard Schema (Zod, Valibot, ArkType …). In a form, it is
   * checked with the form; a lone field checks it itself, first as focus leaves the control, then
   * as it changes once it shows an error. An `error` given directly still wins.
   */
  validate?: Live<StandardSchemaV1 | undefined>;
  /** The strings a lone field's own check words its messages with (the `form` group). */
  strings?: Live<Partial<FormStrings> | undefined>;
  /** The locale a lone field's own check follows. */
  locale?: Live<string | undefined>;
}
export interface FieldIds {
  /** The ID of the control the label points at. */
  control: string;
  /** The label's own ID: what names a control that is not a native one. */
  label: string;
  description: string;
  error: string;
  success: string;
}
export interface FieldStatus {
  hasDescription: boolean;
  /** The field renders a label. */
  labelled: boolean;
  hasError: boolean;
  /** The error shown: its owner's, else its form's or its own check's. */
  error: string | undefined;
  /** Success is reported: `true` or a message, and no error. */
  hasSuccess: boolean;
  /** Success is reported with a message to render. */
  hasSuccessMessage: boolean;
  required: boolean;
  disabled: boolean;
  validating: boolean;
}
/** What the owner of a control says about it; whatever it leaves out, the field provides. */
export interface FieldControlOptions {
  /** The control's own ID. */
  id?: string;
  /** IDs of other elements that describe the control, in a space-separated list; they come first. */
  describedBy?: string;
  /** Overrides the field's verdict on whether the control is invalid. */
  invalid?: boolean;
  /** Overrides the field's `disabled`. */
  disabled?: boolean;
  /** Overrides the field's `required`. */
  required?: boolean;
}
/**
 * What a field says is what its owner says, and what its form, or its own check while it has a
 * `validate` and no form, finds. The state it can be subscribed to is that own check's; a form's
 * is the form's.
 */
export interface FieldController extends Controller<FormValidationState> {
  /**
   * Puts the field's `validate` and its control's ID in its form's checks, or in its own while it
   * has no form; the returned function takes them away again. Call it once the field is on the
   * page, and again (after the previous one's) as its form or its `name` changes.
   */
  connect(): () => void;
  getIds(): FieldIds;
  getStatus(): FieldStatus;
  /**
   * The list of IDs that describe the control: `existing` first, then the field's description,
   * error and success message, as far as the field shows them.
   */
  describedBy(existing?: string): string | undefined;
  getRootProps(): WeiDOMProps;
  getLabelProps(): WeiDOMProps;
  /** The mark in the label that says the field is required. */
  getRequiredMarkProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  /** The element that wraps the control. */
  getControlWrapperProps(): WeiDOMProps;
  /** The control itself: its ID, what describes it, whether it is invalid, disabled or required. */
  getControlProps(own?: FieldControlOptions): WeiDOMProps;
  getErrorProps(): WeiDOMProps;
  getSuccessProps(): WeiDOMProps;
  getValidatingProps(): WeiDOMProps;
}

/** What a control needs to know of its field to list the IDs that describe it. */
export interface FieldDescribing {
  descriptionId: string;
  errorId: string;
  successId: string;
  hasDescription: boolean;
  hasError: boolean;
  hasSuccess: boolean;
}

/**
 * The list of IDs that describe a control in a field: `existing` (the owner's own) first, then the
 * field's description, error and success message, as far as it shows them. Nothing to name gives
 * `undefined`, so no empty attribute is written.
 */
export function fieldDescribedBy(
  field: FieldDescribing | null,
  existing: string | undefined,
): string | undefined {
  if (!field) return existing;
  // FieldControl may already have wired the control. Only HTML ASCII whitespace separates IDs.
  const list = existing ? [...new Set(existing.match(/[^\t\n\f\r ]+/g) ?? [])] : [];
  if (field.hasDescription && !list.includes(field.descriptionId)) list.push(field.descriptionId);
  if (field.hasError && !list.includes(field.errorId)) list.push(field.errorId);
  if (field.hasSuccess && !list.includes(field.successId)) list.push(field.successId);
  return list.length > 0 ? list.join(" ") : undefined;
}

/** A control that holds what a person typed or chose: not a button, nor a part of a composite. */
function isTextControl(target: unknown): boolean {
  const tag = (target as { tagName?: unknown } | null)?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** The key of a lone field's own check: it has one value, whatever its control is named. */
const LONE = "value";

export function createFieldController(options: FieldOptions): FieldController {
  // A lone field's own check, used while it has a `validate` and no form.
  const own = createFormValidationController({
    id: "",
    firstCheck: "blur",
    strings: () => live(options.strings),
    locale: () => live(options.locale),
  });
  const form = () => live(options.form) ?? undefined;
  /** The check that holds the field's verdict, and the name it is kept under there. */
  const checker = ():
    | { validation: FormValidationController<unknown>; key: string }
    | undefined => {
    const enclosing = form();
    if (enclosing) {
      const name = live(options.name);
      return name === undefined ? undefined : { validation: enclosing, key: name };
    }
    return live(options.validate) === undefined ? undefined : { validation: own, key: LONE };
  };
  const ids = (): FieldIds => {
    const own = createIds("field", live(options.id));
    return {
      control: own.part("input"),
      label: own.part("label"),
      description: own.part("desc"),
      error: own.part("error"),
      success: own.part("success"),
    };
  };
  const status = (): FieldStatus => {
    const check = checker();
    const error = live(options.error) ?? check?.validation.getFieldError(check.key);
    const success = live(options.success);
    const hasError = !!error;
    const hasSuccessMessage = typeof success === "string" && success.length > 0;
    return {
      hasDescription: live(options.hasDescription) ?? false,
      labelled: live(options.labelled) ?? false,
      hasError,
      error: hasError ? error : undefined,
      hasSuccess: !hasError && (success === true || hasSuccessMessage),
      hasSuccessMessage,
      required: live(options.required) ?? false,
      disabled: live(options.disabled) ?? false,
      validating:
        (live(options.validating) ?? false) ||
        (check?.validation.getFieldPending(check.key) ?? false),
    };
  };
  /** Checks the field's control as an event on the field reports it: one the form cannot see. */
  const checkOn = (reason: FormCheckReason) => (event: WeiUIEvent) => {
    const check = checker();
    if (check === undefined || event.defaultPrevented) return;
    // The control that holds the value: the event's own, or a composite control's form input
    // (focus leaving its trigger, say). A change counts only where the value is kept.
    const found = formControlOf(event, event.currentTarget);
    // Focus moved on within a composite control: it has not left it.
    if (found === null) return;
    const source = (found ?? (isTextControl(event.target) ? event.target : undefined)) as
      | { value?: unknown }
      | undefined;
    if (source === undefined || (reason === "change" && source !== event.target)) return;
    // A control of the form's own, by name, is the form's own listeners' to check.
    if (check.validation !== own && formControlName(source) === check.key) return;
    if (typeof source.value !== "string") return;
    check.validation.checkField(check.key, reason, { target: source }, source.value);
  };
  const describedBy = (existing?: string): string | undefined => {
    const own = ids();
    return fieldDescribedBy(
      {
        descriptionId: own.description,
        errorId: own.error,
        successId: own.success,
        ...status(),
      },
      existing,
    );
  };
  /** A flag attribute: written when it holds, absent when it does not. */
  const flag = (on: boolean): WeiAttributeValue => (on ? "" : undefined);
  return {
    getState: own.getState,
    subscribe: own.subscribe,
    connect: () => {
      const enclosing = form();
      const name = enclosing ? live(options.name) : LONE;
      const validation = enclosing ?? own;
      if (name === undefined) return () => {};
      const release = validation.registerField(name, {
        // Read at each check: a schema that changes or goes needs no new registration.
        get schema() {
          return live(options.validate);
        },
        get controlId() {
          return ids().control;
        },
      });
      return () => {
        release();
        // A lone field whose check stops has nothing left to say.
        if (validation === own) own.reset();
      };
    },
    getIds: ids,
    getStatus: status,
    describedBy,
    getRootProps: () => {
      const now = status();
      return {
        attributes: {
          ...semanticPart("field", "root", { disabled: now.disabled }),
          "data-validating": flag(now.validating),
          "data-invalid": flag(now.hasError),
          "data-success": flag(now.hasSuccess),
        },
        listeners: { input: checkOn("change"), focusout: checkOn("blur") },
      };
    },
    getLabelProps: () => ({
      attributes: { ...semanticPart("field", "label"), id: ids().label, for: ids().control },
      listeners: {
        // A control that is no native field of that ID (a date picker's button) is named by the
        // label all the same: a press on the label goes to it, as to any other.
        click: (event) => {
          const label = event.currentTarget as HTMLElement | null;
          if (!label?.ownerDocument || label.ownerDocument.getElementById(ids().control)) return;
          label
            .closest(partSelector("field", "root"))
            ?.querySelector<HTMLElement>(`[aria-labelledby~=${JSON.stringify(ids().label)}]`)
            ?.focus();
        },
      },
    }),
    getRequiredMarkProps: () => ({
      attributes: { ...semanticPart("field", "required"), "aria-hidden": true },
    }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart("field", "description"), id: ids().description },
    }),
    getControlWrapperProps: () => {
      const now = status();
      return {
        attributes: {
          ...semanticPart("field", "control", { disabled: now.disabled }),
          "data-invalid": flag(now.hasError),
        },
      };
    },
    getControlProps: (own = {}) => {
      const now = status();
      return {
        attributes: {
          id: own.id ?? ids().control,
          "aria-describedby": describedBy(own.describedBy),
          "aria-invalid": (own.invalid ?? now.hasError) || undefined,
          "aria-errormessage": now.hasError ? ids().error : undefined,
          disabled: (own.disabled ?? now.disabled) || undefined,
          // The control says it is required, as the field does; the mark in the label is hidden.
          required: (own.required ?? now.required) || undefined,
        },
      };
    },
    getErrorProps: () => ({
      attributes: {
        ...semanticPart("field", "error"),
        id: ids().error,
        // A form announces its errors itself, once and politely: then the error is no alert.
        role: (live(options.announceError) ?? !form()) === false ? undefined : "alert",
      },
    }),
    getSuccessProps: () => ({
      attributes: { ...semanticPart("field", "success"), id: ids().success },
    }),
    getValidatingProps: () => ({
      attributes: { ...semanticPart("field", "validating"), "aria-live": "polite" },
    }),
  };
}

/**
 * The message of a validity that may be given as a flag or as a message (a checkbox's `error`, a
 * field's `success`): the message, while it is one that says something.
 */
export function messageOf(given: boolean | string | null | undefined): string | undefined {
  return typeof given === "string" && given.length > 0 ? given : undefined;
}

/**
 * Whether a validity given as a flag or as a message holds: the flag, or `true` for a message that
 * says something; `undefined` while nothing is given, so that what comes next (a field's) decides.
 */
export function flagOf(given: boolean | string | null | undefined): boolean | undefined {
  if (typeof given === "boolean") return given;
  return messageOf(given) === undefined ? undefined : true;
}

/**
 * What a text control carries for its field: the field's wiring when it sits in one, and what the
 * control's own owner said about it either way.
 */
export function fieldControlProps(
  field: FieldController | undefined,
  own: FieldControlOptions,
): WeiDOMProps {
  if (field) return field.getControlProps(own);
  return {
    attributes: {
      id: own.id,
      "aria-describedby": own.describedBy,
      "aria-invalid": own.invalid || undefined,
      disabled: own.disabled || undefined,
    },
  };
}

/**
 * What the element a person uses of a composite control — a trigger, a field, a group — carries
 * of its validity, on top of `props`, its own: in a field, the field's verdict and what describes
 * it (the error, `aria-errormessage`); outside one, `invalid` (its form's verdict) alone. The
 * element's own ID and disabled state stay its own, and the IDs that already describe it come first.
 *
 * And of its name: such an element is not one a `<label for>` names, so in a field that renders a
 * label it is named by that label (`aria-labelledby`), unless it already says what names it.
 * It names itself after the label where it has something of its own to say: a button by the text
 * it shows (so its name holds what is visible, WCAG 2.5.3), a part by its own `aria-label` (a
 * range slider's "Minimum" thumb). A name that is only the component's default
 * (`props.defaultName`: "Slider", "Rating") gives way to the label.
 */
export function fieldValidityProps(
  props: WeiDOMProps,
  field: FieldController | null | undefined,
  invalid?: boolean,
  naming?: { "aria-label"?: string; "aria-labelledby"?: string; "aria-describedby"?: string },
): WeiDOMProps {
  // Merge before wiring the field: applying the caller's description afterwards would hide errors.
  const own = naming ? { ...props.attributes, ...naming } : (props.attributes ?? {});
  const describedBy = own["aria-describedby"];
  const existing = typeof describedBy === "string" && describedBy !== "" ? describedBy : undefined;
  const wired: Record<string, WeiAttributeValue> = {};
  if (field) {
    const status = field.getStatus();
    const hasError = invalid === true || status.hasError;
    wired["aria-describedby"] = field.describedBy(existing);
    wired["aria-invalid"] = hasError || own["aria-invalid"] || undefined;
    wired["aria-errormessage"] = status.hasError ? field.getIds().error : undefined;
    if (status.labelled && own["aria-labelledby"] === undefined) {
      const label = field.getIds().label;
      const ownName = typeof own["aria-label"] === "string" && props.defaultName !== true;
      const buttonLike = own.role === "button" || (own.type === "button" && own.role === undefined);
      if (typeof own.id === "string" && (ownName || buttonLike))
        wired["aria-labelledby"] = `${label} ${own.id}`;
      // A part with a name of its own and no ID to point at keeps that name.
      else if (!ownName) wired["aria-labelledby"] = label;
    }
  } else {
    wired["aria-invalid"] = invalid === true || own["aria-invalid"] || undefined;
  }
  return { ...props, attributes: { ...own, ...wired } };
}
