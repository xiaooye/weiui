"use client";
import { forwardRef, type ReactNode, useMemo, useRef } from "react";
import { useAutoComplete } from "../../headless/components/AutoComplete/use-autocomplete";
import { useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useFloatingMenu } from "../../headless/use-floating-menu";
import { domProps } from "../../headless/utils/dom-props";
import { FormValue } from "../../headless/utils/form-value";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";

export interface AutoCompleteOption {
  value: string;
  label: string;
}

export interface AutoCompleteProps {
  /** Options shown in the suggestion list. */
  options: AutoCompleteOption[];
  /** Controlled selected value. Pair with onValueChange. */
  value?: string;
  /** Initial selected value for uncontrolled mode. */
  defaultValue?: string;
  /** Called when the selected value changes. */
  onValueChange?: (value: string) => void;
  /** Controlled input text. */
  inputValue?: string;
  /** Uncontrolled default input text. */
  defaultInputValue?: string;
  /** Called when the input text changes. */
  onInputValueChange?: (input: string) => void;
  /** Controlled open state of the suggestion list. */
  open?: boolean;
  /** Fires when the open state should change. */
  onOpenChange?: (open: boolean) => void;
  /** Custom predicate replacing the default substring filter. */
  filter?: (query: string, option: AutoCompleteOption) => boolean;
  /** Custom rendering per option. */
  renderOption?: (option: AutoCompleteOption) => ReactNode;
  /** Replaces the default empty message. */
  emptyState?: ReactNode;
  /** Shows an inline clear button when the input has content. */
  clearable?: boolean;
  /** Allows the combobox to accept values not in the option list. */
  allowCustomValue?: boolean;
  /** Placeholder text shown when empty. */
  placeholder?: string;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Text displayed when no options match. */
  emptyText?: string;
  /** Accessible label for the combobox. */
  label?: string;
  /** Shows a loading indicator in the suggestion list. */
  loading?: boolean;
  /** The name the chosen value is submitted under with a native form. */
  name?: string;
  /** The ID of the form the value is submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
}

export const AutoComplete = forwardRef<HTMLDivElement, AutoCompleteProps>(
  (
    {
      options,
      value,
      defaultValue,
      onValueChange,
      inputValue,
      defaultInputValue,
      onInputValueChange,
      open,
      onOpenChange,
      filter,
      renderOption,
      emptyState,
      clearable,
      allowCustomValue,
      placeholder,
      disabled,
      className,
      emptyText = "No results",
      label,
      loading,
      name,
      form,
      required,
    },
    ref,
  ) => {
    useOwnerHeldDiagnostics(
      "AutoComplete",
      { value, onValueChange, open, onOpenChange, disabled },
      [
        ["value", "onValueChange"],
        ["open", "onOpenChange"],
      ],
    );
    const controller = useAutoComplete({
      diagnostics: false,
      options,
      value,
      defaultValue,
      onValueChange,
      inputValue,
      defaultInputValue,
      onInputValueChange,
      open,
      onOpenChange,
      filter,
      allowCustomValue,
      disabled,
      loading,
    });
    const isOpen = controller.isOpen();
    const containerRef = useRef<HTMLDivElement>(null);

    const { refs, floatingStyles } = useFloatingMenu({ open: isOpen });
    const inputRef = useRef<HTMLInputElement | null>(null);
    const setInputRef = useMemo(
      () => mergeRefs<HTMLInputElement>(inputRef, refs.setReference),
      [refs.setReference],
    );

    useOutsidePress(containerRef, controller, isOpen);

    const shown = controller.getItems();

    const renderEmpty = () =>
      emptyState ?? <div className="wui-autocomplete__empty">{emptyText}</div>;

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-autocomplete", className)}
      >
        <div ref={containerRef} className="wui-autocomplete__wrapper">
          <input
            ref={setInputRef}
            {...domProps(controller.getInputProps(), { placeholder, "aria-label": label })}
            className="wui-autocomplete__input"
            // React names the event of each keystroke `onChange`; Core keeps what was typed.
            onChange={(event) => controller.setInputValue(event.currentTarget.value)}
          />
          {clearable && controller.canClear() && (
            <button
              {...domProps(controller.getClearTriggerProps(), {
                // The button goes with the text it clears: focus goes back to the input.
                onClick: () => inputRef.current?.focus(),
              })}
              className="wui-autocomplete__clear"
            >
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
            </button>
          )}
          {isOpen && (
            <div
              ref={refs.setFloating}
              {...domProps(controller.getContentProps(), { style: floatingStyles })}
              className="wui-autocomplete__list"
            >
              {loading && (
                <div
                  {...domProps(controller.getLoadingProps())}
                  className="wui-autocomplete__loading"
                >
                  Loading…
                </div>
              )}
              {!loading && shown.length > 0
                ? shown.map((opt, i) => (
                    // An option takes no focus: the input keeps it, pointing at the highlighted one.
                    <div
                      key={opt.value}
                      {...domProps(controller.getItemProps(i))}
                      className="wui-autocomplete__item"
                    >
                      {renderOption ? renderOption(opt) : opt.label}
                    </div>
                  ))
                : !loading
                  ? renderEmpty()
                  : null}
            </div>
          )}
        </div>
        <FormValue
          component="autocomplete"
          name={name}
          form={form}
          required={required}
          disabled={disabled}
          value={value ?? controller.getState().value}
          onReset={() => {
            // What the owner holds stays as the owner has it.
            if (value === undefined) controller.syncValue(defaultValue ?? "");
            if (inputValue === undefined)
              controller.syncInputValue(
                defaultInputValue ??
                  options.find((option) => option.value === defaultValue)?.label ??
                  "",
              );
          }}
        />
      </div>
    );
  },
);
AutoComplete.displayName = "AutoComplete";
