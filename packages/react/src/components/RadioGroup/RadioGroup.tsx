// Generated from packages/core/src/blueprint/components/radio-group.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 122f0a6bcddb99ab
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type RadioGroupController,
  type RadioGroupOrientation,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useRadioGroup } from "../../headless/components/RadioGroup/use-radio-group";
import { useControlLabelRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What RadioGroup gives its parts: a new object each render, so that each reads the controller afresh. */
const RadioGroupContext = /* @__PURE__ */ createContext<{
  readonly controller: RadioGroupController;
  readonly defaultValue: string | undefined;
} | null>(null);

/** The classes of RadioGroup's variants, by prop and value. */
const radioGroupVariants = {
  size: { sm: "wui-radio-group--sm", md: "", lg: "wui-radio-group--lg" },
} as const;

export interface RadioGroupProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "disabled"
    | "invalid"
    | "name"
    | "onValueChange"
    | "orientation"
    | "required"
    | "size"
    | "value"
  > {
  /** The `name` every radio shares, for forms. The group's ID when absent. */
  name?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** How the items are laid out. */
  orientation?: RadioGroupOrientation;
  /** Disables every item that does not set its own `disabled`. */
  disabled?: boolean;
  /** Marks the group required (`aria-required` on the radiogroup). */
  required?: boolean;
  /** Marks the group invalid (`aria-invalid` on the radiogroup, `data-invalid` on the items). */
  invalid?: boolean;
  /** @remarks Size of the radio indicators in the group. */
  size?: "sm" | "md" | "lg";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Its content, or a function of what it gives its content. */
  children?: ReactNode | ((scope: { value: string }) => ReactNode);
}

export const RadioGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
    {
      name,
      value,
      defaultValue,
      orientation = "horizontal",
      disabled = false,
      required = false,
      invalid = false,
      size: suppliedSize,
      onValueChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.RadioGroup;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const form = useContext(FormValidationContext);
    useFormValidationState(form);
    const elementRef = useRef<HTMLDivElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useRadioGroup({
      id: rest.id,
      name,
      value,
      defaultValue,
      onValueChange,
      orientation,
      disabled,
      required,
      invalid,
    });
    useFormReset(elementRef, () => controller.syncValue(defaultValue ?? ""));
    const effect0 = value ?? controller.getState().value ?? "";
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const content =
      typeof children === "function"
        ? children({ value: value ?? controller.getState().value })
        : children;
    return (
      <RadioGroupContext.Provider value={{ controller, defaultValue: defaultValue }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(
            fieldValidityProps(controller.getRootProps(), field, formFieldInvalid(form, name)),
            rest,
          )}
          className={cn(
            "wui-radio-group",
            orientation === "vertical" && "wui-radio-group--vertical",
            radioGroupVariants.size[size],
            className,
          )}
        >
          {content}
          <input
            ref={formAnchorRef}
            data-wui-component="radio-group"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            type="hidden"
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            disabled={disabled}
            value={value ?? controller.getState().value ?? ""}
            onChange={keepTyped}
          />
        </div>
      </RadioGroupContext.Provider>
    );
  }),
  { displayName: "RadioGroup" },
);

export interface RadioGroupItemProps
  extends Omit<
    ComponentPropsWithoutRef<"input">,
    "children" | "description" | "disabled" | "label" | "value" | "wrap"
  > {
  /** The value the group takes when it is chosen. */
  value: string;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file
   * name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** Text under the label that describes the radio; the `description` slot can stand in for it. */
  description?: string | ReactNode;
  /** Out of reach. While absent, the radio follows the group. */
  disabled?: boolean;
  /** Visible label or custom content for this radio option. */
  children?: ReactNode;
}

export const RadioGroupItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLInputElement, RadioGroupItemProps>(function RadioGroupItem(
    {
      value,
      label,
      wrap,
      description,
      disabled,
      id: attrId,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(RadioGroupContext), "RadioGroup", "RadioGroupItem");
    const controller = root.controller;
    const radioRef = useRef<HTMLInputElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, radioRef), [ref]);
    const labelRef = useControlLabelRef<HTMLInputElement>("RadioGroupItem", setRef);
    useUniqueValue(controller, "RadioGroup", "RadioGroupItem", value);
    const labelProps = domProps<ComponentPropsWithoutRef<"label">>(
      controller.getLabelProps(value, {
        id: attrId,
        disabled: disabled,
        description: description != null || description != null,
        describedBy: attrAriaDescribedby,
      }),
    );
    return (
      <div style={{ ...style }} className={cn("wui-radio", className)}>
        <div className="wui-radio__row">
          <input
            ref={labelRef}
            {...domProps<ComponentPropsWithoutRef<"input">>(
              controller.getItemProps(value, {
                id: attrId,
                disabled: disabled,
                description: description != null || description != null,
                describedBy: attrAriaDescribedby,
              }),
              rest,
            )}
            className="wui-radio__input"
          />
          {children != null || label != null ? (
            <label
              {...labelProps}
              htmlFor={labelProps.htmlFor}
              className={cn(
                "wui-radio__label",
                wrap === "anywhere" && "wui-wrap-anywhere",
                wrap === "pre-wrap" && "wui-wrap-pre",
              )}
            >
              {children ?? label}
            </label>
          ) : null}
        </div>
        {description != null || description != null ? (
          <p
            {...domProps<ComponentPropsWithoutRef<"p">>(
              controller.getDescriptionProps(value, {
                id: attrId,
                disabled: disabled,
                description: description != null || description != null,
                describedBy: attrAriaDescribedby,
              }),
            )}
            className="wui-radio__description"
          >
            {description ?? description}
          </p>
        ) : null}
      </div>
    );
  }),
  { displayName: "RadioGroupItem" },
);
