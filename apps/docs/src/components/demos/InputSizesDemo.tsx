"use client";

import { Input } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function InputSizesDemo() {
  const t = useMessages().inputDemo;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
      }}
    >
      <Input size="sm" aria-label={t.sm} placeholder={t.small} style={{ maxWidth: "240px" }} />
      <Input size="md" aria-label={t.md} placeholder={t.medium} style={{ maxWidth: "240px" }} />
      <Input size="lg" aria-label={t.lg} placeholder={t.large} style={{ maxWidth: "240px" }} />
    </div>
  );
}
