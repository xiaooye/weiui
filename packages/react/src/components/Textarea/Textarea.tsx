// Generated from packages/core/src/blueprint/components/textarea.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 66b84cd45e59d28a
"use client";
import type { TextareaController } from "@weiui/core";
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
import { useTextarea } from "../../headless/components/Textarea/use-textarea";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useMeasure } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Textarea gives its parts: a new object each render, so that each reads the controller afresh. */
const TextareaContext = /* @__PURE__ */ createContext<{
  readonly controller: TextareaController;
} | null>(null);

/** The classes of Textarea's variants, by prop and value. */
const textareaVariants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;

export interface TextareaProps
  extends Omit<
    ComponentPropsWithoutRef<"textarea">,
    | "autosize"
    | "children"
    | "defaultValue"
    | "disabled"
    | "invalid"
    | "maxLength"
    | "maxRows"
    | "minRows"
    | "onEnter"
    | "onEscape"
    | "onValueChange"
    | "showCount"
    | "size"
    | "value"
    | "variant"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  maxLength?: number;
  /** The textarea grows with its content, between `minRows` and `maxRows`. */
  autosize?: boolean;
  minRows?: number;
  maxRows?: number;
  /** The owner's verdict on whether the textarea is invalid; without one, the field's. */
  invalid?: boolean;
  /** The owner's say on whether the textarea is disabled; without one, the field's. */
  disabled?: boolean;
  /** Shows a character count: the length against `maxLength`, when given. */
  showCount?: boolean;
  /** @remarks Padding and typography scale of the textarea. */
  size?: "sm" | "md" | "lg";
  /**
   * @remarks `field` has a frame of its own. `bare` is the text alone, for a panel that is all
   * about it.
   */
  variant?: "field" | "bare";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Ctrl or ⌘ and Enter were pressed: what it holds. Enter alone is a new line. */
  onEnter?: (value: string) => void;
  /** Escape was pressed: what it holds. A dialog around it stays open then. */
  onEscape?: (value: string) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Textarea = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
    {
      value,
      defaultValue,
      maxLength,
      autosize = false,
      minRows = 2,
      maxRows = 10,
      invalid,
      disabled,
      showCount = false,
      size: suppliedSize,
      variant: suppliedVariant,
      onValueChange,
      onEnter,
      onEscape,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Textarea;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "field") : suppliedVariant;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const controller = useTextarea({
      value,
      defaultValue,
      maxLength,
      autosize,
      minRows,
      maxRows,
      id: rest.id,
      describedBy: attrAriaDescribedby,
      invalid,
      disabled,
      field,
      onEnter: onEnter !== undefined ? (value: string) => onEnter?.(value) : undefined,
      onEscape: onEscape !== undefined ? (value: string) => onEscape?.(value) : undefined,
    });
    useMeasure(textareaRef, "contentHeight", {
      into: (reading) => controller.fit(reading),
      while: controller.isAutosize(),
      style: (measured) => ({
        height: measured.height === undefined ? undefined : `${measured.height}px`,
        "overflow-y": measured.overflowY,
      }),
    });
    useFormReset(textareaRef, () => controller.setValue(defaultValue ?? ""));
    const setRef = useMemo(() => mergeRefs<HTMLTextAreaElement>(ref, textareaRef), [ref]);
    const labelRef = useControlLabelRef<HTMLTextAreaElement>("Textarea", setRef);
    return (
      <TextareaContext.Provider value={{ controller }}>
        {showCount ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getWrapperProps(), {
              style: { ...style },
            })}
            className={cn("wui-textarea-wrapper", className)}
          >
            <textarea
              ref={labelRef}
              {...domProps<ComponentPropsWithoutRef<"textarea">>(controller.getTextareaProps(), {
                ...rest,
                value: controller.getValue(),
                maxLength,
                onInput: (event: ReactInputEvent<HTMLTextAreaElement>) => {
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
                showCount && "wui-textarea--with-count",
                textareaVariants.size[size],
                textareaVariants.variant[variant],
              )}
            />
            <span
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getCountProps())}
              className="wui-textarea__count"
            >
              {controller.getCountText()}
            </span>
          </div>
        ) : (
          <textarea
            ref={labelRef}
            {...domProps<ComponentPropsWithoutRef<"textarea">>(controller.getTextareaProps(), {
              ...rest,
              value: controller.getValue(),
              maxLength,
              onInput: (event: ReactInputEvent<HTMLTextAreaElement>) => {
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
              showCount && "wui-textarea--with-count",
              textareaVariants.size[size],
              textareaVariants.variant[variant],
              className,
            )}
          />
        )}
      </TextareaContext.Provider>
    );
  }),
  { displayName: "Textarea" },
);
