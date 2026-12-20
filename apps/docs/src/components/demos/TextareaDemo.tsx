"use client";

import { Label, Textarea } from "@weiui/react";
import { useId, useState } from "react";
import { useMessages } from "../../i18n/client";

export function TextareaDemo() {
  const t = useMessages().inputDemo;
  const [value, setValue] = useState("");
  const id = useId();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-1\\.5)",
        maxWidth: "400px",
      }}
    >
      <Label htmlFor={id}>{t.message}</Label>
      <Textarea
        id={id}
        placeholder={t.more}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={3}
      />
    </div>
  );
}
