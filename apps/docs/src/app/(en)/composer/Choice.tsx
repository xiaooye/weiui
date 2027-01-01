"use client";

import { Select, SelectContent, SelectTrigger, SelectValue } from "@weiui/react";
import type { ReactNode } from "react";

/** A labelled choice from a closed list. */
export function Choice({
  id,
  label,
  value,
  describedBy,
  onValueChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  describedBy?: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <span className="wc-label" id={`${id}-label`}>
        {label}
      </span>
      <SelectTrigger
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        className="wui-select__trigger"
      >
        <SelectValue />
        <span aria-hidden="true">▾</span>
      </SelectTrigger>
      <SelectContent className="wui-select__content">{children}</SelectContent>
    </Select>
  );
}
