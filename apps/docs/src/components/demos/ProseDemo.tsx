"use client";

import { Button, Prose, Stack, Text, ToggleGroup, ToggleGroupItem } from "@weiui/react";
import { useState } from "react";

/** Each block of the article, sentence by sentence. */
const BLOCKS = [
  ["h2", ["Reading a harbour at low water"]],
  [
    "p",
    [
      "The harbour looks different twice a day.",
      "At high water it is a sheet of grey with boats on it; at low water it is mud, with one narrow channel down the middle.",
    ],
  ],
  [
    "p",
    [
      "The old hands read it by the posts.",
      "Weed halfway up one means two metres there at high water.",
      "A clean post was put in last winter, and tells you nothing yet.",
    ],
  ],
  ["blockquote", ["If you have to ask how deep it is, wait an hour."]],
  [
    "p",
    [
      "Come in on a rising tide, keep the green posts on your right, and leave the map in its drawer.",
    ],
  ],
] as const;

/** Where each sentence is in the article's text: a block follows another with nothing between. */
const SENTENCES: { from: number; to: number }[] = [];
let end = 0;
for (const [, sentences] of BLOCKS)
  for (const [index, sentence] of sentences.entries()) {
    const from = index === 0 ? end : end + 1;
    end = from + sentence.length;
    SENTENCES.push({ from, to: end });
  }

const SIZES = ["base", "lg", "xl"] as const;

export function ProseDemo() {
  const [now, setNow] = useState(1);
  const [size, setSize] = useState<(typeof SIZES)[number]>("base");
  const [quote, setQuote] = useState("");
  const move = (by: number) => setNow((now + by + SENTENCES.length) % SENTENCES.length);
  return (
    <Stack gap={5} style={{ inlineSize: "100%" }}>
      <Stack direction="row" wrap="wrap" gap={3} alignItems="center" justifyContent="space-between">
        <Stack direction="row" gap={2}>
          <Button color="neutral" variant="soft" size="sm" onClick={() => move(-1)}>
            Previous sentence
          </Button>
          <Button color="neutral" variant="soft" size="sm" onClick={() => move(1)}>
            Next sentence
          </Button>
        </Stack>
        <ToggleGroup
          type="single"
          variant="plain"
          size="sm"
          deselectable={false}
          label="Text size"
          value={size}
          onValueChange={(value) => setSize(value as (typeof SIZES)[number])}
        >
          {SIZES.map((each) => (
            <ToggleGroupItem key={each} value={each}>
              {each}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Stack>
      <Prose
        size={size}
        measure="36em"
        phrases={SENTENCES}
        mark={SENTENCES[now]}
        onPhrase={setNow}
        selection={({ text }) => (
          <Button color="neutral" variant="ghost" size="sm" onClick={() => setQuote(text)}>
            Save quote
          </Button>
        )}
      >
        {BLOCKS.map(([Block, sentences]) => (
          <Block key={sentences[0]}>{sentences.join(" ")}</Block>
        ))}
      </Prose>
      <Text role="status" size="sm" color="muted">
        {quote === "" ? "Press a sentence, or select some words." : `Saved: “${quote}”`}
      </Text>
    </Stack>
  );
}
