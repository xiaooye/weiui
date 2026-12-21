import { describe, expect, it, vi } from "vitest";
import {
  announceFormValue,
  createFieldController,
  createFormValidationController,
  FORM_CONTROL_ATTRIBUTE,
  FORM_NAME_ATTRIBUTE,
  fieldValidityProps,
  focusFormControl,
  formControlOf,
  formValueText,
  issueName,
  readFormValues,
  type StandardSchemaV1,
} from "../index";

/*
 * Schemas written by hand to the Standard Schema v1 interface, as Zod or Valibot would produce:
 * the form must need nothing but `~standard`.
 */
interface SignUp {
  email: string;
  age: number;
}

/** The whole form: an email with an @, and an age of 18 or more, read as a number. */
const signUp: StandardSchemaV1<unknown, SignUp> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (input) => {
      const values = input as Record<string, string>;
      const issues: StandardSchemaV1.Issue[] = [];
      if (!String(values.email ?? "").includes("@"))
        issues.push({ message: "Email needs an @", path: ["email"] });
      const age = Number(values.age);
      if (!(age >= 18)) issues.push({ message: "Too young", path: [{ key: "age" }] });
      if (values.email === "taken@example.com") issues.push({ message: "Try another account" });
      return issues.length > 0 ? { issues } : { value: { email: values.email ?? "", age } };
    },
  },
};

/** A username check that asks a server: it answers when `answer` is called. */
function serverSchema() {
  const calls: { value: unknown; answer: (taken: boolean) => void }[] = [];
  const schema: StandardSchemaV1<unknown, string> = {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) =>
        new Promise((resolve) => {
          calls.push({
            value,
            answer: (taken) =>
              resolve(taken ? { issues: [{ message: "Taken" }] } : { value: String(value) }),
          });
        }),
    },
  };
  return { schema, calls };
}

interface FakeControl {
  name: string;
  id?: string;
  type?: string;
  value: string;
  checked?: boolean;
  required?: boolean;
  validity?: Record<string, boolean>;
  willValidate?: boolean;
  form?: unknown;
  focus: ReturnType<typeof vi.fn>;
}

