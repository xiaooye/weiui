"use client";
import { forwardRef, useEffect, useMemo, useRef } from "react";
import { useTextarea } from "../../headless/components/Textarea/use-textarea";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { useFieldController } from "../Field/Field";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Marks the textarea as invalid. Falls back to the parent `<Field>` error state when omitted. */
  invalid?: boolean;
  /** Visual size. Controls height, padding, and font size. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Grow the textarea to fit its content, bounded by minRows/maxRows. */
  autosize?: boolean;
  /** Minimum visible rows when autosize is enabled. Defaults to 2. */
  minRows?: number;
  /** Maximum visible rows when autosize is enabled. Defaults to 10. */
  maxRows?: number;
  /** Show a character counter. Pair with `maxLength` for "X / N" format. */
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      invalid,
      size = "md",
      autosize,
      minRows = 2,
      maxRows = 10,
      showCount,
      value,
      defaultValue,
      maxLength,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const field = useFieldController();
    const textarea = useTextarea({
      defaultValue: defaultValue === undefined ? undefined : String(defaultValue),
      value: value === undefined ? undefined : String(value),
      maxLength,
      autosize,
      minRows,
      maxRows,
      id: props.id,
      describedBy,
      invalid,
      disabled: props.disabled,
      field,
    });
    const sizeClass = size === "sm" ? "wui-input--sm" : size === "lg" ? "wui-input--lg" : "";

    const innerRef = useRef<HTMLTextAreaElement | null>(null);
    const setRefs = useMemo(() => mergeRefs<HTMLTextAreaElement>(innerRef, ref), [ref]);
    const checkedRef = useControlLabelRef<HTMLTextAreaElement>("Textarea", setRefs);
    // A native reset puts the textarea back to its default value: the count follows it. (A value
    // the owner holds stays as the owner has it.)
    useFormReset(innerRef, () => textarea.setValue(innerRef.current?.defaultValue ?? ""));

    // Fits the height to the content, after every render: whatever changed the content, typing or
    // an owner's new value, has been rendered by then. The page measures; Core decides the height.
    useEffect(() => {
      const ta = innerRef.current;
      if (!ta || !textarea.isAutosize()) return;
      const styles = typeof window !== "undefined" ? window.getComputedStyle(ta) : null;
      ta.style.height = "auto";
      const fit = textarea.fit({
        scrollHeight: ta.scrollHeight,
        lineHeight: styles ? parseFloat(styles.lineHeight) || 20 : 20,
        paddingY: styles
          ? (parseFloat(styles.paddingTop) || 0) + (parseFloat(styles.paddingBottom) || 0)
          : 0,
        borderY: styles
          ? (parseFloat(styles.borderTopWidth) || 0) + (parseFloat(styles.borderBottomWidth) || 0)
          : 0,
      });
      ta.style.height = `${fit.height}px`;
      ta.style.overflowY = fit.overflowY;
    });

    const textareaEl = (
      <textarea
        {...domProps(textarea.getTextareaProps(), {
          ref: checkedRef,
          className: cn("wui-input", sizeClass, showCount ? "wui-textarea--with-count" : className),
          value: value as string | undefined,
          defaultValue: defaultValue as string | undefined,
          maxLength,
          // React asks a field that is given a value for an `onChange`; Core takes the typing from
          // the input event.
          onChange: value === undefined ? undefined : keepTyped,
          ...props,
        })}
      />
    );

    if (!showCount) return textareaEl;

    return (
      <div
        {...domProps(textarea.getWrapperProps(), {
          className: cn("wui-textarea-wrapper", className),
        })}
      >
        {textareaEl}
        <span {...domProps(textarea.getCountProps(), { className: "wui-textarea__count" })}>
          {textarea.getCountText()}
        </span>
      </div>
    );
  },
);
Textarea.displayName = "Textarea";
