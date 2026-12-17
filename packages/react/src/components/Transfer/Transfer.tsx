"use client";
import type { TransferMove, TransferSide } from "@weiui/core";
import { forwardRef } from "react";
import { useTransfer } from "../../headless/components/Transfer/use-transfer";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface TransferItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface TransferProps {
  /** Full item set (source + target). Items appearing in `targetValues` move to the target pane. */
  sourceItems: TransferItem[];
  /** Initial items on the target side (uncontrolled only). */
  targetItems?: TransferItem[];
  /** Controlled list of values currently on the target side. */
  targetValues?: string[];
  /** Called with the updated list of target values (both controlled + uncontrolled). */
  onTargetValuesChange?: (values: string[]) => void;
  /** Called with the current source/target item lists after any move. */
  onChange?: (source: TransferItem[], target: TransferItem[]) => void;
  /** Heading for the source pane. */
  sourceTitle?: string;
  /** Heading for the target pane. */
  targetTitle?: string;
  /** Enable per-pane search input. */
  searchable?: boolean;
  /** Search placeholder shown in each pane's input. */
  searchPlaceholder?: string;
  /** Additional CSS classes merged onto the root. */
  className?: string;
}

export const Transfer = forwardRef<HTMLDivElement, TransferProps>(
  (
    {
      sourceItems,
      targetItems: initialTarget = [],
      targetValues,
      onTargetValuesChange,
      onChange,
      sourceTitle = "Available",
      targetTitle = "Selected",
      searchable = false,
      searchPlaceholder = "Search...",
      className,
    },
    ref,
  ) => {
    const controller = useTransfer<TransferItem>({
      sourceItems,
      targetItems: initialTarget,
      targetValues,
      defaultTargetValues: initialTarget.map((i) => i.value),
      onTargetValuesChange,
      onChange,
      sourceTitle,
      targetTitle,
    });

    const renderList = (side: TransferSide, title: string) => {
      const items = controller.getItems(side);
      const checkedState = controller.getCheckedState(side);
      const count = controller.getCount(side);
      return (
        <div {...domProps(controller.getPanelProps(side))} className="wui-transfer__list">
          <div className="wui-transfer__header">
            <label className="wui-transfer__header-label">
              <input
                {...domProps(controller.getSelectAllProps(side))}
                className="wui-transfer__select-all"
                // "Some checked" is a property of the box, not an attribute Core can write.
                ref={(el) => {
                  if (el) el.indeterminate = checkedState === "mixed";
                }}
              />
              <span>{title}</span>
            </label>
            <span
              style={{
                fontSize: "var(--wui-font-size-xs)",
                color: "var(--wui-color-muted-foreground)",
              }}
            >
              {count.checked}/{count.shown}
            </span>
          </div>
          {searchable && (
            <div className="wui-transfer__search-wrap">
              <input
                {...domProps(controller.getSearchProps(side), { placeholder: searchPlaceholder })}
                className="wui-transfer__search"
                // React names the event of each keystroke `onChange`; Core keeps what was typed.
                onChange={(e) => controller.setSearch(side, e.currentTarget.value)}
              />
            </div>
          )}
          <div {...domProps(controller.getListProps(side))} className="wui-transfer__items">
            {items.map((item, idx) => (
              // The list holds focus and points at the focused item: an item takes no focus.
              <div
                key={item.value}
                {...domProps(controller.getItemProps(side, idx))}
                className="wui-transfer__item"
              >
                <input {...domProps(controller.getItemCheckboxProps(side, idx))} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
      );
    };

    const moveButton = (from: TransferSide, which: TransferMove, glyph: string) => (
      <button
        {...domProps(controller.getMoveTriggerProps(from, which))}
        className="wui-transfer__move-btn"
      >
        {glyph}
      </button>
    );

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-transfer", className)}
      >
        {renderList("source", sourceTitle)}
        <div {...domProps(controller.getControlsProps())} className="wui-transfer__actions">
          {moveButton("source", "all", "\u00BB")}
          {moveButton("source", "checked", "\u203A")}
          {moveButton("target", "checked", "\u2039")}
          {moveButton("target", "all", "\u00AB")}
        </div>
        {renderList("target", targetTitle)}
      </div>
    );
  },
);
Transfer.displayName = "Transfer";
