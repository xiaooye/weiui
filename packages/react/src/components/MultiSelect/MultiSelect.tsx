// Generated from packages/core/src/blueprint/components/multi-select.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6d97274101a0e85c
"use client";
import {
  announceFormValue,
  type CollectionItem,
  fieldValidityProps,
  formFieldInvalid,
  type MultiSelectController,
  type MultiSelectOption,
  multiSelectStrings as multiSelectDefaults,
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
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useMultiSelect } from "../../headless/components/MultiSelect/use-multi-select";
import {
  useAccessibleNameRef,
  useControlLabelRef,
  useOverlayNameRef,
} from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";
import { Spinner } from "../Spinner/Spinner";

/** What MultiSelect gives its parts: a new object each render, so that each reads the controller afresh. */
const MultiSelectContext = /* @__PURE__ */ createContext<{
  readonly controller: MultiSelectController<CollectionItem>;
  readonly container: RefObject<HTMLDivElement | null>;
  readonly trigger: RefObject<HTMLDivElement | null>;
  readonly label: string | undefined;
  readonly loading: boolean | undefined;
  readonly selectAll: boolean | undefined;
  readonly onInteractOutside: ((event: MouseEvent) => void) | undefined;
} | null>(null);

export interface MultiSelectProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "creatable"
    | "defaultValue"
    | "disabled"
    | "form"
    | "grouped"
    | "label"
    | "loading"
    | "loop"
    | "max"
    | "name"
    | "onCreate"
    | "onInteractOutside"
    | "onValueChange"
    | "options"
    | "placeholder"
    | "required"
    | "selectAll"
    | "value"
  > {
  /** The control's label: the search field is named by it ("Search Frameworks"). */
  label?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: readonly string[];
  /** The value at first, while it holds its own state. */
  defaultValue?: readonly string[];
  /** How many values may be chosen at most. */
  max?: number;
  /** Search text that matches no item can be offered for creating, through `onCreate`. */
  creatable?: boolean;
  /** Called with the trimmed search text to create. */
  onCreate?: (value: string) => void;
  /** Disables the whole control: the trigger, the chosen values' remove buttons, every key. */
  disabled?: boolean;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: boolean;
  /** Whether the arrow keys wrap from the last item to the first and back. */
  loop?: boolean;
  /**
   * Lists the items group by group (each item's `group`, see `MultiSelectOption`), the groups in
   * the order they first appear, each under its heading (`getGroups`); the keys walk them in that
   * order.
   */
  grouped?: boolean;
  /** The options to choose from; with `grouped`, each listed under its `group`'s heading. */
  options: readonly MultiSelectOption[];
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** What the combobox reads while nothing is chosen. Default: the strings table's. */
  placeholder?: string;
  /** Offers a first option that chooses every enabled option, or none once all are chosen. */
  selectAll?: boolean;
  /**
   * Called when a press lands outside the list and the multi-select control. Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string[]) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const MultiSelect = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MultiSelectProps>(function MultiSelect(
    {
      label,
      value,
      defaultValue,
      max,
      creatable = false,
      onCreate,
      disabled = false,
      loading = false,
      loop = false,
      grouped = false,
      options,
      name,
      form,
      required = false,
      placeholder,
      selectAll = false,
      onInteractOutside,
      onValueChange,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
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
    const multiSelectStrings = useGroupStrings("multiSelect", multiSelectDefaults);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useMultiSelect({
      id: rest.id,
      label,
      items: options,
      value,
      defaultValue,
      onValueChange,
      max,
      creatable,
      onCreate,
      disabled,
      loading,
      loop,
      grouped,
    });
    useFormReset(formAnchorRef, () => controller.syncValue(defaultValue ?? []));
    const effect0 = controller.getValue();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const labelRef = useControlLabelRef<HTMLDivElement>("MultiSelect", ref);
    const nameRef = useAccessibleNameRef<HTMLDivElement>("MultiSelect", false, labelRef);
    return (
      <MultiSelectContext.Provider
        value={{
          controller,
          container: containerRef,
          trigger: triggerRef,
          label: label,
          loading: loading,
          selectAll: selectAll,
          onInteractOutside: onInteractOutside,
        }}
      >
        <div
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-multi-select", className)}
        >
          <div ref={containerRef}>
            <div
              ref={triggerRef}
              {...domProps<ComponentPropsWithoutRef<"div">>(
                fieldValidityProps(
                  controller.getTriggerProps(),
                  field,
                  formFieldInvalid(formContext, name),
                  {
                    "aria-label": label ?? attrAriaLabel,
                    "aria-labelledby": attrAriaLabelledby,
                    "aria-describedby": attrAriaDescribedby,
                  },
                ),
              )}
              className="wui-multi-select__trigger"
            >
              {!(controller.getValue().length === 0) ? (
                controller.getValue().map((chosen) => (
                  <Fragment key={chosen}>
                    <span
                      {...domProps<ComponentPropsWithoutRef<"span">>(
                        controller.getValueProps(chosen),
                      )}
                      className="wui-multi-select__tag"
                    >
                      {controller.labelOf(chosen)}
                      <button
                        {...domProps<ComponentPropsWithoutRef<"button">>(
                          controller.getValueRemoveProps(chosen),
                        )}
                        className="wui-multi-select__tag-remove"
                      >
                        {"×"}
                      </button>
                    </span>
                  </Fragment>
                ))
              ) : (
                <span className="wui-multi-select__placeholder">
                  {placeholder ?? multiSelectStrings.placeholder}
                </span>
              )}
            </div>
            {controller.isOpen() ? <MultiSelectList /> : null}
          </div>
          {name != null
            ? controller.getValue().map((entry) => (
                <Fragment key={entry}>
                  <input
                    data-wui-component="multi-select"
                    data-part="hiddenInput"
                    type="hidden"
                    name={name}
                    form={form}
                    value={entry}
                    disabled={disabled}
                    data-required={required ? "" : undefined}
                    aria-hidden="true"
                    onChange={keepTyped}
                  />
                </Fragment>
              ))
            : null}
          <input
            ref={formAnchorRef}
            data-wui-component="multi-select"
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
            value={controller.getValue()}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </MultiSelectContext.Provider>
    );
  }),
  { displayName: "MultiSelect" },
);

/**
 * The open list, which the multi-select renders itself: its search field, then the listbox of
 * options.
 */
export interface MultiSelectListProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The open list, which the multi-select renders itself: its search field, then the listbox of
 * options.
 */
export const MultiSelectList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MultiSelectListProps>(function MultiSelectList(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(MultiSelectContext), "MultiSelect", "MultiSelectList");
    const controller = root.controller;
    const multiSelectStrings = useGroupStrings("multiSelect", multiSelectDefaults);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const statusRef = useRef<HTMLSpanElement>(null);
    const triggerRef = root.trigger;
    const containerRef = root.container;
    useOutsidePress(
      [dropdownRef, containerRef],
      controller,
      controller.isOpen(),
      root.onInteractOutside,
      "release",
    );
    useOverlayLayer(dropdownRef, controller.isOpen(), {
      anchor: triggerRef,
      measure: true,
      offset: 4,
      matchWidth: true,
      onDismiss: () => controller.close(),
    });
    const effect0 = root.loading;
    const effect0Arg0 = multiSelectStrings.loading;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = sayInRegion(statusRef.current, effect0Arg0);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0, effect0Arg0]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, dropdownRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("MultiSelect", undefined, setRef);
    return (
      <div ref={overlayNameRef} {...rest} className={cn("wui-multi-select__dropdown", className)}>
        <input
          {...domProps<ComponentPropsWithoutRef<"input">>(controller.getInputProps(), {
            placeholder: multiSelectStrings.searchPlaceholder,
            onInput: (event: ReactInputEvent<HTMLInputElement>) => {
              controller.setInputValue(
                (event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)
                  .value,
              );
            },
          })}
          className="wui-multi-select__search"
        />
        {root.loading ? (
          <div className="wui-multi-select__loading">
            <span aria-hidden="true">
              <Spinner size="sm" label="" />
              {multiSelectStrings.loading}
            </span>
            <span
              ref={statusRef}
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLoadingProps())}
              className="wui-sr-only"
            />
          </div>
        ) : null}
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), {
            "aria-label": root.label,
            onMouseDown: (event: ReactMouseEvent<HTMLDivElement>) => {
              event.preventDefault();
            },
          })}
        >
          {!root.loading ? (
            <>
              {root.selectAll ? (
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSelectAllProps())}
                  className={cn("wui-multi-select__option", "wui-multi-select__option--all")}
                >
                  {controller.getSelectAllText()}
                </div>
              ) : null}
              {controller.getGroups().map((group) => (
                <Fragment key={group.label ?? "__ungrouped"}>
                  {group.label ? (
                    <div
                      {...domProps<ComponentPropsWithoutRef<"div">>(
                        controller.getGroupLabelProps(),
                      )}
                      className="wui-multi-select__group"
                    >
                      {group.label}
                    </div>
                  ) : null}
                  {group.items.map((entry) => (
                    <Fragment key={entry.item?.value}>
                      <div
                        {...domProps<ComponentPropsWithoutRef<"div">>(
                          controller.getItemProps(entry.index),
                        )}
                        className="wui-multi-select__option"
                      >
                        {entry.item?.label}
                      </div>
                    </Fragment>
                  ))}
                </Fragment>
              ))}
              {controller.canCreate() ? (
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getCreateProps())}
                  className={cn("wui-multi-select__option", "wui-multi-select__option--create")}
                >
                  {controller.getCreateText()}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    );
  }),
  { displayName: "MultiSelectList" },
);
