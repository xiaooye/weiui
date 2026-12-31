// Generated from packages/core/src/blueprint/components/switch.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 1a2489e399a8977c
"use client";
import { type ChoiceController, resetChoiceInput } from "@weiui/core";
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
import { useSwitch } from "../../headless/components/Switch/use-switch";
import { useControlLabelRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useDomProperties } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Switch gives its parts: a new object each render, so that each reads the controller afresh. */
const SwitchContext = /* @__PURE__ */ createContext<{
  readonly controller: ChoiceController;
} | null>(null);

/** The classes of Switch's variants, by prop and value. */
const switchVariants = { size: { sm: "wui-switch--sm", md: "", lg: "wui-switch--lg" } } as const;

export interface SwitchProps
  extends Omit<
    ComponentPropsWithoutRef<"input">,
    | "checked"
    | "children"
    | "defaultChecked"
    | "disabled"
    | "invalid"
    | "label"
    | "offLabel"
    | "onCheckedChange"
    | "onLabel"
    | "size"
    | "wrap"
  > {
  /**
   * The owner's checked, while it holds one: shown as given, and changes are only reported. With
   * `onCheckedChange`, the owner holds it.
   */
  checked?: boolean;
  /** The checked at first, while it holds its own state. */
  defaultChecked?: boolean;
  /** Without a say, its field's. */
  disabled?: boolean;
  /** Marks the control invalid (`aria-invalid`, `data-invalid`). Without a verdict, its field's. */
  invalid?: boolean;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a file
   * name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** @remarks Size of the switch track and thumb. */
  size?: "sm" | "md" | "lg";
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** The content of its `onLabel` slot. */
  onLabel?: ReactNode;
  /** The content of its `offLabel` slot. */
  offLabel?: ReactNode;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: { checked: ReturnType<ChoiceController["isChecked"]> }) => ReactNode);
}

export const Switch = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLInputElement, SwitchProps>(function Switch(
    {
      checked,
      defaultChecked = false,
      disabled,
      invalid,
      label,
      wrap,
      size: suppliedSize,
      onCheckedChange,
      onLabel,
      offLabel,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Switch;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const inputRef = useRef<HTMLInputElement>(null);
    useOwnerHeldDiagnostics(
      "Switch",
      { checked, onChange: rest.onChange, onCheckedChange, disabled },
      [["checked", ["onChange", "onCheckedChange"]]],
    );
    const controller = useSwitch({
      diagnostics: false,
      id: rest.id,
      checked,
      defaultChecked,
      onCheckedChange,
      disabled,
      invalid,
      field,
    });
    useDomProperties(inputRef, {
      checked: controller.isChecked(),
      indeterminate: controller.isIndeterminate(),
    });
    useFormReset(inputRef, () =>
      resetChoiceInput(
        controller.reset,
        controller.isChecked,
        controller.isIndeterminate,
        inputRef.current,
      ),
    );
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, inputRef), [ref]);
    const labelRef = useControlLabelRef<HTMLInputElement>("Switch", setRef);
    const content =
      typeof children === "function" ? children({ checked: controller.isChecked() }) : children;
    const labelProps = domProps<ComponentPropsWithoutRef<"label">>(controller.getLabelProps());
    return (
      <SwitchContext.Provider value={{ controller }}>
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            style: { ...style },
          })}
          className={cn(
            "wui-switch",
            (onLabel != null || offLabel != null) && "wui-switch--with-track-labels",
            switchVariants.size[size],
            className,
          )}
        >
          <span className="wui-switch__control">
            <input
              ref={labelRef}
              {...domProps<ComponentPropsWithoutRef<"input">>(
                controller.getInputProps({ describedBy: { before: attrAriaDescribedby } }),
                rest,
              )}
              className="wui-switch__input"
            />
            {onLabel != null ? (
              <span
                aria-hidden="true"
                className={cn("wui-switch__track-label", "wui-switch__track-label--on")}
              >
                {onLabel}
              </span>
            ) : null}
            {offLabel != null ? (
              <span
                aria-hidden="true"
                className={cn("wui-switch__track-label", "wui-switch__track-label--off")}
              >
                {offLabel}
              </span>
            ) : null}
          </span>
          {children != null || label != null ? (
            <label
              {...labelProps}
              htmlFor={labelProps.htmlFor}
              className={cn(
                "wui-switch__label",
                wrap === "anywhere" && "wui-wrap-anywhere",
                wrap === "pre-wrap" && "wui-wrap-pre",
              )}
            >
              {content ?? label}
            </label>
          ) : null}
        </div>
      </SwitchContext.Provider>
    );
  }),
  { displayName: "Switch" },
);
