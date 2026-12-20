"use client";

import { Button } from "@weiui/react";
import { useState } from "react";
import { useMessages } from "../../i18n/client";

export function ButtonLoadingDemo() {
  const labels = useMessages().buttonDemo;
  const [loading, setLoading] = useState(false);

  const simulateSave = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1600);
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "var(--wui-spacing-3)",
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      <Button loading>{labels.loading}</Button>
      <Button variant="outline" loading>
        {labels.loading}
      </Button>
      <Button onClick={simulateSave} loading={loading}>
        {loading ? labels.saving : labels.save}
      </Button>
    </div>
  );
}
