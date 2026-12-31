// Generated from packages/core/src/blueprint/components/slider.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated fe6ccc203c8e5946
"use client";
import {
  announceFormValue,
  cssLength,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  type SliderController,
  type SliderOrientation,
  type SliderSegment,
  type SliderValue,
  type SliderVariant,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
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
import { useSlider } from "../../headless/components/Slider/use-slider";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Slider gives its parts: a new object each render, so that each reads the controller afresh. */
const SliderContext = /* @__PURE__ */ createContext<{
  readonly controller: SliderController<SliderValue>;
} | null>(null);

/** The classes of Slider's variants, by prop and value. */
const sliderVariants = {
  handle: { always: "", hover: "wui-slider--handle-hover", none: "wui-slider--handle-none" },
} as const;

export interface SliderProps<Value extends SliderValue = number>
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "buffered"
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "formatHint"
    | "formatValueText"
    | "handle"
    | "handleSize"
    | "hint"
    | "label"
    | "lineWidth"
    | "marks"
    | "max"
    | "mediaTime"
    | "min"
    | "name"
    | "onValueChange"
    | "onValueCommit"
    | "orientation"
    | "origin"
    | "rate"
    | "readOnly"
    | "showTooltip"
    | "step"
    | "trackKey"
    | "value"
    | "variant"
  > {
  /** The lowest value. */
  min?: number;
  /** The highest value. */
  max?: number;
  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
  step?: number;
  /**
   * Where the fill of a slider with one thumb begins, for a value that goes both ways: more, or
   * less, than usual.
   */
  origin?: number;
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
  /**
   * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a progress
   * bar to assistive technology.
   */
  readOnly?: boolean;
  orientation?: SliderOrientation;
  /**
   * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, that
   * takes only its own height in the layout (where a song is, a volume). It is pressed and dragged
   * in the room around it; an arrow key moves it by 5, or by a tenth of its length where that is
   * less, and a Page key by a tenth.
   */
  variant?: SliderVariant;
  /** On a line, how far what it plays has arrived: drawn between the line and its value. */
  buffered?: number;
  /**
   * Where the segments of a line begin, in any order: it is cut there. The name of the segment
   * under the pointer shows above the line, and a screen reader hears it after the value.
   */
  marks?: readonly SliderSegment[];
  /**
   * How much the value of a line grows each second by itself, so that a player says where it is
   * only as it starts, stops or jumps. While it is given (`0`: it stands still), the line goes on
   * from `value`, or from where a person puts it, and is back at `value` when that, `min` or `max`
   * changes: with a new length, give the place anew. Where it has come to is not reported. For a
   * line of one number.
   */
  rate?: number;
  /**
   * What goes along the line, for a line with a `rate`: something else begins at `value`, though
   * that and its length are what they were.
   */
  trackKey?: string | number;
  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  formatValueText?: (value: number) => string;
  /** The words for the value under the pointer over a line. */
  formatHint?: (value: number) => string;
  /** 在定位容器或 Image 图层底部叠放单值 line 滑块。传入时间格式化函数，指向、拖动或键盘聚焦时显示当前位置和总时长。读屏文字由 formatValueText 指定。 */
  mediaTime?: (value: number) => string;
  /** How thick a line is: pixels, or a CSS length. Default: 2 pixels, 4 for a finger. */
  lineWidth?: string | number;
  /**
   * How large the dot at a line's value is: pixels, or a CSS length. Default: 8 pixels, 12 for a
   * finger.
   */
  handleSize?: string | number;
  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  label?: string;
  /**
   * Shows the value above a thumb while it is focused or dragged; on a line, the value under the
   * pointer, above it.
   */
  showTooltip?: boolean;
  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input carries
   * them.
   */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it sits in. */
  form?: string;
  /**
   * @remarks The dot at a line's value: `always` there, there on `hover` (and while it is dragged,
   * or has the keyboard's focus), or `none`.
   */
  handle?: "always" | "hover" | "none";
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
  /** The content of its `hint` slot, or a function of what it gives that content. */
  hint?:
    | ReactNode
    | ((scope: {
        value: ReturnType<SliderController<SliderValue>["getHintValue"]>;
        label: ReturnType<SliderController<SliderValue>["getSegmentLabel"]>;
      }) => ReactNode);
  /** SliderMark parts and other custom content associated with the slider track. */
  children?: ReactNode;
}

export const Slider = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SliderProps<SliderValue>>(function Slider(
    {
      min = 0,
      max = 100,
      step = 1,
      origin,
      value,
      defaultValue,
      disabled = false,
      readOnly = false,
      orientation = "horizontal",
      variant = "track",
      buffered,
      marks,
      rate,
      trackKey,
      formatValueText,
      formatHint,
      mediaTime,
      lineWidth,
      handleSize,
      label,
      showTooltip = false,
      name,
      form,
      handle: suppliedHandle,
      onValueChange,
      onValueCommit,
      hint,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Slider;
    const handle = suppliedHandle === undefined ? (configured?.handle ?? "always") : suppliedHandle;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const elementRef = useRef<HTMLDivElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useSlider({
      id: rest.id,
      min,
      max,
      step,
      origin,
      value,
      defaultValue,
      onValueChange,
      onValueCommit:
        onValueCommit !== undefined ? (value: SliderValue) => onValueCommit?.(value) : undefined,
      disabled,
      readOnly,
      orientation,
      variant,
      buffered,
      marks,
      rate,
      trackKey,
      showHint: hint != null || showTooltip,
      label: label ?? attrAriaLabel,
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      formatValueText,
      formatHint,
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? min ?? 0));
    const effect0 = controller.getValues();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const effect1 = controller.getPace();
    useFollowing(effect1, () => controller.glide(elementRef.current));
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const labelRef = useControlLabelRef<HTMLDivElement>("Slider", setRef);
    const wuiSliderLineStyle = cssLength(lineWidth);
    const wuiSliderDotStyle = cssLength(handleSize);
    return (
      <SliderContext.Provider value={{ controller }}>
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(wuiSliderLineStyle === undefined
                ? {}
                : { "--wui-slider-line": wuiSliderLineStyle }),
              ...(wuiSliderDotStyle === undefined ? {} : { "--wui-slider-dot": wuiSliderDotStyle }),
            },
          })}
          className={cn(
            "wui-slider",
            variant === "line" && "wui-slider--line",
            variant === "line" && mediaTime != null && "wui-slider--media",
            orientation === "vertical" && !(variant === "line") && "wui-slider--vertical",
            sliderVariants.handle[handle],
            className,
          )}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTrackProps())}
            className={
              cn(
                !(variant === "line") && "wui-slider__track",
                variant === "line" && "wui-slider__lane",
              ) || undefined
            }
          >
            {variant === "line" ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLineProps())}
                className="wui-slider__line"
              >
                {buffered != null ? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBufferedProps())}
                    className="wui-slider__buffered"
                  />
                ) : null}
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRangeProps())}
                  className="wui-slider__played"
                />
              </div>
            ) : (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRangeProps())}
                className="wui-slider__fill"
              />
            )}
            {children}
            {variant === "line" ? (
              <>
                {!readOnly ? (
                  <>
                    {controller.getValues()?.[0] != null ? (
                      <>
                        <div
                          {...domProps<ComponentPropsWithoutRef<"div">>(
                            fieldValidityProps(
                              controller.getThumbProps(0),
                              field,
                              formFieldInvalid(formContext, name),
                            ),
                          )}
                          className="wui-slider__grip"
                        />
                        <div
                          {...domProps<ComponentPropsWithoutRef<"div">>(
                            controller.getHandleProps(0),
                          )}
                          className="wui-slider__handle"
                        />
                      </>
                    ) : null}
                    {controller.getValues()?.[1] != null ? (
                      <>
                        <div
                          {...domProps<ComponentPropsWithoutRef<"div">>(
                            fieldValidityProps(
                              controller.getThumbProps(1),
                              field,
                              formFieldInvalid(formContext, name),
                            ),
                          )}
                          className="wui-slider__grip"
                        />
                        <div
                          {...domProps<ComponentPropsWithoutRef<"div">>(
                            controller.getHandleProps(1),
                          )}
                          className="wui-slider__handle"
                        />
                      </>
                    ) : null}
                  </>
                ) : null}
                {controller.isHintShown() ? (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHintProps())}
                    className="wui-slider__hint"
                  >
                    {(typeof hint === "function"
                      ? hint({
                          value: controller.getHintValue(),
                          label: controller.getSegmentLabel(controller.getHintValue()),
                        })
                      : hint) ?? (
                      <div className="wui-slider__hint-text">
                        {controller.getSegmentLabel(controller.getHintValue()) != null ? (
                          <span className="wui-slider__hint-name">
                            {controller.getSegmentLabel(controller.getHintValue())}
                          </span>
                        ) : null}
                        {showTooltip ? (
                          <span>{controller.formatHint(controller.getHintValue())}</span>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : null}
              </>
            ) : (
              <>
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
                        {...domProps<ComponentPropsWithoutRef<"span">>(
                          controller.getTooltipProps(),
                        )}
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
                        {...domProps<ComponentPropsWithoutRef<"span">>(
                          controller.getTooltipProps(),
                        )}
                        className="wui-slider__tooltip"
                      >
                        {controller.formatValue(controller.getValues()?.[1] ?? 0)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </div>
          {variant === "line" && mediaTime != null ? (
            <span aria-hidden="true" dir="ltr" className="wui-slider__clock">
              {mediaTime(controller.getValues()?.[0] ?? 0)}
              <span className="wui-slider__duration">
                {" / "}
                {mediaTime(max ?? 100)}
              </span>
            </span>
          ) : null}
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
