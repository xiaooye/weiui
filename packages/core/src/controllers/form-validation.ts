/*
 * A form that checks itself: against a Standard Schema (Zod, Valibot, ArkType … anything with
 * `~standard`), against what each field asks of its own value, and against the platform's own
 * constraints (`required`, `type="email"`, `minlength` …), with every message from the strings
 * table. Values are read from the form itself (`FormData`), so an uncontrolled form needs no state.
 *
 * When it speaks up ("reward early, punish late"): nothing is said while a form is first filled in;
 * a submit checks everything. Once a submit has failed, or a field shows an error, that field is
 * checked again as it changes, so its error leaves as soon as it is fixed, and as focus leaves it.
 * A failed submit focuses the first invalid control and announces, once and politely, how many
 * problems there are. A check that answers asynchronously leaves the field pending; an answer to a
 * question that has since been asked again is dropped.
 */
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  FORM_CONTROL_ATTRIBUTE,
  focusFormControl,
  formControlName,
  formControlOf,
  formControlTarget,
} from "../form";
import { type FormStrings, formStrings, type LocalizedOptions, localized } from "../i18n";
import { createIds } from "../ids";
import type { StandardSchemaV1 } from "../standard-schema";
import { createStore } from "../store";
import { type Controller, type Live, live } from "./shared";

/** What the form reads its values into, without a schema: each name's entry, or entries. */
export type FormValues = Record<string, unknown>;

/**
 * What a form's valid submit receives for `Schema`: the schema's output, or the form's values as
 * read while it has none. (Added 2026-12-17: a runtime's generic `Form` infers it.)
 */
export type FormOutput<Schema> =
  Schema extends StandardSchemaV1<unknown, infer Output> ? Output : FormValues;

/** When a form first checks a field: on submit (a form's default), or as focus leaves it. */
export type FormFirstCheck = "submit" | "blur";

/** Why a field is checked. */
export type FormCheckReason = "change" | "blur" | "submit";

export interface FormValidationState {
  /** A submit has failed: every field is now checked as it changes. */
  submitFailed: boolean;
  /** The message of each field that is invalid, by name. */
  errors: Readonly<Record<string, string>>;
  /** Problems the schema reported with no field to put them on. */
  formErrors: readonly string[];
  /** Names of the fields whose check has not answered yet. */
  pending: readonly string[];
  /** A submit is waiting for a check to answer. */
  submitting: boolean;
  /** What the form's status region says: set after a failed submit. */
  announcement: string;
}

/** What a field registers with its form. */
export interface FormFieldRegistration {
  /** What the field's own value must be. */
  schema?: StandardSchemaV1 | undefined;
  /** The ID of the field's control, which an error summary links to. */
  controlId?: string | undefined;
}

/** An error, as an error summary lists it. */
export interface FormErrorEntry {
  name: string;
  message: string;
  /** Where its link points: the control's ID, as a fragment, when the form knows it. */
  href: string | undefined;
}

export interface FormValidationOptions<Output = FormValues> extends LocalizedOptions<FormStrings> {
  /** The form's ID; the IDs of its summary and status are derived from it. */
  id: Live<string>;
  /** What the whole form's values must be. Its output is what `onValidSubmit` receives. */
  schema?: Live<StandardSchemaV1<unknown, Output> | undefined>;
  /** Also check the platform's constraints (`required`, `pattern`, `type` …). @default true */
  nativeConstraints?: Live<boolean | undefined>;
  /** When a field is first checked. @default "submit" */
  firstCheck?: Live<FormFirstCheck | undefined>;
  /**
   * The values, when the owner holds them; read from the form's controls (`FormData`) otherwise.
   * A name given more than once (checkboxes) reads as a list.
   */
  values?: Live<unknown>;
  /**
   * Called with the values once a submit passes every check: the schema's output, when there is
   * one. Without it, a form that passes is submitted as the platform would.
   */
  onValidSubmit?: (values: Output, details: { submitter: unknown }) => void;
  /** Called with the errors, by name, after a submit fails. */
  onInvalidSubmit?: (errors: Readonly<Record<string, string>>) => void;
}

