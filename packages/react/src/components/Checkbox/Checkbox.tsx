// Generated from packages/core/src/blueprint/components/checkbox.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6e92235157cd97b0
"use client";
import { type ChoiceController, flagOf, messageOf, resetChoiceInput } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useCheckbox } from "../../headless/components/Checkbox/use-checkbox";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import { useControlLabelRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useDomProperties } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Checkbox gives its parts: a new object each render, so that each reads the controller afresh. */
const CheckboxContext = /* @__PURE__ */ createContext<{
  readonly controller: ChoiceController;
} | null>(null);

/** The classes of Checkbox's variants, by prop and value. */
const checkboxVariants = {
  size: { sm: "wui-checkbox--sm", md: "", lg: "wui-checkbox--lg" },
  color: {
    primary: "",
    success: "wui-checkbox--color-success",
    warning: "wui-checkbox--color-warning",
    destructive: "wui-checkbox--color-destructive",
  },
} as const;

export interface CheckboxProps
  extends Omit<
    ComponentPropsWithoutRef<"input">,
    | "checked"
    | "children"
    | "color"
    | "defaultChecked"
    | "defaultIndeterminate"
    | "description"
    | "disabled"
    | "error"
    | "indeterminate"
    | "invalid"
    | "label"
    | "onCheckedChange"
    | "size"
    | "wrap"
  > {
  /**
   * The owner's checked, while it holds one: shown as given, and changes are only reported. With
   * `onCheckedChange`, the owner holds it.
   */
  checked?: boolean;
  /** The checked at first, while it holds its own state. */
  defaultChecked?: boolean;
  /** A checkbox's mixed state at first, while the controller holds it. */
  defaultIndeterminate?: boolean;
  /**
   * The owner's mixed state, for an owner that holds it. A toggle leaves the mixed state for
   * "checked", and reports that through `onCheckedChange`: clearing it is then the owner's to do. A
   * switch has no mixed state, and ignores this.
   */
  indeterminate?: boolean;
  /** Without a say, its field's. */
  disabled?: boolean;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file
   * name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** Marks the checkbox invalid. Without it, its Field's error state, else its own `error`. */
  invalid?: boolean;
  /** Text under the label that describes the checkbox; the `description` slot can stand in for it. */
  description?: string | ReactNode;
  /** Marks the checkbox invalid; a message is shown under the label and describes the checkbox. */
  error?: boolean | string;
  /** @remarks Size of the checkbox indicator. */
  size?: "sm" | "md" | "lg";
  /** @remarks Semantic color of the checked indicator. */
  color?: "primary" | "success" | "warning" | "destructive";
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: {
        checked: ReturnType<ChoiceController["isChecked"]>;
        indeterminate: ReturnType<ChoiceController["isIndeterminate"]>;
      }) => ReactNode);
}

export const Checkbox = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
    {
      checked,
      defaultChecked = false,
      defaultIndeterminate = false,
      indeterminate,
      disabled,
      label,
      wrap,
      invalid,
      description,
      error,
      size: suppliedSize,
      color: suppliedColor,
      onCheckedChange,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Checkbox;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const color = suppliedColor === undefined ? (configured?.color ?? "primary") : suppliedColor;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const inputRef = useRef<HTMLInputElement>(null);
    useOwnerHeldDiagnostics(
      "Checkbox",
      { checked, onChange: rest.onChange, onCheckedChange, disabled },
      [["checked", ["onChange", "onCheckedChange"]]],
    );
    const controller = useCheckbox({
      diagnostics: false,
      id: rest.id,
      checked,
      defaultChecked,
      onCheckedChange,
      defaultIndeterminate,
      indeterminate,
      disabled,
      invalid: invalid ?? (field != null ? undefined : flagOf(error)),
      field,
    });
    useDomProperties(inputRef, {
      checked: controller.isChecked(),
      indeterminate: controller.isIndeterminate(),
    });
    useFormReset(inputRef, () =>
      resetChoiceInput(
        controller.reset,
        controller.isChecked,
        controller.isIndeterminate,
        inputRef.current,
      ),
    );
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, inputRef), [ref]);
    const labelRef = useControlLabelRef<HTMLInputElement>("Checkbox", setRef);
    const content =
      typeof children === "function"
        ? children({ checked: controller.isChecked(), indeterminate: controller.isIndeterminate() })
        : children;
    const labelProps = domProps<ComponentPropsWithoutRef<"label">>(controller.getLabelProps());
    return (
      <CheckboxContext.Provider value={{ controller }}>
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            style: { ...style },
          })}
          className={cn(
            "wui-checkbox",
            checkboxVariants.size[size],
            checkboxVariants.color[color],
            className,
          )}
        >
          <div className="wui-checkbox__row">
            <input
              ref={labelRef}
              {...domProps<ComponentPropsWithoutRef<"input">>(
                controller.getInputProps({
                  description: description != null || description != null,
                  error: messageOf(error) != null,
                  describedBy: { before: attrAriaDescribedby },
                }),
                rest,
              )}
              className="wui-checkbox__input"
            />
            {children != null || label != null ? (
              <label
                {...labelProps}
                htmlFor={labelProps.htmlFor}
                className={cn(
                  "wui-checkbox__label",
                  wrap === "anywhere" && "wui-wrap-anywhere",
                  wrap === "pre-wrap" && "wui-wrap-pre",
                )}
              >
                {content ?? label}
              </label>
            ) : null}
          </div>
          {description != null || description != null ? (
            <p
              {...domProps<ComponentPropsWithoutRef<"p">>(controller.getDescriptionProps())}
              className="wui-checkbox__description"
            >
              {description ?? description}
            </p>
          ) : null}
          {messageOf(error) != null ? (
            <p
              {...domProps<ComponentPropsWithoutRef<"p">>(controller.getErrorProps())}
              className="wui-checkbox__error"
            >
              {messageOf(error)}
            </p>
          ) : null}
        </div>
      </CheckboxContext.Provider>
    );
  }),
  { displayName: "Checkbox" },
);
