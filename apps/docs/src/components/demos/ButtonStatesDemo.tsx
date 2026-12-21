"use client";

import { Button } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function ButtonStatesDemo() {
  const labels = useMessages().buttonDemo;
  return (
    <div
      style={{
        display: "flex",
        gap: "var(--wui-spacing-3)",
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      <Button>{labels.normal}</Button>
      <Button disabled>{labels.disabled}</Button>
    </div>
  );
}
