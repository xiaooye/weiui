"use client";

import dynamic from "next/dynamic";
import { ChartPlaceholder } from "./ChartPlaceholder";
import { WhenVisible } from "./WhenVisible";

const placeholder = (
  <div style={{ display: "grid", gap: "var(--wui-spacing-4)", width: "100%" }}>
    <ChartPlaceholder title="Weekly visits" height={260} />
    <ChartPlaceholder
      title="Empty state"
      description="Pass an empty array to trigger the default EmptyState"
      height={200}
    />
  </div>
);

const ChartLineDemoInner = dynamic(() => import("./ChartLineDemoInner"), {
  ssr: false,
  loading: () => placeholder,
});

export function ChartLineDemo() {
  return (
    <WhenVisible placeholder={placeholder}>
      <ChartLineDemoInner />
    </WhenVisible>
  );
}
