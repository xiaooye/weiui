"use client";

import dynamic from "next/dynamic";
import { ChartPlaceholder } from "./ChartPlaceholder";
import { WhenVisible } from "./WhenVisible";

const placeholder = (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
      gap: "var(--wui-spacing-4)",
      width: "100%",
    }}
  >
    <ChartPlaceholder title="Users (Area)" height={220} />
    <ChartPlaceholder title="Traffic (Pie)" height={220} />
    <ChartPlaceholder title="Traffic (Donut)" height={220} />
    <ChartPlaceholder title="Capability (Radar)" height={220} />
  </div>
);

const ChartAreaPieRadarDemoInner = dynamic(() => import("./ChartAreaPieRadarDemoInner"), {
  ssr: false,
  loading: () => placeholder,
});

export function ChartAreaPieRadarDemo() {
  return (
    <WhenVisible placeholder={placeholder}>
      <ChartAreaPieRadarDemoInner />
    </WhenVisible>
  );
}
