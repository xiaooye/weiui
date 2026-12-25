"use client";

import { ToggleGroup, ToggleGroupItem } from "@weiui/react";
import { useState } from "react";

const SPEEDS = ["0.75", "1", "1.25", "1.5", "2"];

export function ToggleGroupPlainDemo() {
  const [speed, setSpeed] = useState("1");
  return (
    <ToggleGroup
      type="single"
      variant="plain"
      deselectable={false}
      label="Playback speed"
      value={speed}
      onValueChange={(value) => setSpeed(value as string)}
    >
      {SPEEDS.map((each) => (
        <ToggleGroupItem key={each} value={each}>
          {each}×
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
