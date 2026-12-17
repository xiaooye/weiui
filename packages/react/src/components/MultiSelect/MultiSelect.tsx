"use client";
import { Fragment, forwardRef, type MouseEvent, useRef } from "react";
import { useOutsidePress } from "../../headless/components/Dialog/use-dialog";
import { useMultiSelect } from "../../headless/components/MultiSelect/use-multi-select";
import { useFloatingMenu } from "../../headless/use-floating-menu";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { Spinner } from "../Spinner/Spinner";

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Group name — pair with `grouped` prop on the root to render group headings. */
  group?: string;
  /** When true, the option is not selectable and is skipped during keyboard navigation. */
  disabled?: boolean;
}

export interface MultiSelectProps {
  /** Options shown in the dropdown list. */
  options: MultiSelectOption[];
  /** Controlled selected values. Pair with onChange. */
  value?: string[];
  /** Initial selected values for uncontrolled mode. */
  defaultValue?: string[];
  /** Called when the selection changes. */
  onChange?: (value: string[]) => void;
  /** Placeholder text shown when empty. */
  placeholder?: string;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label for the select. */
  label?: string;
  /** Maximum number of values that may be selected. */
  max?: number;
  /** Allow typing a value that isn't in `options` and creating it on Enter. */
  creatable?: boolean;
  /** Fires when a value typed into search is submitted via Enter (creatable mode). */
  onCreate?: (value: string) => void;
  /** Render a "Select all" row at the top of the dropdown. */
  selectAll?: boolean;
  /** Render group headings based on `option.group`. */
  grouped?: boolean;
  /**
   * Shows a loading state inside the dropdown (spinner + "Loading…" live
   * region) in place of options. The search input stays enabled so the
   * consumer can keep typing while data is fetched.
   */
  loading?: boolean;
}

export const MultiSelect = forwardRef<HTMLDivElement, MultiSelectProps>(
  (
    {
      options,
      value: controlled,
      defaultValue = [],
      onChange,
      placeholder = "Select...",
      disabled,
      className,
      label,
      max,
      creatable,
      onCreate,
      selectAll,
      grouped,
      loading,
    },
    ref,
  ) => {
    const controller = useMultiSelect({
      options,
      value: controlled,
      defaultValue,
      onValueChange: onChange,
      max,
      creatable,
      onCreate,
      disabled,
      loading,
    });
    const selected = controller.getValue();
    const isOpen = controller.isOpen();
    const containerRef = useRef<HTMLDivElement>(null);

    const { refs, floatingStyles } = useFloatingMenu({ open: isOpen });

    useOutsidePress(containerRef, controller, isOpen);

    const filtered = controller.getItems();

    // Build grouped rendering buckets if enabled.
    const groupedOptions: Array<{ group?: string; items: MultiSelectOption[] }> = [];
    if (grouped) {
      const buckets = new Map<string | undefined, MultiSelectOption[]>();
      for (const opt of filtered) {
        const bucket = buckets.get(opt.group);
        if (bucket) bucket.push(opt);
        else buckets.set(opt.group, [opt]);
      }
      for (const [group, items] of buckets) groupedOptions.push({ group, items });
    }

    const renderOption = (opt: MultiSelectOption, i: number) => (
      // An option takes no focus: the trigger or the search field keeps it, and points at the
      // highlighted option.
      <div
        key={opt.value}
        {...domProps(controller.getItemProps(i))}
        className="wui-multi-select__option"
      >
        {opt.label}
      </div>
    );

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-multi-select", className)}
      >
        <div ref={containerRef}>
          <div
            ref={refs.setReference}
            {...domProps(controller.getTriggerProps(), { "aria-label": label })}
            className="wui-multi-select__trigger"
          >
            {selected.length > 0 ? (
              selected.map((val) => (
                <span
                  key={val}
                  {...domProps(controller.getValueProps(val))}
                  className="wui-multi-select__tag"
                >
                  {controller.labelOf(val)}
                  <button
                    {...domProps(controller.getValueRemoveProps(val))}
                    className="wui-multi-select__tag-remove"
                  >
                    &times;
                  </button>
                </span>
              ))
            ) : (
              <span className="wui-multi-select__placeholder">{placeholder}</span>
            )}
          </div>
          {isOpen && (
            <div
              ref={refs.setFloating}
              {...domProps(controller.getContentProps(), { style: floatingStyles })}
              className="wui-multi-select__dropdown"
            >
              <input
                {...domProps(controller.getInputProps(), {
                  placeholder: "Search…",
                  // A click in the search field goes no further up the page, as it never has.
                  onClick: (event: MouseEvent<HTMLInputElement>) => event.stopPropagation(),
                })}
                className="wui-multi-select__search"
                // React names the event of each keystroke `onChange`; Core keeps what was typed.
                onChange={(event) => controller.setInputValue(event.currentTarget.value)}
              />
              {loading ? (
                <div
                  {...domProps(controller.getLoadingProps())}
                  className="wui-multi-select__loading"
                >
                  <Spinner size="sm" label="" aria-hidden="true" />
                  <span>Loading…</span>
                </div>
              ) : (
                <>
                  {selectAll && (
                    <div
                      {...domProps(controller.getSelectAllProps())}
                      className="wui-multi-select__option wui-multi-select__option--all"
                    >
                      {controller.isAllSelected() ? "Deselect all" : "Select all"}
                    </div>
                  )}
                  {grouped
                    ? groupedOptions.map((bucket) => (
                        <Fragment key={bucket.group ?? "__ungrouped"}>
                          {bucket.group && (
                            <div
                              {...domProps(controller.getGroupLabelProps())}
                              className="wui-multi-select__group"
                            >
                              {bucket.group}
                            </div>
                          )}
                          {bucket.items.map((opt) => renderOption(opt, filtered.indexOf(opt)))}
                        </Fragment>
                      ))
                    : filtered.map((opt, i) => renderOption(opt, i))}
                  {controller.canCreate() && (
                    <div
                      {...domProps(controller.getCreateProps())}
                      className="wui-multi-select__option wui-multi-select__option--create"
                    >
                      Create "{controller.getState().inputValue.trim()}"
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  },
);
MultiSelect.displayName = "MultiSelect";
