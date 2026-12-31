"use client";

import { Image } from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

/** An address no picture comes from, without a request to find that out. */
const NOWHERE = "data:image/png;base64,";

export function ImageDemo() {
  const [tides, setTides] = useState(NOWHERE);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--wui-spacing-4)" }}>
      <Image
        src={landscape(210, 300, 400)}
        alt="Harbour lights"
        placeholder="#526578"
        ratio="3 / 4"
        width={150}
        badge="3 new"
        progress={0.4}
      />
      <Image
        src={tides}
        alt="Tide tables"
        ratio="3 / 4"
        width={150}
        onRetry={() => setTides(landscape(20, 300, 400))}
      />
      <Image
        alt="Low tide"
        ratio="3 / 4"
        width={150}
        fallbackText="Low tide"
        fallbackTone="name"
        fallbackDirection="vertical"
      />
    </div>
  );
}
