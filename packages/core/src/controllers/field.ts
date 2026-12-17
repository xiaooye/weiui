import { semanticPart, type WeiAttributeValue, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { type Live, live } from "./shared";

export interface FieldOptions {
  /** The field's ID; the IDs of its control, description and messages are derived from it. */
  id: Live<string>;
  /** The error message. A field with one is invalid, and shows it. */
  error?: Live<string | undefined>;
  /** `true`, or a message: the field reports success. An error takes its place. */
  success?: Live<boolean | string | undefined>;
  /** A check is pending. */
  validating?: Live<boolean>;
  required?: Live<boolean>;
  /** Disables the field's control. */
  disabled?: Live<boolean>;
  /** The field renders a description, which then describes its control. */
  hasDescription?: Live<boolean>;
}
export interface FieldIds {
  /** The ID of the control the label points at. */
  control: string;
  description: string;
  error: string;
  success: string;
}
export interface FieldStatus {
  hasDescription: boolean;
  hasError: boolean;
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
}
/**
 * A field has no state of its own: what it says is what its owner says. So there is nothing to
 * subscribe to; ask it again after the owner changes.
 */
export interface FieldController {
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
  /** The control itself: its ID, what describes it, whether it is invalid or disabled. */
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
  const list: string[] = [];
  if (existing) list.push(existing);
  if (field.hasDescription) list.push(field.descriptionId);
  if (field.hasError) list.push(field.errorId);
  if (field.hasSuccess) list.push(field.successId);
  return list.length > 0 ? list.join(" ") : undefined;
}

export function createFieldController(options: FieldOptions): FieldController {
  const ids = (): FieldIds => {
    const own = createIds("field", live(options.id));
    return {
      control: own.part("input"),
      description: own.part("desc"),
      error: own.part("error"),
      success: own.part("success"),
    };
  };
  const status = (): FieldStatus => {
    const error = live(options.error);
    const success = live(options.success);
    const hasError = !!error;
    const hasSuccessMessage = typeof success === "string" && success.length > 0;
    return {
      hasDescription: live(options.hasDescription) ?? false,
      hasError,
      hasSuccess: !hasError && (success === true || hasSuccessMessage),
      hasSuccessMessage,
      required: live(options.required) ?? false,
      disabled: live(options.disabled) ?? false,
      validating: live(options.validating) ?? false,
    };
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
      };
    },
    getLabelProps: () => ({
      attributes: { ...semanticPart("field", "label"), for: ids().control },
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
          disabled: (own.disabled ?? now.disabled) || undefined,
        },
      };
    },
    getErrorProps: () => ({
      attributes: { ...semanticPart("field", "error"), id: ids().error, role: "alert" },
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
