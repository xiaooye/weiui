"use client";

import { Button, Card, Heading, Stack, Text } from "@weiui/react";

const BOOKS = [
  { title: "Harbour lights", place: "Chapter 4 · 12 pages left" },
  { title: "The tide tables of a small island", place: "Chapter 2 · 131 pages left" },
];

export function CardFlatDemo() {
  return (
    <Stack
      gap={2}
      paddingInline={4}
      paddingBlock={4}
      style={{
        inlineSize: "100%",
        maxInlineSize: "28rem",
        background: "var(--wui-surface-sunken)",
        borderRadius: "var(--wui-shape-radius-lg)",
      }}
    >
      {BOOKS.map(({ title, place }) => (
        <Card key={title} variant="flat">
          <Stack direction="row" gap={4} alignItems="center" justifyContent="space-between">
            <div style={{ minInlineSize: 0 }}>
              <Heading level={3} size={5} lines={1}>
                {title}
              </Heading>
              <Text size="sm" color="muted" numeric>
                {place}
              </Text>
            </div>
            <Button color="neutral" variant="soft" size="sm" aria-label={`Continue ${title}`}>
              Continue
            </Button>
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
