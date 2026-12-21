// Generated from packages/core/src/blueprint/components/rating.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated ca4a7f9123c1cd84
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type RatingController,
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
import { useRating } from "../../headless/components/Rating/use-rating";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { cn } from "../../utils/cn";

/** What Rating gives its parts: a new object each render, so that each reads the controller afresh. */
const RatingContext = /* @__PURE__ */ createContext<{
  readonly controller: RatingController;
} | null>(null);

export interface RatingProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "allowClear"
    | "allowHalf"
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "icon"
    | "label"
    | "max"
    | "name"
    | "onValueChange"
    | "readOnly"
    | "required"
    | "value"
  > {
  /** How many stars. */
  max?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: number;
  /** The rating at first, when the control holds it itself. */
  defaultValue?: number;
  disabled?: boolean;
  /** Shown, and not to be changed. */
  readOnly?: boolean;
  /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
  allowHalf?: boolean;
  /** Picking the current rating again clears it to 0. */
  allowClear?: boolean;
  label?: string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: number) => void;
  /** The content of its `icon` slot, or a function of what it gives that content. */
  icon?:
    | ReactNode
    | ((scope: {
        star: NonNullable<ReturnType<RatingController["getItems"]>> extends readonly (infer Each)[]
          ? Each
          : unknown;
        filled: NonNullable<ReturnType<RatingController["getItemState"]>> extends infer Each
          ? Each extends unknown
            ? "filled" extends keyof Each
              ? Each["filled"]
              : undefined
            : never
          : never;
        half: NonNullable<ReturnType<RatingController["getItemState"]>> extends infer Each
          ? Each extends unknown
            ? "half" extends keyof Each
              ? Each["half"]
              : undefined
            : never
          : never;
        hovered: NonNullable<ReturnType<RatingController["getItemState"]>> extends infer Each
          ? Each extends unknown
            ? "hovered" extends keyof Each
              ? Each["hovered"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Rating = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, RatingProps>(function Rating(
    {
      max = 5,
      value,
      defaultValue = 0,
      disabled = false,
      readOnly = false,
      allowHalf = false,
      allowClear = false,
      label,
      name,
      required = false,
      form,
      onValueChange,
      icon,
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
    const controller = useRating({
      id: rest.id,
      max,
      value,
      defaultValue,
      onValueChange,
      disabled,
      readOnly,
      allowHalf,
      allowClear,
      label,
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? 0));
    const effect0 = controller.getValue();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    return (
      <RatingContext.Provider value={{ controller }}>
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
          className={cn("wui-rating", className)}
        >
          {controller.getItems().map((star) => (
            <Fragment key={star}>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getItemProps(star))}
                className="wui-rating__star"
              >
                {(typeof icon === "function"
                  ? icon({
                      star: star,
                      filled: controller.getItemState(star)?.filled,
                      half: controller.getItemState(star)?.half,
                      hovered: controller.getItemState(star)?.hovered,
                    })
                  : icon) ??
                  (controller.getItemState(star)?.filled ||
                  controller.getItemState(star)?.half ||
                  controller.getItemState(star)?.hovered
                    ? "★"
                    : "☆")}
              </button>
            </Fragment>
          ))}
          {name != null ? (
            <input
              data-wui-component="rating"
              data-part="hiddenInput"
              type="hidden"
              name={name}
              form={form}
              value={controller.getValue() === undefined ? undefined : `${controller.getValue()}`}
              disabled={disabled}
              onChange={keepTyped}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="rating"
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
            value={
              controller.getValue() === 0
                ? ""
                : controller.getValue() === undefined
                  ? undefined
                  : `${controller.getValue()}`
            }
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </RatingContext.Provider>
    );
  }),
  { displayName: "Rating" },
);
