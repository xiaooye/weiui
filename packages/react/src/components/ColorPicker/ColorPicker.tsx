// Generated from packages/core/src/blueprint/components/color-picker.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 1121e7e2a450f0cb
"use client";
import {
  announceFormValue,
  type ColorPickerController,
  type ColorPickerFormat,
  fieldValidityProps,
  formFieldInvalid,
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
import { useColorPicker } from "../../headless/components/ColorPicker/use-color-picker";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What ColorPicker gives its parts: a new object each render, so that each reads the controller afresh. */
const ColorPickerContext = /* @__PURE__ */ createContext<{
  readonly controller: ColorPickerController;
} | null>(null);

/** The classes of ColorPicker's variants, by prop and value. */
const colorPickerVariants = {
  variant: { popover: "", inline: "wui-color-picker--inline" },
} as const;

export interface ColorPickerProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultAlpha"
    | "defaultValue"
    | "disabled"
    | "form"
    | "format"
    | "label"
    | "name"
    | "onFormatChange"
    | "onValueChange"
    | "showAlpha"
    | "showFormatToggle"
    | "swatches"
    | "value"
    | "variant"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The color at first, when the picker holds it itself. */
  defaultValue?: string;
  disabled?: boolean;
  /** The picker's accessible name. */
  label?: string;
  /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
  showAlpha?: boolean;
  /** The opacity at first, 0–1. */
  defaultAlpha?: number;
  /** The owner's output format; as `value`, the picker then only reports what it asks for. */
  format?: ColorPickerFormat;
  onFormatChange?: (format: ColorPickerFormat) => void;
  /**
   * The swatches' colors, in the order they are shown: the swatch list is then one tab stop (the
   * chosen swatch, else the first) whose arrow keys, Home and End choose another.
   */
  swatches?: readonly string[];
  /** Offers the output formats (hex, rgb, hsl, oklch) as a group of radios. */
  showFormatToggle?: boolean;
  /** The name the color is submitted under with a form, as it is output. */
  name?: string;
  /** The ID of the form the color is submitted with, when not the one it is in. */
  form?: string;
  /** @remarks Whether the picker appears inline or in a popover opened by its trigger. */
  variant?: "popover" | "inline";
  /** Called with the value an interaction asks for. */
  onValueChange?: (color: string) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const ColorPicker = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ColorPickerProps>(function ColorPicker(
    {
      value,
      defaultValue = "#000000",
      disabled = false,
      label,
      showAlpha = false,
      defaultAlpha = 1,
      format,
      onFormatChange,
      swatches,
      showFormatToggle = false,
      name,
      form,
      variant: suppliedVariant,
      onValueChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.ColorPicker;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "popover") : suppliedVariant;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useColorPicker({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      disabled,
      label,
      showAlpha,
      defaultAlpha,
      format,
      onFormatChange,
      swatches,
    });
    const effect0 = controller.getOutput();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    return (
      <ColorPickerContext.Provider value={{ controller }}>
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
          className={cn("wui-color-picker", colorPickerVariants.variant[variant], className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPreviewProps())}
            className={cn(
              "wui-color-picker__preview",
              showAlpha && "wui-color-picker__preview--checker",
            )}
          />
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getAreaProps())}
            className="wui-color-picker__sv"
          >
            {controller.getHsv() ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getAreaThumbProps())}
                className="wui-color-picker__sv-thumb"
              />
            ) : null}
          </div>
          <input
            {...domProps<ComponentPropsWithoutRef<"input">>(controller.getHueProps())}
            className="wui-color-picker__hue"
          />
          {showAlpha ? (
            <input
              {...domProps<ComponentPropsWithoutRef<"input">>(controller.getAlphaProps())}
              className="wui-color-picker__alpha"
            />
          ) : null}
          {showFormatToggle ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getFormatGroupProps())}
              className="wui-color-picker__format"
            >
              {controller.getFormats().map((format) => (
                <Fragment key={format}>
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(
                      controller.getFormatProps(format),
                    )}
                    className="wui-color-picker__format-btn"
                  >
                    {format.toUpperCase()}
                  </button>
                </Fragment>
              ))}
            </div>
          ) : null}
          <input
            {...domProps<ComponentPropsWithoutRef<"input">>(
              fieldValidityProps(
                controller.getInputProps(),
                field,
                formFieldInvalid(formContext, name),
              ),
            )}
            className="wui-color-picker__input"
          />
          <div {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLiveRegionProps())}>
            {controller.getState().announcement}
          </div>
          {swatches != null && !(swatches.length === 0) ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSwatchGroupProps())}
              className="wui-color-picker__swatches"
            >
              {swatches.map((color) => (
                <Fragment key={color}>
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(
                      controller.getSwatchProps(color),
                    )}
                    className="wui-color-picker__swatch"
                  />
                </Fragment>
              ))}
            </div>
          ) : null}
          {name != null ? (
            <input
              data-wui-component="color-picker"
              data-part="hiddenInput"
              type="hidden"
              name={name}
              form={form}
              value={controller.getOutput()}
              disabled={disabled}
              aria-hidden="true"
              onChange={keepTyped}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="color-picker"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            type="hidden"
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            disabled={disabled}
            value={controller.getOutput()}
            onChange={keepTyped}
          />
        </div>
      </ColorPickerContext.Provider>
    );
  }),
  { displayName: "ColorPicker" },
);
