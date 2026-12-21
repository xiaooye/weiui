"use client";

import { Input } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function InputAddonsDemo() {
  const t = useMessages().inputDemo;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
      }}
    >
      <Input
        aria-label={t.amount}
        startAddon="$"
        endAddon="USD"
        placeholder="0.00"
        style={{ maxWidth: "280px" }}
      />
      <Input
        aria-label={t.url}
        startAddon="https://"
        placeholder="example.com"
        style={{ maxWidth: "280px" }}
      />
      <Input
        aria-label={t.search}
        endAddon="⌕"
        placeholder={t.search}
        style={{ maxWidth: "280px" }}
      />
    </div>
  );
}
