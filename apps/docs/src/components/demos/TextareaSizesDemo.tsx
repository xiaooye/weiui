"use client";

import { Textarea } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function TextareaSizesDemo() {
  const t = useMessages().inputDemo;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
      }}
    >
      <Textarea
        size="sm"
        aria-label={t.taSm}
        placeholder={t.small}
        rows={2}
        style={{ maxWidth: "400px" }}
      />
      <Textarea
        size="md"
        aria-label={t.taMd}
        placeholder={t.medium}
        rows={2}
        style={{ maxWidth: "400px" }}
      />
      <Textarea
        size="lg"
        aria-label={t.taLg}
        placeholder={t.large}
        rows={2}
        style={{ maxWidth: "400px" }}
      />
    </div>
  );
}
