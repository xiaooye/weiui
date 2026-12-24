// Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 883351656fcfe4e4
"use client";
import {
  announceFormValue,
  type CollectionItem,
  type ComboboxController,
  comboboxStrings as comboboxDefaults,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
  sayInRegion,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useAutoComplete } from "../../headless/components/AutoComplete/use-autocomplete";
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
} from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { focusAfterRender, useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What AutoComplete gives its parts: a new object each render, so that each reads the controller afresh. */
const AutoCompleteContext = /* @__PURE__ */ createContext<{
  readonly controller: ComboboxController;
  readonly input: RefObject<HTMLInputElement | null>;
  readonly wrapper: RefObject<HTMLDivElement | null>;
  readonly onInteractOutside: ((event: MouseEvent) => void) | undefined;
} | null>(null);

export interface AutoCompleteProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "allowCustomValue"
    | "autoHighlight"
    | "children"
    | "clearable"
    | "defaultInputValue"
    | "defaultValue"
    | "disabled"
    | "emptyState"
    | "emptyText"
    | "filter"
    | "form"
    | "inputValue"
    | "label"
    | "loading"
    | "loop"
    | "name"
    | "onInputValueChange"
    | "onInteractOutside"
    | "onOpenChange"
    | "onValueChange"
    | "open"
    | "openOnFocus"
    | "option"
    | "options"
    | "placeholder"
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
  /** Enter, with no item highlighted, takes the text itself as the value. */
  allowCustomValue?: boolean;
  /** Disables the whole control: the input, and every key and press. */
  disabled?: boolean;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: boolean;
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
  /** The options the list offers, as far as the text leaves them. */
  options: readonly CollectionItem[];
  /** What the list says when the text leaves no option. Default: the strings table's. */
  emptyText?: string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** Names the field (its `aria-label`). */
  label?: string;
  /** What the empty field reads. */
  placeholder?: string;
  /** Offers a button that empties the field while it holds text. */
  clearable?: boolean;
  /**
   * Called when a press lands outside both the list and its field (including the clear button).
   * Call `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the inputValue an interaction asks for. */
  onInputValueChange?: (value: string) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its `option` slot, or a function of what it gives that content. */
  option?:
    | ReactNode
    | ((scope: {
        option: NonNullable<
          ReturnType<ComboboxController["getItems"]>
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      }) => ReactNode);
  /** The content of its `emptyState` slot. */
  emptyState?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const AutoComplete = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AutoCompleteProps>(function AutoComplete(
    {
      inputValue,
      defaultInputValue,
      filter,
      openOnFocus = true,
      autoHighlight = true,
      allowCustomValue = false,
      disabled = false,
      loading = false,
      value,
      defaultValue,
      open,
      loop = false,
      options,
      emptyText,
      name,
      required = false,
      form,
      label,
      placeholder,
      clearable = false,
      onInteractOutside,
      onInputValueChange,
      onValueChange,
      onOpenChange,
      option,
      emptyState,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const comboboxStrings = useGroupStrings("combobox", comboboxDefaults);
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const inputRef = useRef<HTMLInputElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const statusRef = useRef<HTMLElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useAutoComplete({
      inputValue,
      defaultInputValue,
      onInputValueChange,
      items: options,
      filter,
      openOnFocus,
      autoHighlight,
      allowCustomValue,
      disabled,
      loading,
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      open,
      onOpenChange,
      loop,
    });
    useFormReset(formAnchorRef, () => [
      controller.syncValue(defaultValue ?? ""),
      controller.syncInputValue(defaultInputValue ?? controller.getSelectedItem()?.label ?? ""),
    ]);
    const effect0 = value ?? controller.getState().value;
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const effect1 = controller.isOpen() && loading;
    const effect1Arg0 = comboboxStrings.loading;
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = sayInRegion(statusRef.current, effect1Arg0);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect1, effect1Arg0]);
    const labelRef = useControlLabelRef<HTMLDivElement>("AutoComplete", ref);
    const nameRef = useAccessibleNameRef<HTMLDivElement>("AutoComplete", false, labelRef);
    return (
      <AutoCompleteContext.Provider
        value={{
          controller,
          input: inputRef,
          wrapper: wrapperRef,
          onInteractOutside: onInteractOutside,
        }}
      >
        <div
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-autocomplete", className)}
        >
          <div ref={wrapperRef} className="wui-autocomplete__wrapper">
            <input
              ref={inputRef}
              {...domProps<ComponentPropsWithoutRef<"input">>(
                fieldValidityProps(
                  controller.getInputProps(),
                  field,
                  formFieldInvalid(formContext, name),
                  {
                    "aria-label": label ?? attrAriaLabel,
                    "aria-labelledby": attrAriaLabelledby,
                    "aria-describedby": attrAriaDescribedby,
                  },
                ),
                {
                  placeholder,
                  onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                    controller.setInputValue(
                      (
                        event.currentTarget as
                          | HTMLInputElement
                          | HTMLTextAreaElement
                          | HTMLSelectElement
                      ).value,
                    );
                  },
                },
              )}
              className="wui-autocomplete__input"
            />
            {clearable && controller.canClear() ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(
                  controller.getClearTriggerProps(),
                  {
                    onClick: () => {
                      focusAfterRender(inputRef.current);
                    },
                  },
                )}
                className="wui-autocomplete__clear"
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
            {controller.isOpen() ? (
              <AutoCompleteList>
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(
                    controller.getContentProps(labelOf(inputRef.current)),
                  )}
                >
                  {controller.getItems().map((suggestion) => (
                    <Fragment key={suggestion.value}>
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getItemProps(controller.indexOf(suggestion.value)),
                        )}
                        className="wui-autocomplete__item"
                      >
                        {(typeof option === "function" ? option({ option: suggestion }) : option) ??
                          suggestion.label}
                      </div>
                    </Fragment>
                  ))}
                </div>
                {loading ? (
                  <div className="wui-autocomplete__loading">
                    <span aria-hidden="true">{comboboxStrings.loading}</span>
                    <span
                      ref={statusRef}
                      {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLoadingProps())}
                      className="wui-sr-only"
                    />
                  </div>
                ) : null}
                {!loading && controller.getItems().length === 0
                  ? (emptyState ?? (
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getEmptyProps())}
                        className="wui-autocomplete__empty"
                      >
                        {emptyText ?? comboboxStrings.empty}
                      </div>
                    ))
                  : null}
              </AutoCompleteList>
            ) : null}
          </div>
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
            data-wui-component="autocomplete"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getInputProps()?.attributes?.id}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={disabled}
            value={value ?? controller.getState().value}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </AutoCompleteContext.Provider>
    );
  }),
  { displayName: "AutoComplete" },
);

