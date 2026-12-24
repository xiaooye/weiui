// Generated from packages/core/src/blueprint/components/slider.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated f6562cd8aade74ee
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  type SliderController,
  type SliderOrientation,
  type SliderValue,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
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
import { useSlider } from "../../headless/components/Slider/use-slider";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { cn } from "../../utils/cn";

/** What Slider gives its parts: a new object each render, so that each reads the controller afresh. */
const SliderContext = /* @__PURE__ */ createContext<{
  readonly controller: SliderController<SliderValue>;
} | null>(null);

export interface SliderProps<Value extends SliderValue = number>
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "formatValueText"
    | "label"
    | "max"
    | "min"
    | "name"
    | "onValueChange"
    | "onValueCommit"
    | "orientation"
    | "showTooltip"
    | "step"
    | "value"
  > {
  /** The lowest value. */
  min?: number;
  /** The highest value. */
  max?: number;
  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
  step?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: Value;
  /**
   * The value at first, when the slider holds it itself: a number for one thumb, a list for one
   * thumb per value. Its shape is the shape `onValueChange` reports in.
   */
  defaultValue?: Value;
  disabled?: boolean;
  orientation?: SliderOrientation;
  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  formatValueText?: (value: number) => string;
  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  label?: string;
  /** Shows the value above a thumb while it is focused or dragged. */
  showTooltip?: boolean;
  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input carries
   * them.
   */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it sits in. */
  form?: string;
  /**
   * Called with the value a move asks for, in the shape the slider was given (`value`, else
   * `defaultValue`): a number for a single slider, every thumb's value, low to high, for a list.
   */
  onValueChange?: (value: Value) => void;
  /**
   * Called with the value a move ended on, as `onValueChange` gives it: once as the pointer lets
   * go, and for each key, when it is not the value the move began with. Not for a press that was
   * canceled. With it, a dragged thumb shows where the pointer is on its own, whoever holds the
   * value: what is costly to follow (seeking, saving) waits for the end.
   */
  onValueCommit?: (value: Value) => void;
  /** SliderMark parts and other custom content associated with the slider track. */
  children?: ReactNode;
}

export const Slider = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SliderProps<SliderValue>>(function Slider(
    {
      min = 0,
      max = 100,
      step = 1,
      value,
      defaultValue,
      disabled = false,
      orientation = "horizontal",
      formatValueText,
      label,
      showTooltip = false,
      name,
      form,
      onValueChange,
      onValueCommit,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useSlider({
      id: rest.id,
      min,
      max,
      step,
      value,
      defaultValue,
      onValueChange,
      onValueCommit:
        onValueCommit !== undefined ? (value: SliderValue) => onValueCommit?.(value) : undefined,
      disabled,
      orientation,
      label: label ?? attrAriaLabel,
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      formatValueText,
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? min ?? 0));
    const effect0 = controller.getValues();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const labelRef = useControlLabelRef<HTMLDivElement>("Slider", ref);
    return (
      <SliderContext.Provider value={{ controller }}>
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn(
            "wui-slider",
            orientation === "vertical" && "wui-slider--vertical",
            className,
          )}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTrackProps())}
            className="wui-slider__track"
          >
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRangeProps())}
              className="wui-slider__fill"
            />
            {children}
            {controller.getValues()?.[0] != null ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(
                  fieldValidityProps(
                    controller.getThumbProps(0),
                    field,
                    formFieldInvalid(formContext, name),
                  ),
                )}
                className="wui-slider__thumb"
              >
                {showTooltip && controller.isThumbActive(0) ? (
                  <span
                    {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTooltipProps())}
                    className="wui-slider__tooltip"
                  >
                    {controller.formatValue(controller.getValues()?.[0] ?? 0)}
                  </span>
                ) : null}
              </div>
            ) : null}
            {controller.getValues()?.[1] != null ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(
                  fieldValidityProps(
                    controller.getThumbProps(1),
                    field,
                    formFieldInvalid(formContext, name),
                  ),
                )}
                className="wui-slider__thumb"
              >
                {showTooltip && controller.isThumbActive(1) ? (
                  <span
                    {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTooltipProps())}
                    className="wui-slider__tooltip"
                  >
                    {controller.formatValue(controller.getValues()?.[1] ?? 0)}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          {name != null ? (
            <input
              {...domProps<ComponentPropsWithoutRef<"input">>(
                controller.getHiddenInputProps(name),
                { form, disabled },
              )}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="slider"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            type="hidden"
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            disabled={disabled}
            value={formValueText(controller.getValues())}
            onChange={keepTyped}
          />
        </div>
      </SliderContext.Provider>
    );
  }),
  { displayName: "Slider" },
) as unknown as (<Value extends SliderValue = number>(
  props: SliderProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement | null) & { displayName: string };

/** A mark on the track at `value`; its content, if any, is its label. */
export interface SliderMarkProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "value"> {
  /** Where on the track it stands. */
  value: number;
  /** Visible label at the marked slider value. */
  children?: ReactNode;
}

/** A mark on the track at `value`; its content, if any, is its label. */
export const SliderMark = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SliderMarkProps>(function SliderMark(
    { value, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SliderContext), "Slider", "SliderMark");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getMarkProps(value), rest)}
        className={cn("wui-slider__mark", className)}
      >
        {children != null ? <span className="wui-slider__mark-label">{children}</span> : null}
      </div>
    );
  }),
  { displayName: "SliderMark" },
);
