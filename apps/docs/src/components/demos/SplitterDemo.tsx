"use client";

import { Splitter, SplitterPanel } from "@weiui/react";
import { useState } from "react";

const panelStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "var(--wui-spacing-4)",
  fontSize: "var(--wui-font-size-sm)",
  color: "var(--wui-color-muted-foreground)",
  background: "var(--wui-color-muted)",
};

export function SplitterDemo() {
  const [sizes, setSizes] = useState<number[]>([35, 65]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-3)",
        width: "100%",
      }}
    >
      <div style={{ height: "220px", width: "100%" }}>
        <Splitter sizes={sizes} onSizesChange={setSizes}>
          <SplitterPanel style={panelStyle}>Nav ({Math.round(sizes[0] ?? 0)}%)</SplitterPanel>
          <SplitterPanel style={panelStyle}>Editor ({Math.round(sizes[1] ?? 0)}%)</SplitterPanel>
        </Splitter>
      </div>
      <p
        style={{
          margin: 0,
          fontSize: "var(--wui-font-size-sm)",
          color: "var(--wui-color-muted-foreground)",
        }}
      >
        Drag the handle or focus it and use arrow keys to resize.
      </p>
    </div>
  );
}