/**
 * The open list, which the autocomplete renders itself and fills: the listbox of the options the
 * text leaves, and beside it the loading status or what it says when none is left.
 */
export interface AutoCompleteListProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /**
   * The open list, which the autocomplete renders itself and fills: the listbox of the options the
   * text leaves, and beside it the loading status or what it says when none is left.
   */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * The open list, which the autocomplete renders itself and fills: the listbox of the options the
 * text leaves, and beside it the loading status or what it says when none is left.
 */
export const AutoCompleteList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AutoCompleteListProps>(function AutoCompleteList(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(AutoCompleteContext), "AutoComplete", "AutoCompleteList");
    const controller = root.controller;
    const elementRef = useRef<HTMLDivElement>(null);
    const inputRef = root.input;
    const wrapperRef = root.wrapper;
    const overlay = useOutsidePress(
      [elementRef, wrapperRef],
      controller,
      controller.isOpen(),
      root.onInteractOutside,
      "release",
    );
    useOverlayLayer(elementRef, controller.isOpen(), {
      anchor: inputRef,
      measure: true,
      offset: 4,
      matchWidth: true,
      onDismiss: () => controller.close(),
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("AutoComplete", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    const elementProps = {
      ...rest,
      onMouseDown: (event: ReactMouseEvent<HTMLDivElement>) => {
        rest.onMouseDown?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
      },
      className: cn("wui-autocomplete__list", className),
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
  { displayName: "AutoCompleteList" },
);
