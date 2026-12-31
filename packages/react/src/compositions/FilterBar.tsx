"use client";

import type { At } from "@weiui/core";
import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "../components/Button";
import { Grid } from "../components/Grid";
import { ScrollArea } from "../components/ScrollArea";
import { Stack, type StackProps } from "../components/Stack";

type Key = string | number;

export interface FilterBarItem<K extends Key = Key> {
  /** Unique within this bar. Empty strings and zero are valid options. */
  value: K;
  label: string;
  count?: number;
  title?: string;
  disabled?: boolean;
}

export type FilterBarProps<K extends Key = Key> = {
  /** Accessible group name, e.g. “Reading progress”. */
  label: string;
  items: readonly FilterBarItem<K>[];
  /** Wrap by default. A scrollable row keeps the full text of each option. */
  overflow?: "wrap" | "scroll";
  size?: "sm" | "md";
  gap?: StackProps["gap"];
  /**
   * Its `size` and `gap` by the size of the room it stands in: each from its size up, over the
   * smaller ones, then over its own props.
   */
  at?: At<{ size: "sm" | "md"; gap: NonNullable<StackProps["gap"]> }>;
  disabled?: boolean;
  /** While applying changes, keep focus and refuse further choices. */
  busy?: boolean;
  empty?: ReactNode;
  /** Optional adjacent control such as Reset or Show more. */
  trailing?: ReactNode;
} & (
  | {
      multiple?: false;
      value: K | null;
      onValueChange: (value: K) => void;
      onReselect?: (value: K) => void;
    }
  | { multiple: true; value: readonly K[]; onValueChange: (value: K[]) => void }
);

// These are independent pressable buttons, not tabs with panels. Keep normal
// Tab traversal; the shortcut keys move focus without applying a filter.
function navigate(event: KeyboardEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return;
  const { currentTarget, key, target } = event;
  if (!(target instanceof HTMLButtonElement) || !target.hasAttribute("data-wui-filter")) return;
  if (key !== "Home" && key !== "End" && key !== "ArrowLeft" && key !== "ArrowRight") return;
  const buttons = Array.from(
    currentTarget.querySelectorAll<HTMLButtonElement>(":scope > button[data-wui-filter]:enabled"),
  );
  const at = buttons.indexOf(target);
  if (at < 0) return;
  const forward = (key === "ArrowRight") !== (getComputedStyle(currentTarget).direction === "rtl");
  const next = key === "Home" ? 0 : key === "End" ? buttons.length - 1 : at + (forward ? 1 : -1);
  event.preventDefault();
  buttons[(next + buttons.length) % buttons.length]?.focus();
}

/** One prop of an `at`, for the component that takes it; nothing where no size gives it. */
function only<P extends object, K extends keyof P>(at: At<P> | undefined, name: K) {
  const own = Object.entries(at ?? {}).flatMap(([size, props]) => {
    const value = (props as Partial<P> | undefined)?.[name];
    return value === undefined ? [] : [[size, { [name]: value }]];
  });
  return own.length === 0 ? undefined : (Object.fromEntries(own) as At<Pick<P, K>>);
}

/** Controlled, named filters. Multi-select preserves choices outside this page of results. */
export function FilterBar<K extends Key>(props: FilterBarProps<K>) {
  const { label, items, disabled, busy, gap = 1, size = "sm", empty, trailing } = props;
  const sizes = only(props.at, "size");
  const gaps = only(props.at, "gap");
  const scroll = props.overflow === "scroll";
  const selected = props.multiple ? new Set(props.value) : null;
  function choose(value: K) {
    if (busy || disabled) return;
    if (props.multiple) {
      props.onValueChange(
        selected?.has(value) ? props.value.filter((v) => v !== value) : [...props.value, value],
      );
    } else if (props.value !== value) props.onValueChange(value);
    else props.onReselect?.(value);
  }
  if (!items.length && trailing == null) return empty ?? null;
  const choices = items.map((item) => {
    const on = selected ? selected.has(item.value) : props.value === item.value;
    const text = item.count == null ? item.label : `${item.label} · ${item.count}`;
    return (
      <Button
        key={`${typeof item.value}:${item.value}`}
        data-wui-filter=""
        size={size}
        at={sizes}
        shape="round"
        variant={on ? "solid" : "soft"}
        aria-pressed={on}
        disabled={disabled || item.disabled}
        dim={busy}
        title={item.title ?? text}
        className={scroll ? undefined : "wui-truncate"}
        onClick={() => choose(item.value)}
      >
        {on ? <u>{text}</u> : text}
      </Button>
    );
  });
  const group = { role: "group", "aria-label": label, "aria-busy": busy, onKeyDown: navigate };
  return scroll ? (
    <ScrollArea axis="x" inset={2}>
      <Grid
        {...group}
        autoFlow="column"
        autoColumns="max-content"
        justifyContent="start"
        alignItems="center"
        columnGap={gap}
        at={gaps}
        paddingBlock={2}
      >
        {choices}
        {!items.length && empty}
        {trailing}
      </Grid>
    </ScrollArea>
  ) : (
    <Stack {...group} direction="row" wrap="wrap" alignItems="center" gap={gap} at={gaps}>
      {choices}
      {!items.length && empty}
      {trailing}
    </Stack>
  );
}
