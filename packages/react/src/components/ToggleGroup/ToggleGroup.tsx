// Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated f7416b26a9186c6a
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type ToggleGroupController,
  type ToggleGroupOrientation,
  type ToggleGroupType,
  type ToggleGroupValue,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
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
import { useToggleGroup } from "../../headless/components/ToggleGroup/use-toggle-group";
import { useAccessibleNameRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { createItemIndex } from "../../headless/utils/items";
import { keepTyped } from "../../headless/utils/keep-typed";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What ToggleGroup gives its parts: a new object each render, so that each reads the controller afresh. */
const ToggleGroupContext = /* @__PURE__ */ createContext<{
  readonly controller: ToggleGroupController;
} | null>(null);

/** An item's place among ToggleGroup's items, which Core's keys walk. */
const ToggleGroupItems = /* @__PURE__ */ createItemIndex("ToggleGroup");

/** The classes of ToggleGroup's variants, by prop and value. */
const toggleGroupVariants = {
  variant: { segmented: "", plain: "wui-toggle-group--plain" },
  size: { sm: "wui-toggle-group--sm", md: "", lg: "wui-toggle-group--lg" },
} as const;

/** The props ToggleGroupItem declares, gathered for the controller. */
interface ToggleGroupItemFields {
  readonly value: string;
}

export interface ToggleGroupProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "deselectable"
    | "disabled"
    | "form"
    | "fullWidth"
    | "label"
    | "name"
    | "onValueChange"
    | "orientation"
    | "required"
    | "size"
    | "type"
    | "value"
    | "variant"
  > {
  /** How many items may be pressed at once. */
  type?: ToggleGroupType;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: ToggleGroupValue;
  /** The value at first: one value or a list, either mode. */
  defaultValue?: ToggleGroupValue;
  /**
   * Whether the last pressed item can be let go of. When not, one stays pressed once one is:
   * pressing it again changes nothing. (`required` is another matter: its form's check.)
   */
  deselectable?: boolean;
  /** Disables every item, and every toggle. */
  disabled?: boolean;
  /** Which arrow keys walk the items. */
  orientation?: ToggleGroupOrientation;
  /** The group's accessible name. */
  label?: string;
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /**
   * @remarks `segmented`: buttons in a tray, a pressed one raised. `plain`: buttons on their own, a
   * pressed one lightly tinted.
   */
  variant?: "segmented" | "plain";
  /** @remarks Size of the toggle buttons in the group. */
  size?: "sm" | "md" | "lg";
  /** @remarks All of the width it is given, which the buttons share. */
  fullWidth?: boolean;
  /**
   * Called with the value a toggle asks for, in the shape of the mode: a string in `single`, a list
   * in `multiple`.
   */
  onValueChange?: (value: ToggleGroupValue) => void;
  /** Its content, or a function of what it gives its content. */
  children?: ReactNode | ((scope: { value: ToggleGroupValue }) => ReactNode);
}

export const ToggleGroup = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(
    {
      type = "single",
      value,
      defaultValue,
      deselectable = true,
      disabled = false,
      orientation = "horizontal",
      label,
      name,
      form,
      required = false,
      variant: suppliedVariant,
      size: suppliedSize,
      fullWidth: suppliedFullWidth,
      onValueChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.ToggleGroup;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "segmented") : suppliedVariant;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const fullWidth =
      suppliedFullWidth === undefined ? (configured?.fullWidth ?? false) : suppliedFullWidth;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    let toggleGroupItemFields: ToggleGroupItemFields[] = [];
    const controller = useToggleGroup({
      id: rest.id,
      type,
      value,
      defaultValue,
      onValueChange,
      deselectable,
      disabled,
      orientation,
      label,
      get firstItem() {
        return toggleGroupItemFields?.[0]?.value;
      },
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? []));
    const effect0 = controller.getPressed();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const content =
      typeof children === "function"
        ? children({ value: value ?? controller.getValue() })
        : children;
    const { nodes: numbered, fields: toggleGroupItemDeclared } =
      ToggleGroupItems.number<ToggleGroupItemFields>(content, [ToggleGroupItem], [], {
        value: undefined,
      });
    toggleGroupItemFields = toggleGroupItemDeclared;
    return (
      <ToggleGroupContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(
            fieldValidityProps(
              controller.getRootProps(),
              field,
              formFieldInvalid(formContext, name),
            ),
            rest,
          )}
          className={cn(
            "wui-toggle-group",
            orientation === "vertical" && "wui-toggle-group--vertical",
            toggleGroupVariants.variant[variant],
            toggleGroupVariants.size[size],
            fullWidth && "wui-toggle-group--full-width",
            className,
          )}
        >
          {numbered}
          {name != null
            ? controller.getPressed().map((entry) => (
                <Fragment key={entry}>
                  <input
                    data-wui-component="toggle-group"
                    data-part="hiddenInput"
                    type="hidden"
                    name={name}
                    form={form}
                    value={entry}
                    disabled={disabled}
                    data-required={required ? "" : undefined}
                    aria-hidden="true"
                    onChange={keepTyped}
                  />
                </Fragment>
              ))
            : null}
          <input
            ref={formAnchorRef}
            data-wui-component="toggle-group"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={disabled}
            value={controller.getPressed()}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </ToggleGroupContext.Provider>
    );
  }),
  { displayName: "ToggleGroup" },
);

export interface ToggleGroupItemProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children" | "disabled" | "value"> {
  /** The value it stands for in the group. */
  value: string;
  /** Out of reach, whatever the group says. */
  disabled?: boolean;
  /** Visible label or icon of the toggle option. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const ToggleGroupItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem(
    { value, disabled = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ToggleGroupContext), "ToggleGroup", "ToggleGroupItem");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("ToggleGroupItem", asChild, ref);
    useUniqueValue(controller, "ToggleGroup", "ToggleGroupItem", value);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getItemProps(value, disabled),
        rest,
      ),
      className: cn("wui-toggle-group__item", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {children}
      </button>
    );
  }),
  { displayName: "ToggleGroupItem" },
);
