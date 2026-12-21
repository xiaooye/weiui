import { describe, expect, it } from "vitest";
import {
  createChoiceController,
  createFieldController,
  createFormValidationController,
  flagOf,
  messageOf,
  type StandardSchemaV1,
} from "../index";

describe("field: IDs and relationships", () => {
  it("derives the IDs of the control, description and messages from the field's ID", () => {
    const field = createFieldController({ id: "f" });
    expect(field.getIds()).toEqual({
      control: "f-input",
      description: "f-desc",
      error: "f-error",
      label: "f-label",
      success: "f-success",
    });
    expect(field.getLabelProps().attributes?.for).toBe("f-input");
    expect(field.getDescriptionProps().attributes?.id).toBe("f-desc");
    expect(field.getErrorProps().attributes).toMatchObject({ id: "f-error", role: "alert" });
    expect(field.getSuccessProps().attributes?.id).toBe("f-success");
    expect(field.getControlProps().attributes?.id).toBe("f-input");
  });

  it("reads its options each time it is asked", () => {
    let id = "a";
    let error: string | undefined;
    const field = createFieldController({ id: () => id, error: () => error });
    expect(field.getControlProps().attributes).toMatchObject({ id: "a-input" });
    id = "b";
    error = "Required";
    expect(field.getControlProps().attributes).toMatchObject({
      id: "b-input",
      "aria-invalid": true,
      "aria-describedby": "b-error",
    });
  });

  it("lists what describes the control: the owner's IDs, then description, error, success", () => {
    const field = createFieldController({ id: "f", hasDescription: true, error: "Bad" });
    expect(field.describedBy("mine")).toBe("mine f-desc f-error");
    expect(field.describedBy()).toBe("f-desc f-error");
    const success = createFieldController({ id: "f", success: "Fine" });
    expect(success.describedBy("mine")).toBe("mine f-success");
    expect(createFieldController({ id: "f" }).describedBy()).toBeUndefined();
    expect(createFieldController({ id: "f" }).describedBy("mine")).toBe("mine");
  });

  it("lets an error take the place of success", () => {
    const field = createFieldController({ id: "f", error: "Bad", success: "Fine" });
    expect(field.getStatus()).toMatchObject({ hasError: true, hasSuccess: false });
    expect(field.describedBy()).toBe("f-error");
  });

  it("counts `success: true` as success without a message to show", () => {
    const status = createFieldController({ id: "f", success: true }).getStatus();
    expect(status).toMatchObject({ hasSuccess: true, hasSuccessMessage: false });
    expect(createFieldController({ id: "f", success: "" }).getStatus().hasSuccess).toBe(false);
  });
});

describe("field: the control", () => {
  it("is invalid and disabled as the field says", () => {
    const field = createFieldController({ id: "f", error: "Bad", disabled: true });
    expect(field.getControlProps().attributes).toMatchObject({
      "aria-invalid": true,
      disabled: true,
    });
    const plain = createFieldController({ id: "f" });
    expect(plain.getControlProps().attributes).toMatchObject({
      "aria-invalid": undefined,
      disabled: undefined,
    });
  });

  it("lets the owner of the control say otherwise", () => {
    const field = createFieldController({ id: "f", error: "Bad", disabled: true });
    expect(
      field.getControlProps({ id: "mine", invalid: false, disabled: false, describedBy: "x" })
        .attributes,
    ).toMatchObject({
      id: "mine",
      "aria-invalid": undefined,
      disabled: undefined,
      "aria-describedby": "x f-error",
    });
    expect(
      createFieldController({ id: "f" }).getControlProps({ invalid: true }).attributes,
    ).toMatchObject({ "aria-invalid": true });
  });
});

