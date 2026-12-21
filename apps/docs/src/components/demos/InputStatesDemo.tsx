"use client";

import { Input } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function InputStatesDemo() {
  const t = useMessages().inputDemo;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
      }}
    >
      <Input aria-label={t.defaultLabel} placeholder={t.normal} style={{ maxWidth: "240px" }} />
      <Input
        invalid
        aria-label={t.invalidLabel}
        placeholder={t.invalid}
        style={{ maxWidth: "240px" }}
      />
      <Input
        disabled
        aria-label={t.disabledLabel}
        placeholder={t.disabled}
        style={{ maxWidth: "240px" }}
      />
      <Input
        readOnly
        aria-label={t.readLabel}
        defaultValue={t.read}
        style={{ maxWidth: "240px" }}
      />
    </div>
  );
}
