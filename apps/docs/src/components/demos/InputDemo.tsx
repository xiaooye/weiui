"use client";

import { Input, Label } from "@weiui/react";
import { useId, useState } from "react";
import { useMessages } from "../../i18n/client";

export function InputDemo() {
  const t = useMessages().inputDemo;
  const [value, setValue] = useState("");
  const id = useId();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-1\\.5)",
        maxWidth: "320px",
      }}
    >
      <Label htmlFor={id}>{t.email}</Label>
      <Input
        id={id}
        type="email"
        placeholder="you@example.com"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
}
