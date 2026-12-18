import {
  createFormValidationController,
  type FormCheckReason,
  type FormValidationController,
  formControlName,
  formControlOf,
  type StandardSchemaV1,
} from "@weiui/core";
import { type SyntheticEvent, useEffect, useRef } from "react";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useLatest } from "../../hooks/use-core-controller";
import { useFormValidationContext, useFormValidationState } from "./form-context";

export interface UseFieldValidationOptions {
  /** The name of the field's control: what its form's values and errors are keyed by. */
  name?: string;
  /** What the field's own value must be. */
  validate?: StandardSchemaV1;
}

export interface FieldValidation {
  /** The error the field shows, when it shows one. */
  error: string | undefined;
  /** The field's check has not answered yet. */
  pending: boolean;
  /** The field's errors are announced by its form, once and politely, not as alerts. */
  formAnnounces: boolean;
  /** Set it, during render, to the ID of the field's control, which an error summary links to. */
  controlId: { current: string | undefined };
  /** Listeners for the field's root: they check a control the form's own listeners cannot. */
  onInput?: (event: SyntheticEvent) => void;
  onBlur?: (event: SyntheticEvent) => void;
}

/** A control that holds what a person typed or chose: not a button, nor a part of a composite. */
const isTextControl = (target: unknown): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

/** The key of a lone field: it has one value, whatever its control is named. */
const LONE = "value";

/**
 * A field's part in validation. In a `Form`, the form checks it; a lone field with a `validate`
 * schema checks itself, first as focus leaves it, then as it changes once it shows an error. The
 * schema and the name are read as they are now: given, changed or taken away at any time.
 */
export function useFieldValidation(options: UseFieldValidationOptions): FieldValidation {
  const form = useFormValidationContext();
  const text = useLocalizedOptions("form");
  const latest = useLatest(options);
  // A lone field's own form, made the first time it is needed and kept from then on: a schema
  // given after the first render is checked as one given from the start.
  const own = useRef<FormValidationController<unknown> | null>(null);
  const hasSchema = options.validate !== undefined;
  if (!form && hasSchema && own.current === null)
    own.current = createFormValidationController({ ...text, id: "", firstCheck: "blur" });
  const lone = form ? null : own.current;
  const controlId = useRef<string | undefined>(undefined);
  const validation = form ?? lone;
  const name = form ? options.name : lone ? LONE : undefined;
  useEffect(() => {
    if (!validation || name === undefined) return;
    // Read at each check: a schema that changes or goes needs no new registration.
    return validation.registerField(name, {
      get schema() {
        return latest.current.validate;
      },
      get controlId() {
        return controlId.current;
      },
    });
  }, [validation, name, latest]);
  // A lone field whose schema is taken away has nothing left to say.
  useEffect(() => {
    if (!hasSchema) own.current?.reset();
  }, [hasSchema]);
  const state = useFormValidationState(validation);
  if (!validation || name === undefined || state === undefined || (lone && !hasSchema))
    return { error: undefined, pending: false, formAnnounces: false, controlId };

  const check = (reason: FormCheckReason) => (event: SyntheticEvent) => {
    // The control that holds the value: the event's own, or a composite control's form input
    // (focus leaving its trigger, say). A change counts only where the value is kept.
    const found = formControlOf(event.nativeEvent as FocusEvent, event.currentTarget);
    // Focus moved on within a composite control: it has not left it.
    if (found === null) return;
    const source = (found ?? (isTextControl(event.target) ? event.target : undefined)) as
      | { value?: unknown }
      | undefined;
    if (source === undefined || (reason === "change" && source !== event.target)) return;
    // A control of the form's own, by name, is the form's own listeners' to check.
    if (form && formControlName(source) === name) return;
    if (typeof source.value !== "string") return;
    validation.checkField(name, reason, { target: source }, source.value);
  };
  return {
    error: state.errors[name],
    pending: state.pending.includes(name),
    formAnnounces: form !== null,
    controlId,
    onInput: check("change"),
    onBlur: check("blur"),
  };
}
