"use client";

import { Button } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function ButtonSizesDemo() {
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
      <Button size="sm">{labels.small}</Button>
      <Button size="md">{labels.medium}</Button>
      <Button size="lg">{labels.large}</Button>
      <Button size="xl">{labels.extraLarge}</Button>
    </div>
  );
}