export interface FormValidationController<Output = FormValues>
  extends Controller<FormValidationState> {
  /**
   * Adds a field's own check and control ID; the returned function takes them away again, and
   * with them the error and the pending check the field showed under that name. The registration
   * is read at each check: a `schema` getter follows a field whose schema comes and goes.
   */
  registerField(name: string, registration: FormFieldRegistration): () => void;
  /** The field's error, when it shows one. */
  getFieldError(name: string): string | undefined;
  /** Whether the field's check has yet to answer. */
  getFieldPending(name: string): boolean;
  /** Every error, in the form's order, as a summary lists them. */
  getErrors(): readonly FormErrorEntry[];
  /** The summary's heading, and what a failed submit announces: how many problems there are. */
  getSummaryText(): string;
  /**
   * Checks the field `name` for `reason`, as the form's own listeners do, reading its value from
   * `event`'s control (or `value`, when given); a check the policy does not ask for is skipped.
   */
  checkField(name: string, reason: FormCheckReason, event?: WeiUIEvent, value?: unknown): void;
  /**
   * Checks the whole form now (`form`, the element, when no event has shown it yet), without
   * submitting it, and shows what it finds: the values (the schema's output) when it passes.
   */
  validate(form?: unknown): Promise<{ valid: true; values: Output } | { valid: false }>;
  /** Forgets every error and the failed submit. */
  reset(): void;
  /** The form: `novalidate` (the form speaks for the platform), submit, reset, input and focusout. */
  getFormProps(): WeiDOMProps;
  /** The error summary: a group named by its heading, focusable by script, hidden while empty. */
  getSummaryProps(): WeiDOMProps;
  getSummaryTitleProps(): WeiDOMProps;
  /** One error's link: to its control, which it focuses. */
  getSummaryLinkProps(name: string): WeiDOMProps;
  /** The status region a failed submit is announced in: polite, and visually hidden by CSS. */
  getStatusProps(): WeiDOMProps;
}

/** A form control, as far as the form reads it. */
interface ControlLike {
  name?: string;
  id?: string;
  type?: string;
  value?: unknown;
  checked?: boolean;
  disabled?: boolean;
  files?: ArrayLike<unknown> | null;
  selectedOptions?: ArrayLike<{ value: string }>;
  multiple?: boolean;
  willValidate?: boolean;
  validationMessage?: string;
  validity?: Partial<Record<keyof ValidityState, boolean>>;
  minLength?: number;
  maxLength?: number;
  min?: string;
  max?: string;
  form?: FormLike | null;
  focus?: (options?: { preventScroll?: boolean }) => void;
  getAttribute?: (name: string) => string | null;
}

interface FormLike {
  elements: ArrayLike<ControlLike>;
  requestSubmit?: (submitter?: unknown) => void;
  submit?: () => void;
}

function isFormLike(value: unknown): value is FormLike {
  return typeof value === "object" && value !== null && "elements" in value;
}

const UNCHECKABLE = new Set(["submit", "reset", "button", "image", "fieldset", "output"]);

/** The controls of `form` that hold a value, in the form's order. */
function controlsOf(form: FormLike): ControlLike[] {
  return Array.from(form.elements).filter(
    (control) => !!control.name && !control.disabled && !UNCHECKABLE.has(control.type ?? ""),
  );
}

/**
 * The controls of `form` that are checked, in the form's order: those that hold a value, and a
 * composite control's unnamed input that speaks for its value (`FORM_NAME_ATTRIBUTE`), which
 * carries its `required`.
 */
function checkedControlsOf(form: FormLike): ControlLike[] {
  return Array.from(form.elements).filter(
    (control) =>
      formControlName(control) !== undefined &&
      !control.disabled &&
      !UNCHECKABLE.has(control.type ?? ""),
  );
}

function add(values: FormValues, name: string, value: unknown) {
  if (!(name in values)) values[name] = value;
  else if (Array.isArray(values[name])) (values[name] as unknown[]).push(value);
  else values[name] = [values[name], value];
}

