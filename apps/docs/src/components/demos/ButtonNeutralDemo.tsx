"use client";

import { Bookmark } from "@weiui/icons/react";
import { Button, Stack } from "@weiui/react";
import { useState } from "react";

export function ButtonNeutralDemo() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack direction="row" wrap="wrap" gap={3} alignItems="center">
      <Button color="neutral">Continue reading</Button>
      <Button color="neutral" variant="soft">
        Add to shelf
      </Button>
      <Button color="neutral" variant="ghost">
        Not now
      </Button>
      <Button color="neutral" variant="link">
        All chapters
      </Button>
      <Button
        color="neutral"
        variant="ghost"
        iconOnly
        aria-label="Save"
        aria-pressed={saved}
        onClick={() => setSaved(!saved)}
      >
        <Bookmark />
      </Button>
    </Stack>
  );
}
