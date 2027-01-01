// Generated from packages/core/src/blueprint/components/input.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated d601a9a0d3df2b53
"use client";
import type { InputController, InputPurpose } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import { useInput } from "../../headless/components/Input/use-input";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { clearInput } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Input gives its parts: a new object each render, so that each reads the controller afresh. */
const InputContext = /* @__PURE__ */ createContext<{ readonly controller: InputController } | null>(
  null,
);

/** The classes of Input's variants, by prop and value. */
const inputVariants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;

export interface InputProps
  extends Omit<
    ComponentPropsWithoutRef<"input">,
    | "children"
    | "clearable"
    | "defaultValue"
    | "disabled"
    | "endAddon"
    | "invalid"
    | "maxLength"
    | "onEnter"
    | "onEscape"
    | "onValueChange"
    | "prefix"
    | "purpose"
    | "readOnly"
    | "revealable"
    | "showCount"
    | "size"
    | "startAddon"
    | "suffix"
    | "type"
    | "value"
    | "variant"
  > {
  /** The input's type. */
  type?: string;
  /**
   * What the input is for, which sets its keyboard, Enter key and autofill defaults
   * (`INPUT_PURPOSES`): `"new-password"` for a password being chosen, `"one-time-code"`,
   * `"numeric"`…
   */
  purpose?: InputPurpose;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  maxLength?: number;
  /** Shows a clear button while the input has content. */
  clearable?: boolean;
  /** Shows a character count. */
  showCount?: boolean;
  /** A password input may show its text. */
  revealable?: boolean;
  /** The owner's verdict on whether the input is invalid; without one, the field's. */
  invalid?: boolean;
  /** The owner's say on whether the input is disabled; without one, the field's. */
  disabled?: boolean;
  readOnly?: boolean;
  /** @remarks Height, padding and typography scale of the input. */
  size?: "sm" | "md" | "lg";
  /**
   * @remarks `bare` has no frame and no ground: the one field of a panel that is all about it. It
   * has no focus ring either: the panel around it is what shows that one is in it, as a dialog that
   * opens with it does.
   */
  variant?: "field" | "bare";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /**
   * Enter was pressed, not while a word is being composed: what it holds. The page does nothing
   * else with the key then.
   */
  onEnter?: (value: string) => void;
  /** Escape was pressed: what it holds. A dialog around it stays open then. */
  onEscape?: (value: string) => void;
  /** The content of its `startAddon` slot. */
  startAddon?: ReactNode;
  /** The content of its `prefix` slot. */
  prefix?: ReactNode;
  /** The content of its `suffix` slot. */
  suffix?: ReactNode;
  /** The content of its `endAddon` slot. */
  endAddon?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Input = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLInputElement, InputProps>(function Input(
    {
      type,
      purpose,
      value,
      defaultValue,
      maxLength,
      clearable = false,
      showCount = false,
      revealable = false,
      invalid,
      disabled,
      readOnly = false,
      size: suppliedSize,
      variant: suppliedVariant,
      onValueChange,
      onEnter,
      onEscape,
      startAddon,
      prefix,
      suffix,
      endAddon,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Input;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "field") : suppliedVariant;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const inputRef = useRef<HTMLInputElement>(null);
    const controller = useInput({
      type,
      purpose,
      value,
      defaultValue,
      maxLength,
      clearable,
      showCount,
      revealable,
      id: rest.id,
      describedBy: attrAriaDescribedby,
      invalid,
      disabled,
      readOnly,
      field,
      onClear: () => clearInput(inputRef.current),
      onEnter: onEnter !== undefined ? (value: string) => onEnter?.(value) : undefined,
      onEscape: onEscape !== undefined ? (value: string) => onEscape?.(value) : undefined,
    });
    useFormReset(inputRef, () => controller.setValue(defaultValue ?? ""));
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, inputRef), [ref]);
    const labelRef = useControlLabelRef<HTMLInputElement>("Input", setRef);
    return (
      <InputContext.Provider value={{ controller }}>
        {clearable ||
        showCount ||
        controller.hasRevealToggle() ||
        startAddon != null ||
        prefix != null ||
        suffix != null ||
        endAddon != null ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getGroupProps(), {
              style: { ...style },
            })}
            className={cn(
              "wui-input-group",
              inputVariants.size[size],
              inputVariants.variant[variant],
              className,
            )}
          >
            {startAddon != null ? (
              <span className="wui-input-group__addon">{startAddon}</span>
            ) : null}
            {prefix != null ? <span className="wui-input-group__prefix">{prefix}</span> : null}
            <input
              ref={labelRef}
              {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps(), {
                ...rest,
                value: controller.getValue(),
                maxLength,
                readOnly,
                onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                  rest.onInput?.(event);
                  if (event.defaultPrevented) return;
                  onValueChange?.(
                    (
                      event.currentTarget as
                        | HTMLInputElement
                        | HTMLTextAreaElement
                        | HTMLSelectElement
                    ).value,
                  );
                },
              })}
              className={cn(
                "wui-input",
                controller.isDisabled() && "wui-input--disabled",
                (clearable ||
                  showCount ||
                  controller.hasRevealToggle() ||
                  startAddon != null ||
                  prefix != null ||
                  suffix != null ||
                  endAddon != null) &&
                  "wui-input--with-addons",
                inputVariants.size[size],
                inputVariants.variant[variant],
              )}
            />
            {showCount ? (
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCountProps())}
                className="wui-input-group__count"
              >
                {controller.getCountText()}
              </span>
            ) : null}
            {controller.hasClearButton() ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getClearProps())}
                className="wui-input-group__clear"
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                }
              </button>
            ) : null}
            {controller.hasRevealToggle() ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getRevealProps())}
                className="wui-input-group__reveal"
              >
                {controller.isRevealed() ? (
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" x2="23" y1="1" y2="23" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            ) : null}
            {suffix != null ? <span className="wui-input-group__suffix">{suffix}</span> : null}
            {endAddon != null ? <span className="wui-input-group__addon">{endAddon}</span> : null}
          </div>
        ) : (
          <input
            ref={labelRef}
            {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps(), {
              ...rest,
              value: controller.getValue(),
              maxLength,
              readOnly,
              onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                rest.onInput?.(event);
                if (event.defaultPrevented) return;
                onValueChange?.(
                  (
                    event.currentTarget as
                      | HTMLInputElement
                      | HTMLTextAreaElement
                      | HTMLSelectElement
                  ).value,
                );
              },
              style: { ...style },
            })}
            className={cn(
              "wui-input",
              controller.isDisabled() && "wui-input--disabled",
              (clearable ||
                showCount ||
                controller.hasRevealToggle() ||
                startAddon != null ||
                prefix != null ||
                suffix != null ||
                endAddon != null) &&
                "wui-input--with-addons",
              inputVariants.size[size],
              inputVariants.variant[variant],
              className,
            )}
          />
        )}
      </InputContext.Provider>
    );
  }),
  { displayName: "Input" },
);
