// Generated from packages/core/src/blueprint/components/select.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 777c7e1c02101dcc
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  labelOf,
  type SelectController,
  selectStrings as selectDefaults,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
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
import { useSelect } from "../../headless/components/Select/use-select";
import {
  useAccessibleNameRef,
  useControlLabelRef,
  useOverlayNameRef,
  useUniqueValue,
} from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { declaredItems, useCollected } from "../../headless/utils/items";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Select gives its parts: a new object each render, so that each reads the controller afresh. */
const SelectContext = /* @__PURE__ */ createContext<{
  readonly controller: SelectController;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly name: string | undefined;
  readonly disabled: boolean | undefined;
  readonly attrAriaDescribedby: string | undefined;
  readonly attrAriaLabel: string | undefined;
  readonly attrAriaLabelledby: string | undefined;
} | null>(null);

export interface SelectProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "loop"
    | "name"
    | "onOpenChange"
    | "onValueChange"
    | "open"
    | "required"
    | "value"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** Whether the arrow keys wrap from the last item to the first and back. */
  loop?: boolean;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  disabled?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /**
   * SelectTrigger, SelectContent and choice items, or a render function receiving the selected
   * value and open state.
   */
  children?:
    | ReactNode
    | ((scope: { value: string; open: ReturnType<SelectController["isOpen"]> }) => ReactNode);
}

export const Select = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SelectProps>(function Select(
    {
      value,
      defaultValue,
      open,
      loop = true,
      name,
      required = false,
      form,
      disabled = false,
      onValueChange,
      onOpenChange,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useSelect({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      open,
      onOpenChange,
      loop,
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? ""));
    const effect0 = value ?? controller.getState().value ?? "";
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const content =
      typeof children === "function"
        ? children({ value: value ?? controller.getState().value, open: controller.isOpen() })
        : children;
    useCollected(controller.syncItems, declaredItems(content, SelectItem));
    return (
      <SelectContext.Provider
        value={{
          controller,
          trigger: triggerRef,
          name: name,
          disabled: disabled,
          attrAriaDescribedby,
          attrAriaLabel,
          attrAriaLabelledby,
        }}
      >
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-select", className)}
        >
          {content}
          {name != null ? (
            <input
              {...domProps<ComponentPropsWithoutRef<"input">>(
                controller.getHiddenInputProps(name, required, disabled),
                { form },
              )}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="select"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getTriggerProps()?.attributes?.id}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={disabled}
            value={value ?? controller.getState().value ?? ""}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </SelectContext.Provider>
    );
  }),
  { displayName: "Select" },
);

export interface SelectTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Trigger content, typically SelectValue and a visual affordance for opening the choices. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SelectTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
    {
      asChild = false,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(SelectContext), "Select", "SelectTrigger");
    const controller = root.controller;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const triggerRef = root.trigger;
    const setRef = useMemo(() => mergeRefs<HTMLButtonElement>(ref, triggerRef), [ref, triggerRef]);
    const labelRef = useControlLabelRef<HTMLButtonElement>("SelectTrigger", setRef);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        fieldValidityProps(
          controller.getTriggerProps(),
          field,
          formFieldInvalid(formContext, root.name),
          {
            "aria-label": attrAriaLabel ?? root.attrAriaLabel,
            "aria-labelledby":
              attrAriaLabelledby ?? (attrAriaLabel != null ? undefined : root.attrAriaLabelledby),
            "aria-describedby": attrAriaDescribedby ?? root.attrAriaDescribedby,
          },
        ),
        { disabled: root.disabled, ...rest },
      ),
      className: cn("wui-select__trigger", className),
    } as const;
    return asChild ? (
      <Slot ref={labelRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={labelRef} {...elementProps}>
        {children}
      </button>
    );
  }),
  { displayName: "SelectTrigger" },
);

/** What the trigger reads: the chosen option's label, or the placeholder. */
export interface SelectValueProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children" | "placeholder"> {
  /** What the trigger reads while nothing is chosen. Default: the strings table's. */
  placeholder?: string;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** What the trigger reads: the chosen option's label, or the placeholder. */
export const SelectValue = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, SelectValueProps>(function SelectValue(
    { placeholder, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SelectContext), "Select", "SelectValue");
    const controller = root.controller;
    const selectStrings = useGroupStrings("select", selectDefaults);
    return (
      <span
        ref={ref}
        {...rest}
        className={cn(
          "wui-select__value",
          !controller.getSelectedItem()?.label && "wui-select__value--placeholder",
          className,
        )}
      >
        {controller.getSelectedItem()?.label || (placeholder ?? selectStrings?.placeholder)}
      </span>
    );
  }),
  { displayName: "SelectValue" },
);

export interface SelectContentProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "onInteractOutside"> {
  /**
   * Called when a press lands outside the list and its trigger. Call `event.preventDefault()` to
   * keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Choice items and related contents of the selection popup. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SelectContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent(
    { onInteractOutside, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SelectContext), "Select", "SelectContent");
    const controller = root.controller;
    const contentRef = useRef<HTMLDivElement>(null);
    const triggerRef = root.trigger;
    const overlay = useOutsidePress(
      [contentRef, triggerRef],
      controller,
      controller.isOpen(),
      onInteractOutside,
      "release",
    );
    useOverlayLayer(contentRef, controller.isOpen(), {
      anchor: triggerRef,
      measure: true,
      offset: 4,
      matchWidth: true,
      onDismiss: () => controller.close(),
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("Select", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!controller.isOpen()) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getContentProps(labelOf(triggerRef.current)),
        {
          ...rest,
          onMouseDown: (event: ReactMouseEvent<HTMLDivElement>) => {
            rest.onMouseDown?.(event);
            if (event.defaultPrevented) return;
            event.preventDefault();
          },
        },
      ),
      className: cn("wui-select__content", className),
    } as const;
    return asChild ? (
      <Slot ref={overlayNameRef} {...elementProps}>
        {content}
      </Slot>
    ) : (
      <div ref={overlayNameRef} {...elementProps}>
        {content}
      </div>
    );
  }),
  { displayName: "SelectContent" },
);

export interface SelectItemProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "disabled" | "value"> {
  /** The option's value. */
  value: string;
  /** Out of reach: the arrows pass over it, and a click chooses nothing. */
  disabled?: boolean;
  /** Visible label and supporting content of the option. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const SelectItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
    { value, disabled = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SelectContext), "Select", "SelectItem");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLDivElement>("SelectItem", asChild, ref);
    useUniqueValue(controller, "Select", "SelectItem", value);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getItemProps(controller.indexOf(value)),
        rest,
      ),
      className: cn("wui-select__item", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={nameRef} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "SelectItem" },
);