/** A form of plain controls; `required` ones report `valueMissing` while empty. */
function fakeForm(controls: Omit<FakeControl, "focus">[]) {
  const elements: FakeControl[] = controls.map((control) => ({ ...control, focus: vi.fn() }));
  const form = { elements, requestSubmit: vi.fn() };
  for (const control of elements) {
    control.form = form;
    Object.defineProperty(control, "validity", {
      get: () =>
        control.required && control.value === ""
          ? { valid: false, valueMissing: true }
          : { valid: true },
    });
  }
  const named = (name: string) => elements.find((control) => control.name === name) as FakeControl;
  return { form, named };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function submitEvent(form: unknown) {
  return { currentTarget: form, target: form, preventDefault: vi.fn() };
}

function typeInto(control: FakeControl, value: string) {
  control.value = value;
  return { target: control, currentTarget: control.form };
}

describe("form validation", () => {
  it("reads values as FormData would: checked boxes only, a repeated name as a list", () => {
    const { form } = fakeForm([
      { name: "email", value: "a@b.c" },
      { name: "tags", type: "checkbox", value: "x", checked: true },
      { name: "tags", type: "checkbox", value: "y", checked: true },
      { name: "tags", type: "checkbox", value: "z", checked: false },
      { name: "go", type: "submit", value: "" },
    ]);
    expect(readFormValues(form)).toEqual({ email: "a@b.c", tags: ["x", "y"] });
  });

  it("names an issue by its path, keys and segments alike", () => {
    expect(issueName({ message: "", path: ["address", { key: "city" }, 0] })).toBe(
      "address.city.0",
    );
    expect(issueName({ message: "" })).toBeUndefined();
  });

  it("says nothing while a form is first filled in, and checks everything on submit", async () => {
    const { form, named } = fakeForm([
      { name: "email", id: "email-input", value: "" },
      { name: "age", value: "" },
    ]);
    const onValidSubmit = vi.fn();
    const onInvalidSubmit = vi.fn();
    const c = createFormValidationController({
      id: "signup",
      schema: signUp,
      onValidSubmit,
      onInvalidSubmit,
    });
    const listeners = c.getFormProps().listeners;
    listeners?.input?.(typeInto(named("email"), "nope"));
    listeners?.focusout?.({ target: named("email") });
    expect(c.getState().errors).toEqual({});

    const event = submitEvent(form);
    listeners?.submit?.(event);
    await flush();
    expect(event.preventDefault).toHaveBeenCalled();
    expect(c.getState().errors).toEqual({ email: "Email needs an @", age: "Too young" });
    expect(c.getState().submitFailed).toBe(true);
    expect(named("email").focus).toHaveBeenCalledTimes(1);
    expect(named("age").focus).not.toHaveBeenCalled();
    expect(c.getState().announcement).toBe("There are 2 problems");
    expect(c.getSummaryText()).toBe("There are 2 problems");
    expect(c.getErrors()).toEqual([
      { name: "email", message: "Email needs an @", href: "#email-input" },
      { name: "age", message: "Too young", href: undefined },
    ]);
    expect(onInvalidSubmit).toHaveBeenCalledWith(c.getState().errors);
    expect(onValidSubmit).not.toHaveBeenCalled();
  });

  it("checks a field again as it changes once a submit has failed, and submits typed values", async () => {
    const { form, named } = fakeForm([
      { name: "email", value: "" },
      { name: "age", value: "17" },
    ]);
    const onValidSubmit = vi.fn<(values: SignUp, details: { submitter: unknown }) => void>();
    const c = createFormValidationController({ id: "f", schema: signUp, onValidSubmit });
    const listeners = c.getFormProps().listeners;
    listeners?.submit?.(submitEvent(form));
    await flush();
    listeners?.input?.(typeInto(named("email"), "me@example.com"));
    // Rewarded at once: the email's error leaves, the age's stays until it is touched.
    expect(c.getState().errors).toEqual({ age: "Too young" });
    listeners?.input?.(typeInto(named("age"), "30"));
    expect(c.getState().errors).toEqual({});
    listeners?.submit?.(submitEvent(form));
    await flush();
    expect(onValidSubmit).toHaveBeenCalledWith(
      { email: "me@example.com", age: 30 },
      {
        submitter: undefined,
      },
    );
    expect(c.getState().submitFailed).toBe(false);
  });

  it("puts an issue with no path on the form, and counts it", async () => {
    const { form } = fakeForm([
      { name: "email", value: "taken@example.com" },
      { name: "age", value: "40" },
    ]);
    const c = createFormValidationController({ id: "f", schema: signUp, onValidSubmit: vi.fn() });
    c.getFormProps().listeners?.submit?.(submitEvent(form));
    await flush();
    expect(c.getState().formErrors).toEqual(["Try another account"]);
    expect(c.getState().announcement).toBe("There is 1 problem");
    expect(c.getSummaryProps().attributes?.hidden).toBeUndefined();
  });

  it("merges the platform's constraints in, worded by the strings table, first", async () => {
    const { form, named } = fakeForm([
      { name: "email", value: "", required: true },
      { name: "age", value: "20" },
    ]);
    const c = createFormValidationController({
      id: "f",
      schema: signUp,
      onValidSubmit: vi.fn(),
      strings: { valueMissing: "Bitte ausfüllen." },
    });
    expect(c.getFormProps().attributes?.novalidate).toBe(true);
    c.getFormProps().listeners?.submit?.(submitEvent(form));
    await flush();
    expect(c.getFieldError("email")).toBe("Bitte ausfüllen.");
    named("email").value = "x@y.z";
    const off = createFormValidationController({ id: "g", nativeConstraints: false });
    named("email").value = "";
    expect(await off.validate(form)).toEqual({ valid: true, values: { email: "", age: "20" } });
  });

  it("checks a field's own schema against its own value", async () => {
    const { form, named } = fakeForm([{ name: "code", value: "abc" }]);
    const c = createFormValidationController({ id: "f", onValidSubmit: vi.fn() });
    c.registerField("code", {
      controlId: "code-control",
      schema: {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            /^\d+$/.test(String(value)) ? { value } : { issues: [{ message: "Digits only" }] },
        },
      },
    });
    c.getFormProps().listeners?.submit?.(submitEvent(form));
    await flush();
    expect(c.getErrors()).toEqual([
      { name: "code", message: "Digits only", href: "#code-control" },
    ]);
    c.getFormProps().listeners?.input?.(typeInto(named("code"), "123"));
    expect(c.getFieldError("code")).toBeUndefined();
  });

  it("leaves a field pending while an async check runs, and drops a stale answer", async () => {
    const { form, named } = fakeForm([{ name: "user", value: "ann" }]);
    const { schema, calls } = serverSchema();
    const c = createFormValidationController({ id: "f", onValidSubmit: vi.fn() });
    c.registerField("user", { schema });
    const listeners = c.getFormProps().listeners;

    listeners?.submit?.(submitEvent(form));
    expect(c.getState().submitting).toBe(true);
    expect(c.getFormProps().attributes?.["aria-busy"]).toBe(true);
    calls[0]?.answer(true);
    await flush();
    expect(c.getState().submitting).toBe(false);
    expect(c.getFieldError("user")).toBe("Taken");

    listeners?.input?.(typeInto(named("user"), "anna"));
    listeners?.input?.(typeInto(named("user"), "annabel"));
    expect(c.getFieldPending("user")).toBe(true);
    // The second question is answered first; the first one's late answer must not win.
    calls[2]?.answer(false);
    await flush();
    expect(c.getFieldError("user")).toBeUndefined();
    calls[1]?.answer(true);
    await flush();
    expect(c.getFieldError("user")).toBeUndefined();
    expect(c.getFieldPending("user")).toBe(false);
  });

  it("hands a passing form to the platform when no one takes its values", async () => {
    const { form } = fakeForm([{ name: "email", value: "a@b.c" }]);
    const c = createFormValidationController({ id: "f" });
    const submit = c.getFormProps().listeners?.submit;
    const first = submitEvent(form);
    submit?.(first);
    await flush();
    expect(form.requestSubmit).toHaveBeenCalledTimes(1);
    // The submit that requestSubmit fires goes through untouched.
    const second = submitEvent(form);
    submit?.(second);
    expect(second.preventDefault).not.toHaveBeenCalled();
  });

  it("checks a lone field first as focus leaves it, when asked to", () => {
    const c = createFormValidationController({ id: "f", firstCheck: "blur" });
    c.registerField("name", {
      schema: {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) => (value ? { value } : { issues: [{ message: "Needed" }] }),
        },
      },
    });
    const control = { name: "name", value: "" };
    c.checkField("name", "change", { target: control });
    expect(c.getFieldError("name")).toBeUndefined();
    c.checkField("name", "blur", { target: control });
    expect(c.getFieldError("name")).toBe("Needed");
    c.checkField("name", "change", { target: control }, "Ann");
    expect(c.getFieldError("name")).toBeUndefined();
  });

  it("links each summary entry to its control, and focuses it", async () => {
    const { form, named } = fakeForm([{ name: "email", id: "e", value: "", required: true }]);
    const c = createFormValidationController({ id: "f", onValidSubmit: vi.fn() });
    c.getFormProps().listeners?.submit?.(submitEvent(form));
    await flush();
    const link = c.getSummaryLinkProps("email");
    expect(link.attributes?.href).toBe("#e");
    const click = { preventDefault: vi.fn() };
    link.listeners?.click?.(click);
    expect(click.preventDefault).toHaveBeenCalled();
    expect(named("email").focus).toHaveBeenCalledTimes(2);
    expect(c.getSummaryProps().attributes).toMatchObject({
      role: "group",
      "aria-labelledby": "f-summary-title",
      tabindex: -1,
    });
    expect(c.getStatusProps().attributes).toMatchObject({ role: "status", "aria-live": "polite" });
    c.getFormProps().listeners?.reset?.({});
    expect(c.getState()).toMatchObject({ submitFailed: false, errors: {}, announcement: "" });
  });

  it("gives a field's control aria-errormessage, and its error no alert when the form speaks", () => {
    const field = createFieldController({ id: "x", error: "Bad", announceError: false });
    expect(field.getControlProps().attributes).toMatchObject({
      "aria-invalid": true,
      "aria-errormessage": "x-error",
    });
    expect(field.getErrorProps().attributes?.role).toBeUndefined();
    expect(createFieldController({ id: "x", error: "Bad" }).getErrorProps().attributes?.role).toBe(
      "alert",
    );
  });

  describe("a composite control (a value kept in hidden inputs)", () => {
    /** An element of the fake page: found by ID, focusable or not, holding others. */
    interface FakeElement {
      id: string;
      tabIndex: number;
      focus: ReturnType<typeof vi.fn>;
      parts: FakeElement[];
      contains(other: unknown): boolean;
      querySelector(selector: string): FakeElement | null;
    }
    function element(id: string, tabIndex: number, parts: FakeElement[] = []): FakeElement {
      return {
        id,
        tabIndex,
        focus: vi.fn(),
        parts,
        contains(other) {
          return other === this || parts.some((part) => part === other || part.contains(other));
        },
        // The part the keyboard lands on: the roving one.
        querySelector: (selector) =>
          selector.startsWith('[tabindex="0"]')
            ? (parts.find((part) => part.tabIndex === 0) ?? null)
            : null,
      };
    }

    /**
     * A select's form: its trigger, a named hidden input that carries the value, and the unnamed
     * input that says it is required — both pointing at the trigger.
     */
    function compositeForm(control: FakeElement, name = "fruit") {
      const byId = new Map([[control.id, control]]);
      const ownerDocument = { getElementById: (id: string) => byId.get(id) ?? null };
      const attributes = (own: Record<string, string>) => (key: string) => own[key] ?? null;
      const hidden = {
        name,
        type: "hidden",
        value: "",
        focus: vi.fn(),
        ownerDocument,
        getAttribute: attributes({ [FORM_CONTROL_ATTRIBUTE]: control.id }),
      };
      const anchor = {
        name: "",
        type: "text",
        value: "",
        focus: vi.fn(),
        ownerDocument,
        getAttribute: attributes({
          [FORM_CONTROL_ATTRIBUTE]: control.id,
          [FORM_NAME_ATTRIBUTE]: name,
        }),
        get validity() {
          return anchor.value === "" ? { valid: false, valueMissing: true } : { valid: true };
        },
      };
      const form = {
        elements: [hidden, anchor],
        requestSubmit: vi.fn(),
        querySelectorAll: (selector: string) =>
          selector === `[${FORM_CONTROL_ATTRIBUTE}]` ? [hidden, anchor] : [],
      };
      for (const input of [hidden, anchor]) Object.assign(input, { form });
      /** The select changes its value: both inputs hold it, and the unnamed one announces it. */
      const choose = (value: string) => {
        hidden.value = value;
        anchor.value = value;
        return { target: anchor, currentTarget: form };
      };
      return { form, hidden, anchor, choose };
    }

    it("is required through its unnamed input, focused at its trigger, linked to its trigger", async () => {
      const trigger = element("fruit-trigger", 0);
      const { form, hidden } = compositeForm(trigger);
      const c = createFormValidationController({ id: "f", onValidSubmit: vi.fn() });
      c.getFormProps().listeners?.submit?.(submitEvent(form));
      await flush();
      expect(c.getFieldError("fruit")).toBe("Fill in this field.");
      // The trigger takes focus, never the hidden input nobody can see.
      expect(trigger.focus).toHaveBeenCalledTimes(1);
      expect(hidden.focus).not.toHaveBeenCalled();
      expect(c.getErrors()).toEqual([
        { name: "fruit", message: "Fill in this field.", href: "#fruit-trigger" },
      ]);
      const click = { preventDefault: vi.fn() };
      c.getSummaryLinkProps("fruit").listeners?.click?.(click);
      expect(trigger.focus).toHaveBeenCalledTimes(2);
      expect(click.preventDefault).toHaveBeenCalled();
    });

    it("is checked again on every value it announces once a submit has failed", async () => {
      const { form, choose } = compositeForm(element("fruit-trigger", 0));
      const c = createFormValidationController({
        id: "f",
        onValidSubmit: vi.fn(),
        schema: {
          "~standard": {
            version: 1,
            vendor: "test",
            validate: (input) =>
              (input as FormValuesLike).fruit === "apple"
                ? { value: input }
                : { issues: [{ message: "Apples only", path: ["fruit"] }] },
          },
        },
      });
      const listeners = c.getFormProps().listeners;
      // Before a submit, a change says nothing.
      listeners?.input?.(choose("pear"));
      expect(c.getFieldError("fruit")).toBeUndefined();
      listeners?.submit?.(submitEvent(form));
      await flush();
      expect(c.getFieldError("fruit")).toBe("Apples only");
      listeners?.input?.(choose("apple"));
      expect(c.getFieldError("fruit")).toBeUndefined();
      listeners?.input?.(choose("plum"));
      expect(c.getFieldError("fruit")).toBe("Apples only");
    });

    it("focuses the part of a group the keyboard lands on, when the group takes no focus", async () => {
      const second = element("star-2", 0);
      const group = element("rating", -1, [element("star-1", -1), second]);
      const { form } = compositeForm(group, "stars");
      const c = createFormValidationController({ id: "f", onValidSubmit: vi.fn() });
      c.getFormProps().listeners?.submit?.(submitEvent(form));
      await flush();
      expect(second.focus).toHaveBeenCalledTimes(1);
      expect(group.focus).not.toHaveBeenCalled();
    });

    it("hears focus leave the control as a blur of its value, and not a move within it", () => {
      const [first, second] = [element("star-1", 0), element("star-2", -1)];
      const group = element("rating", -1, [first, second]);
      const { form, choose } = compositeForm(group, "stars");
      const c = createFormValidationController({ id: "f", firstCheck: "blur" });
      const focusout = c.getFormProps().listeners?.focusout;
      // A value of nothing: the unnamed input is required.
      choose("");
      focusout?.({ target: first, relatedTarget: second, currentTarget: form } as never);
      expect(c.getFieldError("stars")).toBeUndefined();
      focusout?.({ target: second, relatedTarget: null, currentTarget: form } as never);
      expect(c.getFieldError("stars")).toBe("Fill in this field.");
      expect(formControlOf({ target: second, relatedTarget: first }, form)).toBeNull();
      expect(formControlOf({ target: { localName: "input" } }, form)).toBeUndefined();
      expect(formControlOf({ target: { name: "plain" } }, form)).toEqual({ name: "plain" });
    });
  });

  it("takes a field's error away with its registration, and reads its schema at each check", () => {
    let schema: StandardSchemaV1 | undefined = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: (value) => (value ? { value } : { issues: [{ message: "Needed" }] }),
      },
    };
    const c = createFormValidationController({ id: "f", firstCheck: "blur" });
    const unregister = c.registerField("name", {
      get schema() {
        return schema;
      },
    });
    const control = { name: "name", value: "" };
    c.checkField("name", "blur", { target: control });
    expect(c.getFieldError("name")).toBe("Needed");
    // The schema is gone: nothing left to fail.
    schema = undefined;
    c.checkField("name", "change", { target: control });
    expect(c.getFieldError("name")).toBeUndefined();
    schema = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: () => ({ issues: [{ message: "Never" }] }),
      },
    };
    c.checkField("name", "blur", { target: control });
    expect(c.getFieldError("name")).toBe("Never");
    unregister();
    expect(c.getFieldError("name")).toBeUndefined();
  });

  it("announces a composite control's value as an input event that bubbles", () => {
    const dispatchEvent = vi.fn();
    const input = { dispatchEvent, ownerDocument: { defaultView: { Event } } };
    announceFormValue(input);
    const event = dispatchEvent.mock.calls[0]?.[0] as Event;
    expect(event.type).toBe("input");
    expect(event.bubbles).toBe(true);
    // Nothing to dispatch on, nothing done.
    expect(() => announceFormValue(undefined)).not.toThrow();
    expect(focusFormControl(undefined)).toBe(false);
  });

  it("gives a composite control's trigger its field's verdict, keeping its own ID and description", () => {
    const own = { attributes: { id: "t", "aria-describedby": "hint", disabled: true } };
    const field = createFieldController({ id: "x", error: "Bad" });
    expect(fieldValidityProps(own, field).attributes).toEqual({
      id: "t",
      disabled: true,
      "aria-describedby": "hint x-error",
      "aria-invalid": true,
      "aria-errormessage": "x-error",
    });
    // No field: the form's verdict alone.
    expect(fieldValidityProps(own, null, true).attributes?.["aria-invalid"]).toBe(true);
    expect(fieldValidityProps(own, null).attributes?.["aria-invalid"]).toBeUndefined();
  });

  it("names a composite control by its field's label: a button with what it shows, others alone", () => {
    const field = createFieldController({ id: "x", labelled: true });
    const named = (own: Parameters<typeof fieldValidityProps>[0]) =>
      fieldValidityProps(own, field).attributes?.["aria-labelledby"];
    // A trigger shows its value: the label, then the trigger's own content.
    expect(named({ attributes: { id: "t", type: "button" } })).toBe("x-label t");
    expect(named({ attributes: { id: "t", role: "button" } })).toBe("x-label t");
    // A part with a name of its own that says more (a date field's segment) keeps it, after the label.
    expect(named({ attributes: { id: "s", role: "spinbutton", "aria-label": "Month" } })).toBe(
      "x-label s",
    );
    // A name that was only the component's default (a slider's "Value") gives way to the label.
    expect(
      named({ attributes: { id: "s", role: "slider", "aria-label": "Value" }, defaultName: true }),
    ).toBe("x-label");
    // A control with no name of its own, and one with no ID to refer to.
    expect(named({ attributes: { id: "c", role: "combobox" } })).toBe("x-label");
    expect(named({ attributes: { role: "spinbutton", "aria-label": "Month" } })).toBeUndefined();
    // The consumer's own aria-labelledby stays, and a field with no label names nothing.
    expect(named({ attributes: { id: "t", type: "button", "aria-labelledby": "mine" } })).toBe(
      "mine",
    );
    expect(
      fieldValidityProps(
        { attributes: { id: "t", type: "button" } },
        createFieldController({ id: "y" }),
      ).attributes?.["aria-labelledby"],
    ).toBeUndefined();
  });
});

type FormValuesLike = Record<string, unknown>;

describe("formValueText", () => {
  it("joins a list with commas and writes anything else as text", () => {
    expect(formValueText([20, 80])).toBe("20,80");
    expect(formValueText(5)).toBe("5");
    expect(formValueText(undefined)).toBe("");
  });
});
