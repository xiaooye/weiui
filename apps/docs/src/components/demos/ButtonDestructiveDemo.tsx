"use client";

import { Button } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function ButtonDestructiveDemo() {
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
      <Button variant="solid" color="destructive">
        {labels.delete}
      </Button>
      <Button variant="outline" color="destructive">
        {labels.cancel}
      </Button>
    </div>
  );
}
