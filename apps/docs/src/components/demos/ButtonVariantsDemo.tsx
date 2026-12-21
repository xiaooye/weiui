"use client";

import { Button } from "@weiui/react";
import { useMessages } from "../../i18n/client";

export function ButtonVariantsDemo() {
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
      <Button variant="solid">{labels.solid}</Button>
      <Button variant="outline">{labels.outline}</Button>
      <Button variant="ghost">{labels.ghost}</Button>
      <Button variant="soft">{labels.soft}</Button>
      <Button variant="link">{labels.link}</Button>
    </div>
  );
}
