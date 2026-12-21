// Generated from packages/core/src/blueprint/components/field.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated c4adf50fb4cdcba2
"use client";
import {
  type FieldController,
  fieldStrings as fieldDefaults,
  messageOf,
  type StandardSchemaV1,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import {
  FieldControllerContext,
  fieldContextValue,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import { useField } from "../../headless/components/Field/use-field";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { holds } from "../../headless/utils/items";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Field gives its parts: a new object each render, so that each reads the controller afresh. */
export const FieldContext = /* @__PURE__ */ createContext<{
  readonly controller: FieldController;
} | null>(null);

export interface FieldProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "disabled" | "error" | "name" | "required" | "success" | "validate" | "validating"
  > {
  /** The error message. A field with one is invalid, and shows it. */
  error?: string;
  /** `true`, or a message: the field reports success. An error takes its place. */
  success?: boolean | string;
  /** A check is pending. */
  validating?: boolean;
  required?: boolean;
  /** Disables the field's control. */
  disabled?: boolean;
  /** The `name` of the field's control: what its form's values and errors are keyed by. */
  name?: string;
  /**
   * What the field's value must be: a Standard Schema (Zod, Valibot, ArkType …). In a form, it is
   * checked with the form; a lone field checks it itself, first as focus leaves the control, then
   * as it changes once it shows an error. An `error` given directly still wins.
   */
  validate?: StandardSchemaV1;
  /** FieldLabel, FieldControl, FieldDescription and validation content for the field. */
  children?: ReactNode;
}

export const Field = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, FieldProps>(function Field(
    {
      error,
      success,
      validating = false,
      required = false,
      disabled = false,
      name,
      validate,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const form = useContext(FormValidationContext);
    useFormValidationState(form);
    const fieldStrings = useGroupStrings("field", fieldDefaults);
    const hasFieldDescription = holds(children, FieldDescription);
    const hasFieldLabel = holds(children, FieldLabel);
    const controller = useField({
      id: rest.id,
      error,
      success,
      validating,
      required,
      disabled,
      hasDescription: hasFieldDescription,
      labelled: hasFieldLabel,
      form,
      name,
      validate,
    });
    const effect0 = name;
    useFollowing(effect0, () => controller.connect());
    return (
      <FieldControllerContext.Provider value={controller}>
        <SharedFieldContext.Provider value={fieldContextValue(controller)}>
          <FieldContext.Provider value={{ controller }}>
            <div
              ref={ref}
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
              className={cn("wui-field", className)}
            >
              {children}
              {controller.getStatus()?.hasError ? (
                <p
                  {...domProps<ComponentPropsWithoutRef<"p">>(controller.getErrorProps())}
                  className="wui-field__error"
                >
                  {controller.getStatus()?.error}
                </p>
              ) : null}
              {!controller.getStatus()?.hasError && controller.getStatus()?.hasSuccessMessage ? (
                <p
                  {...domProps<ComponentPropsWithoutRef<"p">>(controller.getSuccessProps())}
                  className="wui-field__success"
                >
                  {messageOf(success)}
                </p>
              ) : null}
              {controller.getStatus()?.validating ? (
                <p
                  {...domProps<ComponentPropsWithoutRef<"p">>(controller.getValidatingProps())}
                  className="wui-field__validating"
                >
                  {fieldStrings.validating}
                </p>
              ) : null}
            </div>
          </FieldContext.Provider>
        </SharedFieldContext.Provider>
      </FieldControllerContext.Provider>
    );
  }),
  { displayName: "Field" },
);

export interface FieldLabelProps extends Omit<ComponentPropsWithoutRef<"label">, "children"> {
  /** Visible label associated with the field's control. */
  children?: ReactNode;
}

export const FieldLabel = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLabelElement, FieldLabelProps>(function FieldLabel(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(FieldContext), "Field", "FieldLabel");
    const controller = root.controller;
    const labelProps = domProps<ComponentPropsWithoutRef<"label">>(
      controller.getLabelProps(),
      rest,
    );
    return (
      <label
        ref={ref}
        {...labelProps}
        htmlFor={labelProps.htmlFor}
        className={cn("wui-label", className)}
      >
        {children}
        {controller.getStatus()?.required ? (
          <span
            {...domProps<ComponentPropsWithoutRef<"span">>(controller.getRequiredMarkProps())}
            className="wui-label__required"
          >
            {"*"}
          </span>
        ) : null}
      </label>
    );
  }),
  { displayName: "FieldLabel" },
);

export interface FieldDescriptionProps
  extends Omit<ComponentPropsWithoutRef<"p">, "asChild" | "children"> {
  /** Supporting text linked to the field's control. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const FieldDescription = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, FieldDescriptionProps>(function FieldDescription(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(FieldContext), "Field", "FieldDescription");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"p">>(controller.getDescriptionProps(), rest),
      className: cn("wui-field__description", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <p ref={ref} {...elementProps}>
        {children}
      </p>
    );
  }),
  { displayName: "FieldDescription" },
);

/**
 * Wires its single child, a control of any kind, to the field: its ID, what describes it, its
 * validity, disabled and required state. What the child says of itself stands.
 */
export interface FieldControlProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Form control or controls associated with the enclosing field. */
  children?: ReactNode;
}

/**
 * Wires its single child, a control of any kind, to the field: its ID, what describes it, its
 * validity, disabled and required state. What the child says of itself stands.
 */
export const FieldControl = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, FieldControlProps>(function FieldControl(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(FieldContext), "Field", "FieldControl");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getControlWrapperProps(), rest)}
        className={className}
      >
        <Slot {...domProps<ComponentPropsWithoutRef<"div">>(controller.getControlProps())}>
          {children}
        </Slot>
      </div>
    );
  }),
  { displayName: "FieldControl" },
);
