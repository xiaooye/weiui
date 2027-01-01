// Generated from packages/core/src/blueprint/components/transfer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated eb2803922b7e2b2b
"use client";
import {
  announceFormValue,
  type CollectionItem,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  type TransferChangeDetails,
  type TransferController,
  transferStrings as transferDefaults,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  useContext,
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
import { useTransfer } from "../../headless/components/Transfer/use-transfer";
import { useDomProperties, useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Transfer gives its parts: a new object each render, so that each reads the controller afresh. */
const TransferContext = /* @__PURE__ */ createContext<{
  readonly controller: TransferController<CollectionItem>;
} | null>(null);

export interface TransferProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultTargetValues"
    | "filter"
    | "form"
    | "name"
    | "onTargetValuesChange"
    | "required"
    | "searchPlaceholder"
    | "searchable"
    | "sourceItems"
    | "sourceTitle"
    | "targetItems"
    | "targetTitle"
    | "targetValues"
  > {
  /** Every item, on either side. An item is on the target side while its value is a target value. */
  sourceItems: readonly CollectionItem[];
  /**
   * Items that may be on the target side without being among `sourceItems`. While the transfer
   * holds its own target values and is given no `defaultTargetValues`, they start on the target
   * side.
   */
  targetItems?: readonly CollectionItem[];
  /**
   * The owner's targetValues, while it holds one: shown as given, and changes are only reported.
   * With `onTargetValuesChange`, the owner holds it.
   */
  targetValues?: readonly string[];
  /** The target values at first, while the transfer holds its own. */
  defaultTargetValues?: readonly string[];
  /** Whether an item is among those a list's search asks for, read each time it is needed. */
  filter?: ListboxFilter<CollectionItem>;
  /** The source list's heading, which also names its select-all box and search. */
  sourceTitle?: string;
  /** The target list's heading. */
  targetTitle?: string;
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** Shows a search field above each list that narrows it by its items' labels. */
  searchable?: boolean;
  /** What each empty search field reads. Default: the strings table's. */
  searchPlaceholder?: string;
  /** Called with the target values a move asks for, and both lists as the move leaves them. */
  onTargetValuesChange?: (values: string[], details: TransferChangeDetails<CollectionItem>) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Transfer = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TransferProps>(function Transfer(
    {
      sourceItems,
      targetItems,
      targetValues,
      defaultTargetValues,
      filter,
      sourceTitle,
      targetTitle,
      name,
      form,
      required = false,
      searchable = false,
      searchPlaceholder,
      onTargetValuesChange,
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
    const transferStrings = useGroupStrings("transfer", transferDefaults);
    const sourceSelectAllRef = useRef<HTMLInputElement>(null);
    const targetSelectAllRef = useRef<HTMLInputElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useTransfer({
      id: rest.id,
      sourceItems,
      targetItems,
      targetValues,
      defaultTargetValues,
      onTargetValuesChange,
      filter,
      sourceTitle,
      targetTitle,
    });
    useDomProperties(sourceSelectAllRef, {
      checked: controller.getCheckedState("source") === true,
      indeterminate: controller.getCheckedState("source") === "mixed",
    });
    useDomProperties(targetSelectAllRef, {
      checked: controller.getCheckedState("target") === true,
      indeterminate: controller.getCheckedState("target") === "mixed",
    });
    const effect0 = targetValues ?? [...controller.getState().targetValues];
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    return (
      <TransferContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(
            fieldValidityProps(
              controller.getRootProps(),
              field,
              formFieldInvalid(formContext, name),
            ),
            rest,
          )}
          className={cn("wui-transfer", className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPanelProps("source"))}
            className="wui-transfer__list"
          >
            <div className="wui-transfer__header">
              <label className="wui-transfer__header-label">
                <input
                  ref={sourceSelectAllRef}
                  {...domProps<ComponentPropsWithoutRef<"input">>(
                    controller.getSelectAllProps("source"),
                  )}
                  className="wui-transfer__select-all"
                />
                <span>{sourceTitle ?? transferStrings.sourceTitle}</span>
              </label>
              <span
                style={{
                  fontSize: "var(--wui-font-size-xs)",
                  color: "var(--wui-color-muted-foreground)",
                }}
              >
                {controller.getCount("source")?.checked === undefined ||
                controller.getCount("source")?.shown === undefined
                  ? undefined
                  : `${controller.getCount("source")?.checked}/${controller.getCount("source")?.shown}`}
              </span>
            </div>
            {searchable ? (
              <div className="wui-transfer__search-wrap">
                <input
                  {...domProps<ComponentPropsWithoutRef<"input">>(
                    controller.getSearchProps("source"),
                    {
                      placeholder: searchPlaceholder ?? transferStrings.searchPlaceholder,
                      onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                        controller.setSearch(
                          "source",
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
                  className="wui-transfer__search"
                />
              </div>
            ) : null}
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps("source"))}
              className="wui-transfer__items"
            >
              {controller.getItems("source").map((sourceItem, sourceIndex) => (
                <Fragment key={sourceItem.value}>
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(
                      controller.getItemProps("source", sourceIndex),
                    )}
                    className="wui-transfer__item"
                  >
                    <input
                      {...domProps<ComponentPropsWithoutRef<"input">>(
                        controller.getItemCheckboxProps("source", sourceIndex),
                      )}
                    />
                    {sourceItem.label}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getControlsProps())}
            className="wui-transfer__actions"
          >
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getMoveTriggerProps("source", "all"),
              )}
              className="wui-transfer__move-btn"
            >
              {"»"}
            </button>
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getMoveTriggerProps("source", "checked"),
              )}
              className="wui-transfer__move-btn"
            >
              {"›"}
            </button>
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getMoveTriggerProps("target", "checked"),
              )}
              className="wui-transfer__move-btn"
            >
              {"‹"}
            </button>
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getMoveTriggerProps("target", "all"),
              )}
              className="wui-transfer__move-btn"
            >
              {"«"}
            </button>
          </div>
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPanelProps("target"))}
            className="wui-transfer__list"
          >
            <div className="wui-transfer__header">
              <label className="wui-transfer__header-label">
                <input
                  ref={targetSelectAllRef}
                  {...domProps<ComponentPropsWithoutRef<"input">>(
                    controller.getSelectAllProps("target"),
                  )}
                  className="wui-transfer__select-all"
                />
                <span>{targetTitle ?? transferStrings.targetTitle}</span>
              </label>
              <span
                style={{
                  fontSize: "var(--wui-font-size-xs)",
                  color: "var(--wui-color-muted-foreground)",
                }}
              >
                {controller.getCount("target")?.checked === undefined ||
                controller.getCount("target")?.shown === undefined
                  ? undefined
                  : `${controller.getCount("target")?.checked}/${controller.getCount("target")?.shown}`}
              </span>
            </div>
            {searchable ? (
              <div className="wui-transfer__search-wrap">
                <input
                  {...domProps<ComponentPropsWithoutRef<"input">>(
                    controller.getSearchProps("target"),
                    {
                      placeholder: searchPlaceholder ?? transferStrings.searchPlaceholder,
                      onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                        controller.setSearch(
                          "target",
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
                  className="wui-transfer__search"
                />
              </div>
            ) : null}
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps("target"))}
              className="wui-transfer__items"
            >
              {controller.getItems("target").map((targetItem, targetIndex) => (
                <Fragment key={targetItem.value}>
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(
                      controller.getItemProps("target", targetIndex),
                    )}
                    className="wui-transfer__item"
                  >
                    <input
                      {...domProps<ComponentPropsWithoutRef<"input">>(
                        controller.getItemCheckboxProps("target", targetIndex),
                      )}
                    />
                    {targetItem.label}
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
          {name != null
            ? (targetValues ?? [...controller.getState().targetValues]).map((entry) => (
                <Fragment key={entry}>
                  <input
                    data-wui-component="transfer"
                    data-part="hiddenInput"
                    type="hidden"
                    name={name}
                    form={form}
                    value={entry}
                    disabled={false}
                    data-required={required ? "" : undefined}
                    aria-hidden="true"
                    onChange={keepTyped}
                  />
                </Fragment>
              ))
            : null}
          <input
            ref={formAnchorRef}
            data-wui-component="transfer"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={false}
            value={targetValues ?? [...controller.getState().targetValues]}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </TransferContext.Provider>
    );
  }),
  { displayName: "Transfer" },
);