/** The values of `form`: through `FormData` in a browser, the same by hand elsewhere. */
/**
 * Whether `form` found the value of `name` invalid: what the element a person uses of a composite
 * control (a select's trigger, a radio group) shows. Without a form or a name, it is not.
 */
export function formFieldInvalid(
  form: Pick<FormValidationController<unknown>, "getFieldError"> | null | undefined,
  name: string | undefined,
): boolean {
  return form != null && name !== undefined && form.getFieldError(name) !== undefined;
}

export function readFormValues(form: unknown, submitter?: unknown): FormValues {
  const values: FormValues = {};
  if (!isFormLike(form)) return values;
  if (
    typeof FormData === "function" &&
    typeof HTMLFormElement === "function" &&
    form instanceof HTMLFormElement
  ) {
    const data =
      submitter instanceof HTMLElement ? new FormData(form, submitter) : new FormData(form);
    for (const [name, value] of data.entries()) add(values, name, value);
    return values;
  }
  for (const control of controlsOf(form)) {
    const name = control.name as string;
    if (control.type === "checkbox" || control.type === "radio") {
      if (control.checked) add(values, name, control.value ?? "on");
    } else if (control.type === "file") {
      for (const file of Array.from(control.files ?? [])) add(values, name, file);
    } else if (control.multiple && control.selectedOptions) {
      for (const option of Array.from(control.selectedOptions)) add(values, name, option.value);
    } else add(values, name, control.value ?? "");
  }
  return values;
}

/** The message for a control the platform finds invalid, from the strings table. */
export function constraintMessage(
  control: ControlLike,
  strings: FormStrings,
  format: Parameters<FormStrings["summary"]>[1],
): string | undefined {
  const validity = control.validity;
  if (validity?.valid !== false || control.willValidate === false) return undefined;
  if (validity.customError && control.validationMessage) return control.validationMessage;
  if (validity.valueMissing) return strings.valueMissing;
  if (validity.typeMismatch) return strings.typeMismatch(control.type ?? "text");
  if (validity.patternMismatch) return strings.patternMismatch;
  if (validity.tooShort) return strings.tooShort(control.minLength ?? 0, format);
  if (validity.tooLong) return strings.tooLong(control.maxLength ?? 0, format);
  if (validity.rangeUnderflow) return strings.rangeUnderflow(control.min ?? "");
  if (validity.rangeOverflow) return strings.rangeOverflow(control.max ?? "");
  if (validity.stepMismatch) return strings.stepMismatch;
  if (validity.badInput) return strings.badInput;
  return strings.invalid;
}

/** An issue's path as a control name: `["address", "city"]` is `address.city`. */
export function issueName(issue: StandardSchemaV1.Issue): string | undefined {
  if (!issue.path || issue.path.length === 0) return undefined;
  return issue.path
    .map((segment) => String(typeof segment === "object" ? segment.key : segment))
    .join(".");
}

type Verdict = StandardSchemaV1.Result<unknown>;

function isPromise<Value>(value: unknown): value is Promise<Value> {
  return typeof (value as { then?: unknown } | null)?.then === "function";
}

/** One check's findings. */
interface Findings {
  errors: Record<string, string>;
  formErrors: string[];
  output: unknown;
  passed: boolean;
}

