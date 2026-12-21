"use client";

import { Button, ProgressBar } from "@weiui/react";
import { useEffect, useState } from "react";

export function ProgressBarDemo() {
  const [value, setValue] = useState(0);

  const [running, setRunning] = useState(false);
  const active = running && value < 100;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setValue((v) => Math.min(100, v + 5));
    }, 600);
    return () => clearInterval(id);
  }, [active]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wui-spacing-4)",
        width: "100%",
        maxWidth: "480px",
      }}
    >
      <div>
        <p
          style={{
            margin: 0,
            marginBlockEnd: "var(--wui-spacing-2)",
            fontSize: "var(--wui-font-size-sm)",
            color: "var(--wui-color-muted-foreground)",
          }}
        >
          Upload ({value}%)
        </p>
        <ProgressBar value={value} label="Upload progress" />
        <Button
          type="button"
          onClick={() => {
            if (value === 100) setValue(0);
            setRunning(!active);
          }}
        >
          {active ? "Pause" : value === 100 ? "Replay" : value ? "Resume" : "Start"}
        </Button>
      </div>
      <div>
        <p
          style={{
            margin: 0,
            marginBlockEnd: "var(--wui-spacing-2)",
            fontSize: "var(--wui-font-size-sm)",
            color: "var(--wui-color-muted-foreground)",
          }}
        >
          Success (80%)
        </p>
        <ProgressBar value={80} color="success" />
      </div>
      <div>
        <p
          style={{
            margin: 0,
            marginBlockEnd: "var(--wui-spacing-2)",
            fontSize: "var(--wui-font-size-sm)",
            color: "var(--wui-color-muted-foreground)",
          }}
        >
          Warning (40%) — small
        </p>
        <ProgressBar value={40} color="warning" size="sm" />
      </div>
      <div>
        <p
          style={{
            margin: 0,
            marginBlockEnd: "var(--wui-spacing-2)",
            fontSize: "var(--wui-font-size-sm)",
            color: "var(--wui-color-muted-foreground)",
          }}
        >
          Destructive (25%) — large
        </p>
        <ProgressBar value={25} color="destructive" size="lg" />
      </div>
      <div>
        <p
          style={{
            margin: 0,
            marginBlockEnd: "var(--wui-spacing-2)",
            fontSize: "var(--wui-font-size-sm)",
            color: "var(--wui-color-muted-foreground)",
          }}
        >
          Indeterminate
        </p>
        <ProgressBar indeterminate label="Loading data" />
      </div>
    </div>
  );
}
