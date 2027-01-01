// Generated from packages/core/src/blueprint/components/combobox.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3e3cf9d24a2ef497
"use client";
import {
  type ComboboxController,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useCombobox } from "../../headless/components/Combobox/use-combobox";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import {
  useAccessibleNameRef,
  useControlLabelRef,
  useOverlayNameRef,
  useUniqueValue,
} from "../../headless/hooks/use-diagnostics";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { declaredItems, useCollected } from "../../headless/utils/items";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Combobox gives its parts: a new object each render, so that each reads the controller afresh. */
const ComboboxContext = /* @__PURE__ */ createContext<{
  readonly controller: ComboboxController;
  readonly input: RefObject<HTMLInputElement | null>;
  readonly name: string | undefined;
  readonly attrAriaDescribedby: string | undefined;
  readonly attrAriaLabel: string | undefined;
  readonly attrAriaLabelledby: string | undefined;
} | null>(null);

export interface ComboboxProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "autoHighlight"
    | "children"
    | "defaultInputValue"
    | "defaultValue"
    | "disabled"
    | "filter"
    | "form"
    | "inputValue"
    | "loop"
    | "name"
    | "onInputValueChange"
    | "onOpenChange"
    | "onValueChange"
    | "open"
    | "openOnFocus"
    | "required"
    | "value"
  > {
  /**
   * The owner's inputValue, while it holds one: shown as given, and changes are only reported. With
   * `onInputValueChange`, the owner holds it.
   */
  inputValue?: string;
  /** The text at first. While absent, the label of the item chosen at first, if any. */
  defaultInputValue?: string;
  /**
   * The filter that narrows the items to those the text asks for, read each time it is needed
   * (`labelContains` is the usual one). While there is none, every item is shown.
   */
  filter?: ListboxFilter;
  /** Open as the input takes focus. */
  openOnFocus?: boolean;
  /**
   * As the text changes, highlight the first item it leaves, so that Enter takes the best match.
   * While the list is empty, its first place stays highlighted for the items still to come. Without
   * it, typing leaves nothing highlighted.
   */
  autoHighlight?: boolean;
  /** Disables the whole control: the input, and every key and press. */
  disabled?: boolean;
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
  /** Called with the inputValue an interaction asks for. */
  onInputValueChange?: (value: string) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: {
        value: string;
        inputValue: string;
        open: ReturnType<ComboboxController["isOpen"]>;
      }) => ReactNode);
}

export const Combobox = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ComboboxProps>(function Combobox(
    {
      inputValue,
      defaultInputValue,
      filter,
      openOnFocus = true,
      autoHighlight = false,
      disabled = false,
      value,
      defaultValue,
      open,
      loop = true,
      name,
      required = false,
      form,
      onInputValueChange,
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
    const inputRef = useRef<HTMLInputElement>(null);
    const controller = useCombobox({
      inputValue,
      defaultInputValue,
      onInputValueChange,
      filter,
      openOnFocus,
      autoHighlight,
      disabled,
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      open,
      onOpenChange,
      loop,
    });
    const content =
      typeof children === "function"
        ? children({
            value: value ?? controller.getState().value,
            inputValue: inputValue ?? controller.getState().inputValue,
            open: controller.isOpen(),
          })
        : children;
    useCollected(controller.syncItems, declaredItems(content, ComboboxItem));
    return (
      <ComboboxContext.Provider
        value={{
          controller,
          input: inputRef,
          name: name,
          attrAriaDescribedby,
          attrAriaLabel,
          attrAriaLabelledby,
        }}
      >
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-combobox", className)}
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
        </div>
      </ComboboxContext.Provider>
    );
  }),
  { displayName: "Combobox" },
);

export interface ComboboxInputProps extends Omit<ComponentPropsWithoutRef<"input">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const ComboboxInput = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxInput(
    {
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(ComboboxContext), "Combobox", "ComboboxInput");
    const controller = root.controller;
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const inputRef = root.input;
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, inputRef), [ref, inputRef]);
    const labelRef = useControlLabelRef<HTMLInputElement>("ComboboxInput", setRef);
    return (
      <input
        ref={labelRef}
        {...domProps<ComponentPropsWithoutRef<"input">>(
          fieldValidityProps(
            controller.getInputProps(),
            field,
            formFieldInvalid(formContext, root.name),
            {
              "aria-label": attrAriaLabel ?? root.attrAriaLabel,
              "aria-labelledby":
                attrAriaLabelledby ?? (attrAriaLabel != null ? undefined : root.attrAriaLabelledby),
              "aria-describedby": attrAriaDescribedby ?? root.attrAriaDescribedby,
            },
          ),
          {
            type: "text",
            ...rest,
            onInput: (event: ReactInputEvent<HTMLInputElement>) => {
              rest.onInput?.(event);
              if (event.defaultPrevented) return;
              controller.setInputValue(
                (event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)
                  .value,
              );
            },
          },
        )}
        className={cn("wui-combobox__input", className)}
      />
    );
  }),
  { displayName: "ComboboxInput" },
);

export interface ComboboxContentProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "onInteractOutside"> {
  /**
   * Called when a press lands outside the list and its field. Call `event.preventDefault()` to keep
   * it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Choice items and empty-state content within the popup. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const ComboboxContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ComboboxContentProps>(function ComboboxContent(
    { onInteractOutside, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ComboboxContext), "Combobox", "ComboboxContent");
    const controller = root.controller;
    const contentRef = useRef<HTMLDivElement>(null);
    const inputRef = root.input;
    const overlay = useOutsidePress(
      [contentRef, inputRef],
      controller,
      controller.isOpen(),
      onInteractOutside,
      "release",
    );
    useOverlayLayer(contentRef, controller.isOpen(), {
      anchor: inputRef,
      measure: true,
      offset: 4,
      matchWidth: true,
      onDismiss: () => controller.close(),
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("Combobox", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!controller.isOpen()) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getContentProps(labelOf(inputRef.current)),
        {
          ...rest,
          onMouseDown: (event: ReactMouseEvent<HTMLDivElement>) => {
            rest.onMouseDown?.(event);
            if (event.defaultPrevented) return;
            event.preventDefault();
          },
        },
      ),
      className: cn("wui-combobox__content", className),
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
  { displayName: "ComboboxContent" },
);

export interface ComboboxItemProps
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

export const ComboboxItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ComboboxItemProps>(function ComboboxItem(
    { value, disabled = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ComboboxContext), "Combobox", "ComboboxItem");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLDivElement>("ComboboxItem", asChild, ref);
    useUniqueValue(controller, "Combobox", "ComboboxItem", value);
    if (!(controller.indexOf(value) >= 0)) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getItemProps(controller.indexOf(value)),
        rest,
      ),
      className: cn("wui-combobox__item", className),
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
  { displayName: "ComboboxItem" },
);

/** What the list shows while no option is left in it. */
export interface ComboboxEmptyProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Message shown when there are no matching choices. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** What the list shows while no option is left in it. */
export const ComboboxEmpty = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ComboboxEmptyProps>(function ComboboxEmpty(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(ComboboxContext), "Combobox", "ComboboxEmpty");
    const controller = root.controller;
    if (!(controller.getItems().length === 0)) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getEmptyProps(), rest),
      className: cn("wui-combobox__empty", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "ComboboxEmpty" },
);