function same(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export function createFormValidationController<Output = FormValues>(
  options: FormValidationOptions<Output>,
): FormValidationController<Output> {
  const text = localized(formStrings, options);
  const store = createStore<FormValidationState>({
    submitFailed: false,
    errors: {},
    formErrors: [],
    pending: [],
    submitting: false,
    announcement: "",
  });
  const fields = new Map<string, FormFieldRegistration>();
  const ids = () => createIds("form", live(options.id));
  /** The form element last seen in an event: where values are read and controls found. */
  let formElement: FormLike | undefined;
  /** A check's number: an answer to an older one than the latest is dropped. */
  let formRun = 0;
  const fieldRuns = new Map<string, number>();
  /** Set while a passing form is handed back to the platform to submit. */
  let passThrough = false;

  const update = (patch: Partial<FormValidationState>) =>
    store.setState((state) => ({ ...state, ...patch }));

  const controlsNamed = (name: string): ControlLike[] =>
    formElement
      ? checkedControlsOf(formElement).filter((control) => formControlName(control) === name)
      : [];

  /**
   * The element a person uses for the value `name`: a composite control's trigger, field or group
   * (never its hidden input), a checked radio, or the first control of that name that shows.
   */
  const targetOf = (name: string): unknown => {
    const controls = controlsNamed(name);
    for (const control of controls) {
      const target = formControlTarget(control);
      if (target !== undefined) return target;
    }
    return (
      controls.find((control) => control.type === "radio" && control.checked) ??
      controls.find((control) => control.type !== "hidden")
    );
  };

  /** Names in the form's order, then registered fields the form has no control for. */
  const order = (): string[] => {
    const names = formElement
      ? checkedControlsOf(formElement).map((control) => formControlName(control) as string)
      : [];
    for (const name of fields.keys()) names.push(name);
    return [...new Set(names)];
  };

  const valuesNow = (submitter?: unknown): FormValues => {
    const held = live(options.values);
    if (held !== undefined) return (held ?? {}) as FormValues;
    return readFormValues(formElement, submitter);
  };

  /**
   * Checks `names` (every field, when `undefined`) against the platform, each field's own schema
   * and the form's: synchronously when every check answers so.
   */
  const check = (
    values: FormValues,
    names: readonly string[] | undefined,
    alone?: ControlLike,
  ): Findings | Promise<Findings> => {
    const strings = text.strings();
    const format = text.format();
    const errors: Record<string, string> = {};
    const formErrors: string[] = [];
    const wanted = (name: string) => names === undefined || names.includes(name);
    const put = (name: string, message: string) => {
      if (wanted(name) && errors[name] === undefined) errors[name] = message;
    };
    if (live(options.nativeConstraints) !== false) {
      // A control checked by itself (a lone field's, or one with no name) speaks for `names[0]`.
      if (alone && names?.[0] !== undefined) {
        const message = constraintMessage(alone, strings, format);
        if (message !== undefined) put(names[0], message);
      }
      if (formElement)
        for (const control of checkedControlsOf(formElement)) {
          const message = constraintMessage(control, strings, format);
          if (message !== undefined) put(formControlName(control) as string, message);
        }
    }
    const verdicts: (Verdict | Promise<Verdict>)[] = [];
    const owners: (string | undefined)[] = [];
    for (const [name, field] of fields)
      if (field.schema && wanted(name)) {
        verdicts.push(field.schema["~standard"].validate(values[name]));
        owners.push(name);
      }
    const schema = live(options.schema);
    if (schema) {
      verdicts.push(schema["~standard"].validate(values));
      owners.push(undefined);
    }
    const settle = (answers: readonly Verdict[]): Findings => {
      let output: unknown = values;
      answers.forEach((answer, index) => {
        const owner = owners[index];
        if (!answer.issues) {
          if (owner === undefined) output = answer.value;
          return;
        }
        for (const issue of answer.issues) {
          const name = owner ?? issueName(issue);
          if (name === undefined) {
            if (names === undefined) formErrors.push(issue.message);
          } else put(name, issue.message);
        }
      });
      const passed = Object.keys(errors).length === 0 && formErrors.length === 0;
      return { errors, formErrors, output, passed };
    };
    if (verdicts.some(isPromise)) return Promise.all(verdicts).then(settle);
    return settle(verdicts as Verdict[]);
  };

  /** Puts `findings` for `names` in place, keeping what other fields show. */
  const showFor = (names: readonly string[], findings: Findings) => {
    const errors = { ...store.getState().errors };
    for (const name of names) {
      const message = findings.errors[name];
      if (message === undefined) delete errors[name];
      else errors[name] = message;
    }
    update({ errors });
  };

  const setPending = (name: string, on: boolean) => {
    const pending = store.getState().pending.filter((item) => item !== name);
    if (on) pending.push(name);
    if (!same(pending, store.getState().pending)) update({ pending });
  };

  const checkField: FormValidationController<Output>["checkField"] = (
    name,
    reason,
    event,
    value,
  ) => {
    const control = event?.target as ControlLike | undefined;
    // A value given is a control checked by itself; otherwise the control's form is the form.
    const alone = value !== undefined || !control?.form;
    if (!alone && isFormLike(control?.form)) formElement = control.form;
    const state = store.getState();
    const shown = state.errors[name] !== undefined;
    const late = live(options.firstCheck) === "blur" ? reason === "blur" : false;
    if (reason !== "submit" && !state.submitFailed && !shown && !late) return;
    const values = valuesNow();
    if (value !== undefined) values[name] = value;
    else if (alone && control && "value" in control) values[name] = control.value;
    const run = (fieldRuns.get(name) ?? 0) + 1;
    fieldRuns.set(name, run);
    const startedWith = formRun;
    const current = () => fieldRuns.get(name) === run && formRun === startedWith;
    const findings = check(values, [name], alone ? control : undefined);
    if (!isPromise<Findings>(findings)) {
      setPending(name, false);
      showFor([name], findings);
      return;
    }
    setPending(name, true);
    findings.then(
      (answer) => {
        if (!current()) return;
        setPending(name, false);
        showFor([name], answer);
      },
      () => {
        if (current()) setPending(name, false);
      },
    );
  };

  /** Checks everything: the findings, once every check has answered. */
  const checkAll = (submitter?: unknown): Promise<Findings | undefined> => {
    formRun += 1;
    const run = formRun;
    const findings = check(valuesNow(submitter), undefined);
    if (!isPromise<Findings>(findings)) return Promise.resolve(findings);
    update({ submitting: true, pending: [] });
    return findings.then(
      (answer) => {
        if (run !== formRun) return undefined;
        update({ submitting: false });
        return answer;
      },
      () => {
        if (run === formRun) update({ submitting: false });
        return undefined;
      },
    );
  };

  const focusFirst = (errors: Readonly<Record<string, string>>) => {
    for (const name of order())
      if (errors[name] !== undefined && focusFormControl(targetOf(name))) return;
  };

  const fail = (findings: Findings) => {
    const count = Object.keys(findings.errors).length + findings.formErrors.length;
    const message = text.strings().summary(count, text.format());
    // The same words twice in a row are still a new announcement: the region is emptied first.
    const announcement = store.getState().announcement === message ? `${message} ` : message;
    update({
      submitFailed: true,
      errors: findings.errors,
      formErrors: findings.formErrors,
      announcement,
    });
    focusFirst(findings.errors);
    options.onInvalidSubmit?.(findings.errors);
  };

  const submit = (event: WeiUIEvent) => {
    if (passThrough) {
      passThrough = false;
      return;
    }
    if (isFormLike(event.currentTarget)) formElement = event.currentTarget;
    event.preventDefault?.();
    const submitter = (event as WeiUIEvent & { submitter?: unknown }).submitter;
    void checkAll(submitter).then((findings) => {
      if (findings === undefined) return;
      if (!findings.passed) return fail(findings);
      update({ submitFailed: false, errors: {}, formErrors: [], announcement: "" });
      if (options.onValidSubmit) {
        options.onValidSubmit(findings.output as Output, { submitter });
        return;
      }
      const form = formElement;
      if (!form) return;
      passThrough = true;
      if (form.requestSubmit) form.requestSubmit(submitter ?? undefined);
      else {
        passThrough = false;
        form.submit?.();
      }
    });
  };

  const reset = () => {
    formRun += 1;
    fieldRuns.clear();
    update({
      submitFailed: false,
      errors: {},
      formErrors: [],
      pending: [],
      submitting: false,
      announcement: "",
    });
  };

  const hrefOf = (name: string): string | undefined => {
    const composite = controlsNamed(name).find((control) =>
      control.getAttribute?.(FORM_CONTROL_ATTRIBUTE),
    );
    const id =
      composite?.getAttribute?.(FORM_CONTROL_ATTRIBUTE) ??
      fields.get(name)?.controlId ??
      controlsNamed(name)[0]?.id;
    return id ? `#${id}` : undefined;
  };

  const getErrors = (): FormErrorEntry[] => {
    const { errors } = store.getState();
    return order()
      .filter((name) => errors[name] !== undefined)
      .map((name) => ({ name, message: errors[name] as string, href: hrefOf(name) }))
      .concat(
        Object.keys(errors)
          .filter((name) => !order().includes(name))
          .map((name) => ({ name, message: errors[name] as string, href: hrefOf(name) })),
      );
  };

  const problems = () => {
    const state = store.getState();
    return Object.keys(state.errors).length + state.formErrors.length;
  };

  /**
   * The name of the value `event` speaks for, and the control that carries it: a control's own, or
   * a composite control's (a value it announced; focus leaving its trigger or one of its parts).
   */
  const sourceOf = (event: WeiUIEvent): WeiUIEvent | undefined => {
    const source =
      event.target === undefined
        ? undefined
        : formControlOf(event as WeiUIEvent & { relatedTarget?: unknown }, event.currentTarget);
    return source === undefined || source === null ? undefined : { ...event, target: source };
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    registerField: (name, registration) => {
      fields.set(name, registration);
      return () => {
        if (fields.get(name) !== registration) return;
        fields.delete(name);
        // What the field showed goes with it: a renamed or removed field leaves no stale error.
        fieldRuns.delete(name);
        const state = store.getState();
        if (state.errors[name] !== undefined) {
          const errors = { ...state.errors };
          delete errors[name];
          update({ errors });
        }
        setPending(name, false);
      };
    },
    getFieldError: (name) => store.getState().errors[name],
    getFieldPending: (name) => store.getState().pending.includes(name),
    getErrors,
    getSummaryText: () => text.strings().summary(problems(), text.format()),
    checkField,
    validate: (form) => {
      if (isFormLike(form)) formElement = form;
      return checkAll().then((findings) => {
        if (findings === undefined) return { valid: false as const };
        update({ errors: findings.errors, formErrors: findings.formErrors });
        return findings.passed
          ? { valid: true as const, values: findings.output as Output }
          : { valid: false as const };
      });
    },
    reset,
    getFormProps: () => ({
      attributes: {
        ...semanticPart("form", "root"),
        id: ids().root,
        novalidate: true,
        "aria-busy": store.getState().submitting || undefined,
        "data-submit-failed": store.getState().submitFailed ? "" : undefined,
      },
      listeners: {
        submit,
        reset: () => reset(),
        input: (event) => {
          if (isFormLike(event.currentTarget)) formElement = event.currentTarget;
          // A value changes where it is kept: a part of a composite control is not its value.
          const name = formControlName(event.target);
          if (name !== undefined) checkField(name, "change", event);
        },
        focusout: (event) => {
          if (isFormLike(event.currentTarget)) formElement = event.currentTarget;
          const source = sourceOf(event);
          const name = formControlName(source?.target);
          if (source !== undefined && name !== undefined) checkField(name, "blur", source);
        },
      },
    }),
    getSummaryProps: () => ({
      attributes: {
        ...semanticPart("form", "summary"),
        id: ids().part("summary"),
        role: "group",
        "aria-labelledby": ids().part("summary-title"),
        tabindex: -1,
        hidden: problems() === 0 || undefined,
      },
    }),
    getSummaryTitleProps: () => ({
      attributes: { ...semanticPart("form", "summaryTitle"), id: ids().part("summary-title") },
    }),
    getSummaryLinkProps: (name) => ({
      attributes: { ...semanticPart("form", "summaryLink"), href: hrefOf(name) },
      listeners: {
        click: (event) => {
          if (focusFormControl(targetOf(name))) event.preventDefault?.();
        },
      },
    }),
    getStatusProps: () => ({
      attributes: {
        ...semanticPart("form", "status"),
        id: ids().part("status"),
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
  };
}
