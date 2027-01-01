"use client";

import dynamic from "next/dynamic";
import { ChartPlaceholder } from "./ChartPlaceholder";
import { WhenVisible } from "./WhenVisible";

const placeholder = (
  <div style={{ display: "grid", gap: "var(--wui-spacing-4)", width: "100%" }}>
    <ChartPlaceholder title="Revenue vs Expenses" height={260} />
    <ChartPlaceholder
      title="Stacked + brush"
      description="stacked prop shares a stackId across series; showBrush adds a zoom / pan control"
      height={260}
    />
  </div>
);

const ChartBarDemoInner = dynamic(() => import("./ChartBarDemoInner"), {
  ssr: false,
  loading: () => placeholder,
});

export function ChartBarDemo() {
  return (
    <WhenVisible placeholder={placeholder}>
      <ChartBarDemoInner />
    </WhenVisible>
  );
}
