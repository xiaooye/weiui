"use client";

import { Button, Stack, Text } from "@weiui/react";
import { useState } from "react";

const LINES = [
  "The lamps go out along the quay",
  "One by one, and none for me",
  "Somebody hums a song I know",
  "And the tide begins to go",
];

export function TextFocusDemo() {
  const [now, setNow] = useState(1);
  return (
    <Stack gap={4} style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
      <Stack gap={2}>
        {LINES.map((line, index) => (
          <Text key={line} size="2xl" weight="semibold" leading="tight" focus={index === now}>
            {line}
          </Text>
        ))}
      </Stack>
      <Button
        color="neutral"
        variant="soft"
        size="sm"
        onClick={() => setNow((now + 1) % LINES.length)}
        style={{ alignSelf: "start" }}
      >
        Next line
      </Button>
    </Stack>
  );
}
