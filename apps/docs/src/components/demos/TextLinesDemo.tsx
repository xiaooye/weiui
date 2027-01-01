"use client";

import { Heading, Stack, Text } from "@weiui/react";

const EPISODES = [
  {
    title: "Pilot",
    about:
      "The harbour master finds a map nobody drew. It shows the channel as it will be next spring, and one boat that is not registered anywhere on the coast.",
    time: "42:07",
  },
  {
    title: "The light goes out over the northern breakwater",
    about:
      "Nobody has been up the tower for a year, and the lamp was cleaned this morning. Two people say they saw it burn, and they do not agree on the night.",
    time: "1:08:11",
  },
];

export function TextLinesDemo() {
  return (
    <Stack gap={5} style={{ inlineSize: "100%", maxInlineSize: "24rem" }}>
      {EPISODES.map(({ title, about, time }) => (
        <div key={title}>
          <Stack direction="row" gap={4} alignItems="baseline" justifyContent="space-between">
            <Heading level={3} size={5} lines={1}>
              {title}
            </Heading>
            <Text as="span" size="sm" color="muted" numeric>
              {time}
            </Text>
          </Stack>
          <Text size="sm" leading="relaxed" lines={2}>
            {about}
          </Text>
        </div>
      ))}
    </Stack>
  );
}