describe("field: parts", () => {
  it("flags its state on the root and on the control's wrapper", () => {
    const field = createFieldController({
      id: "f",
      error: "Bad",
      validating: true,
      disabled: true,
    });
    expect(field.getRootProps().attributes).toMatchObject({
      "data-wui-component": "field",
      "data-part": "root",
      "data-disabled": "",
      "data-validating": "",
      "data-invalid": "",
      "data-success": undefined,
    });
    expect(field.getControlWrapperProps().attributes).toMatchObject({
      "data-invalid": "",
      "data-disabled": "",
    });
    const ok = createFieldController({ id: "f", success: "Fine" });
    expect(ok.getRootProps().attributes).toMatchObject({
      "data-success": "",
      "data-invalid": undefined,
    });
    expect(ok.getControlWrapperProps().attributes?.["data-disabled"]).toBeUndefined();
  });

  it("hides the required mark from assistive technology, and announces validation politely", () => {
    const field = createFieldController({ id: "f", required: true });
    expect(field.getStatus().required).toBe(true);
    expect(field.getRequiredMarkProps().attributes?.["aria-hidden"]).toBe(true);
    expect(field.getValidatingProps().attributes?.["aria-live"]).toBe("polite");
  });

  it("makes the control of a required field required, unless its owner says otherwise", () => {
    const field = createFieldController({ id: "f", required: true });
    expect(field.getControlProps().attributes?.required).toBe(true);
    expect(field.getControlProps({ required: false }).attributes?.required).toBeUndefined();
    const optional = createFieldController({ id: "g" });
    expect(optional.getControlProps().attributes?.required).toBeUndefined();
  });
});

/** A schema that wants a value: what the field's own check reads. */
const filled: StandardSchemaV1<unknown, string> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (value) =>
      value === "" ? { issues: [{ message: "Required" }] } : { value: value as string },
  },
};

/** An input-like target an event comes from. */
const control = (value: string) => ({ tagName: "INPUT", value });

describe("field: its own check, and its form's", () => {
  it("checks a lone field's value as focus leaves its control, and says so to subscribers", async () => {
    const field = createFieldController({ id: "f", validate: filled });
    const release = field.connect();
    let heard = 0;
    field.subscribe(() => heard++);
    const target = control("");
    field.getRootProps().listeners?.focusout?.({ target, currentTarget: {} });
    await Promise.resolve();
    await Promise.resolve();
    expect(field.getStatus().hasError).toBe(true);
    expect(field.getControlProps().attributes?.["aria-invalid"]).toBe(true);
    expect(heard).toBeGreaterThan(0);
    // An error its owner gives wins; taking the check away leaves nothing behind.
    release();
    expect(field.getStatus().hasError).toBe(false);
  });

  it("shows its form's error for its name, which the form announces itself", () => {
    const form = createFormValidationController({ id: "form" });
    const field = createFieldController({ id: "f", form, name: "email" });
    const release = field.connect();
    expect(field.getErrorProps().attributes?.role).toBeUndefined();
    expect(field.getStatus().hasError).toBe(false);
    release();
  });

  it("gives its control ID, state and describing IDs to a choice inside it", () => {
    const field = createFieldController({ id: "f", error: "Wrong", disabled: true });
    const choice = createChoiceController({
      id: "c",
      component: "checkbox",
      control: "input",
      field,
    });
    const input = choice.getInputProps().attributes;
    expect(input?.id).toBe("f-input");
    expect(input?.disabled).toBe(true);
    expect(input?.["aria-invalid"]).toBe(true);
    expect(input?.["aria-describedby"]).toBe("f-error");
  });
});

describe("a validity given as a flag or a message", () => {
  it("reads the flag and the message", () => {
    expect(flagOf(true)).toBe(true);
    expect(flagOf(false)).toBe(false);
    expect(flagOf("Wrong")).toBe(true);
    expect(flagOf("")).toBeUndefined();
    expect(flagOf(undefined)).toBeUndefined();
    expect(messageOf("Wrong")).toBe("Wrong");
    expect(messageOf(true)).toBeUndefined();
    expect(messageOf("")).toBeUndefined();
  });
});
