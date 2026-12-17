"use client";
import { type FieldController, fieldDescribedBy } from "@weiui/core";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type LabelHTMLAttributes,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { useField } from "../../headless/components/Field/use-field";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface FieldContextValue {
  fieldId: string;
  descriptionId: string;
  errorId: string;
  successId: string;
  hasDescription: boolean;
  hasError: boolean;
  hasSuccess: boolean;
  required: boolean;
  disabled: boolean;
  validating: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);
// The field's controller, for the parts and the controls that wire themselves to it.
const FieldControllerContext = createContext<FieldController | null>(null);

/** @internal The controller of the enclosing field, for the controls that wire themselves to it. */
export function useFieldController() {
  return useContext(FieldControllerContext);
}

export function useFieldContext() {
  return useContext(FieldContext);
}

export interface FieldProps extends HTMLAttributes<HTMLDivElement> {
  /** Label, input, description, and error children. Order is preserved. */
  children: ReactNode;
  /** Error message. When set, wires `aria-invalid`/`aria-describedby` and renders an alert. */
  error?: string;
  /** Success message. When truthy (and no error), renders a success note and wires `aria-describedby`. */
  success?: boolean | string;
  /** When true, marks the field as validating (pending async check) and renders an inline indicator. */
  validating?: boolean;
  /** Marks the field as required — shown in the label and mirrored to the input. */
  required?: boolean;
  /** Disables the field — propagates `disabled` onto the nested input via context. */
  disabled?: boolean;
}

export const Field = forwardRef<HTMLDivElement, FieldProps>(
  (
    {
      children,
      error,
      success,
      validating = false,
      required = false,
      disabled = false,
      className,
      ...props
    },
    ref,
  ) => {
    // Detect whether a FieldDescription is present so consumers can wire aria-describedby cleanly.
    let hasDescription = false;
    Children.forEach(children, (child) => {
      if (
        isValidElement(child) &&
        (child.type as { displayName?: string })?.displayName === "FieldDescription"
      ) {
        hasDescription = true;
      }
    });

    const field = useField({ error, success, validating, required, disabled, hasDescription });
    const ids = field.getIds();
    const status = field.getStatus();

    return (
      <FieldControllerContext.Provider value={field}>
        <FieldContext.Provider
          value={{
            fieldId: ids.control,
            descriptionId: ids.description,
            errorId: ids.error,
            successId: ids.success,
            hasDescription: status.hasDescription,
            hasError: status.hasError,
            hasSuccess: status.hasSuccess,
            required: status.required,
            disabled: status.disabled,
            validating: status.validating,
          }}
        >
          <div
            ref={ref}
            {...domProps(field.getRootProps(), { className: cn("wui-field", className), ...props })}
          >
            {children}
            {status.hasError && (
              <p {...domProps(field.getErrorProps(), { className: "wui-field__error" })}>{error}</p>
            )}
            {!status.hasError && status.hasSuccessMessage && (
              <p {...domProps(field.getSuccessProps(), { className: "wui-field__success" })}>
                {success as string}
              </p>
            )}
            {status.validating && (
              <p {...domProps(field.getValidatingProps(), { className: "wui-field__validating" })}>
                Validating…
              </p>
            )}
          </div>
        </FieldContext.Provider>
      </FieldControllerContext.Provider>
    );
  },
);
Field.displayName = "Field";

// Field.Label
export const FieldLabel = forwardRef<HTMLLabelElement, HTMLAttributes<HTMLLabelElement>>(
  ({ className, children, ...props }, ref) => {
    const field = useFieldController();
    const own: LabelHTMLAttributes<HTMLLabelElement> = {
      className: cn("wui-label", className),
      ...props,
    };
    const labelProps = field ? domProps(field.getLabelProps(), own) : own;
    return (
      <label ref={ref} {...labelProps} htmlFor={labelProps.htmlFor}>
        {children}
        {field?.getStatus().required && (
          <span {...domProps(field.getRequiredMarkProps(), { className: "wui-label__required" })}>
            *
          </span>
        )}
      </label>
    );
  },
);
FieldLabel.displayName = "FieldLabel";

// Field.Description
export const FieldDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  const field = useFieldController();
  const own = { className: cn("wui-field__description", className), ...props };
  return <p ref={ref} {...(field ? domProps(field.getDescriptionProps(), own) : own)} />;
});
FieldDescription.displayName = "FieldDescription";

/**
 * Computed describedby ID list from Field context plus an existing value.
 * Exported so primitives like Input/Textarea/Select can wire themselves when
 * they are nested inside a Field without a FieldControl wrapper.
 */
export function computeFieldDescribedBy(
  ctx: FieldContextValue | null,
  existing: string | undefined,
): string | undefined {
  return fieldDescribedBy(ctx, existing);
}

// Field.Control — wraps the input and clones its single child with wired ARIA attributes.
export const FieldControl = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ children, className, ...props }, ref) => {
    const field = useFieldController();

    let content: ReactNode = children;
    if (field && isValidElement(children)) {
      const child = children as ReactElement<Record<string, unknown>>;
      const childProps = child.props;
      // What the child already says about itself stands; the field supplies the rest.
      const wired = field.getControlProps({
        id: (childProps.id as string | undefined) ?? undefined,
        describedBy: (childProps["aria-describedby"] as string | undefined) ?? undefined,
      });
      content = cloneElement(
        child,
        domProps(wired, {
          "aria-invalid": childProps["aria-invalid"] ?? undefined,
          disabled: childProps.disabled ?? undefined,
        }),
      );
    }

    const own = { className, ...props };
    return (
      <div ref={ref} {...(field ? domProps(field.getControlWrapperProps(), own) : own)}>
        {content}
      </div>
    );
  },
);
FieldControl.displayName = "FieldControl";
