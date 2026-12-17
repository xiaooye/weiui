"use client";
import type { HTMLAttributes } from "react";

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {}

export function MenuSeparator({ ...props }: MenuSeparatorProps) {
  // biome-ignore lint/a11y/useSemanticElements: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  return <div role="separator" {...props} />;
}

MenuSeparator.isSeparator = true;
