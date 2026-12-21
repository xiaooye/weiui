"use client";

import { Eye, EyeOff } from "@weiui/icons/react";
import { Input } from "@weiui/react";
import { useState } from "react";
import { useMessages } from "../../i18n/client";

export function InputClearableDemo() {
  const t = useMessages().inputDemo;
  const [name, setName] = useState(t.exampleName);
  const [message, setMessage] = useState(t.exampleMessage);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
        maxWidth: 320,
      }}
    >
      <Input
        aria-label={t.name}
        placeholder={t.name}
        clearable
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        aria-label={t.status}
        placeholder={t.write}
        maxLength={60}
        showCount
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <Input
        aria-label={t.password}
        type={show ? "text" : "password"}
        placeholder={t.password}
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        suffix={
          <button
            type="button"
            aria-label={show ? t.hide : t.show}
            onClick={() => setShow((s) => !s)}
            style={{
              background: "transparent",
              border: 0,
              cursor: "pointer",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              color: "var(--wui-color-muted-foreground)",
            }}
          >
            {show ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          </button>
        }
      />
    </div>
  );
}
