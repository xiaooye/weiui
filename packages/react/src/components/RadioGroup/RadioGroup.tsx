"use client";
import {
  forwardRef,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import {
  RadioGroupContext,
  useRadioGroupContext,
} from "../../headless/components/RadioGroup/RadioGroupContext";
import { useRadioGroup } from "../../headless/components/RadioGroup/use-radio-group";
import { useControlLabelRef, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";

export interface RadioGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Shared `name` attribute for every radio input in the group. Auto-generated when omitted. */
  name?: string;
  /** Controlled selected value. Pair with `onValueChange`. */
  value?: string;
  /** Uncontrolled initial selected value. */
  defaultValue?: string;
  /** Called when the selected value changes. */
  onValueChange?: (value: string) => void;
  /** `RadioGroupItem` children composing the options. */
  children: ReactNode;
  /** Layout direction of the items. @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Visual size. Propagates to every item's radio + label. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Disables every item in the group; individual items may still disable themselves. */
  disabled?: boolean;
  /** Marks the group `aria-required="true"` (on the `radiogroup`). */
  required?: boolean;
  /** Marks the group `aria-invalid="true"` (on the `radiogroup`). */
  invalid?: boolean;
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      name,
      value,
      defaultValue = "",
      onValueChange,
      children,
      className,
      orientation = "horizontal",
      size = "md",
      disabled,
      required,
      invalid,
      ...props
    },
    ref,
  ) => {
    const controller = useRadioGroup({
      id: props.id,
      name,
      value,
      defaultValue,
      onValueChange,
      orientation,
      disabled,
      required,
      invalid,
    });

    // A native reset puts the radios back where the page first had them, past the group's state.
    const rootRef = useRef<HTMLDivElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(rootRef, ref), [ref]);
    useFormReset(rootRef, () => value === undefined && controller.syncValue(defaultValue));

    const sizeClass =
      size === "sm" ? "wui-radio-group--sm" : size === "lg" ? "wui-radio-group--lg" : "";

    return (
      <RadioGroupContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps(controller.getRootProps(), props)}
          className={cn(
            "wui-radio-group",
            orientation === "vertical" && "wui-radio-group--vertical",
            sizeClass,
            className,
          )}
        >
          {children}
        </div>
      </RadioGroupContext.Provider>
    );
  },
);
RadioGroup.displayName = "RadioGroup";

export interface RadioGroupItemProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "name" | "checked" | "onChange" | "size"
  > {
  /** Value submitted/reported when this radio is selected. */
  value: string;
  /** Visible label rendered next to the radio. */
  label?: string;
  /** Optional helper text rendered beneath the label. Wired to `aria-describedby`. */
  description?: ReactNode;
}

export const RadioGroupItem = forwardRef<HTMLInputElement, RadioGroupItemProps>(
  (
    {
      value,
      label,
      description,
      className,
      id,
      disabled,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const { controller } = useRadioGroupContext();
    useUniqueValue(controller, "RadioGroup", "RadioGroupItem", value);
    const checkedRef = useControlLabelRef<HTMLInputElement>("RadioGroupItem", ref);
    const item = { id, disabled, description: description != null, describedBy };
    // The label's `htmlFor` is Core's, and is also written out on the element below: a linter
    // cannot see it inside a spread.
    const labelProps = domProps<LabelHTMLAttributes<HTMLLabelElement>>(
      controller.getLabelProps(value, item),
    );

    return (
      <div className={cn("wui-radio", className)}>
        <div className="wui-radio__row">
          <input
            ref={checkedRef}
            {...domProps(controller.getItemProps(value, item), props)}
            className="wui-radio__input"
          />
          {label && (
            <label {...labelProps} htmlFor={labelProps.htmlFor} className="wui-radio__label">
              {label}
            </label>
          )}
        </div>
        {item.description && (
          <p
            {...domProps(controller.getDescriptionProps(value, item))}
            className="wui-radio__description"
          >
            {description}
          </p>
        )}
      </div>
    );
  },
);
RadioGroupItem.displayName = "RadioGroupItem";
