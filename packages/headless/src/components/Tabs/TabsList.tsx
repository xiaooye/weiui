"use client";
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useRef,
} from "react";

export type TabsActivationMode = "automatic" | "manual";

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  loop?: boolean;
  activationMode?: TabsActivationMode;
}

export function TabsList({
  children,
  orientation = "horizontal",
  loop = true,
  activationMode = "automatic",
  onKeyDown,
  ...props
}: TabsListProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;
      const isHorizontal = orientation === "horizontal";
      const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";
      const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
      if (e.key !== nextKey && e.key !== prevKey && e.key !== "Home" && e.key !== "End") return;
      const list = ref.current;
      if (!list) return;
      const triggers = Array.from(
        list.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'),
      );
      if (triggers.length === 0) return;
      const active = document.activeElement as HTMLElement | null;
      // biome-ignore lint/complexity/useIndexOf: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
      const currentIdx = triggers.findIndex((t) => t === active);
      let nextIdx = currentIdx;
      if (e.key === nextKey) {
        nextIdx = currentIdx + 1;
        if (nextIdx >= triggers.length) nextIdx = loop ? 0 : triggers.length - 1;
      } else if (e.key === prevKey) {
        nextIdx = currentIdx - 1;
        if (nextIdx < 0) nextIdx = loop ? triggers.length - 1 : 0;
      } else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = triggers.length - 1;
      if (nextIdx !== currentIdx && triggers[nextIdx]) {
        e.preventDefault();
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        triggers[nextIdx]!.focus();
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        if (activationMode === "automatic") triggers[nextIdx]!.click();
      }
    },
    [orientation, loop, activationMode, onKeyDown],
  );

  return (
    <div
      ref={ref}
      role="tablist"
      aria-orientation={orientation}
      onKeyDown={handleKeyDown}
      {...props}
      data-wui-component="tabs"
      data-part="list"
      data-orientation={orientation}
    >
      {children}
    </div>
  );
}
