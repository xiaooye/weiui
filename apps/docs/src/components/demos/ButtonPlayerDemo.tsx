"use client";

import { ArrowLeft, ArrowRight, Pause, Play } from "@weiui/icons/react";
import { Button, Image, Stack, Text } from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const CHAPTERS = ["Opening", "The map", "Low water"];

export function ButtonPlayerDemo() {
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [note, setNote] = useState("Chapter 1: Opening");
  const go = (to: number) => {
    const name = CHAPTERS[to];
    if (name === undefined) {
      setNote(to < 0 ? "This is the first chapter." : "This is the last chapter.");
      return;
    }
    setChapter(to);
    setNote(`Chapter ${to + 1}: ${name}`);
  };
  return (
    <Stack gap={3} alignItems="center" style={{ inlineSize: "100%", maxInlineSize: "24rem" }}>
      <Image
        src={landscape(210 + chapter * 60, 640, 360)}
        alt=""
        ratio="16 / 9"
        style={{ inlineSize: "100%" }}
      >
        <Button
          variant="overlay"
          size="xs"
          onClick={() => go(chapter + 1)}
          style={{
            position: "absolute",
            insetBlockEnd: "var(--wui-spacing-3)",
            insetInlineEnd: "var(--wui-spacing-3)",
          }}
        >
          Skip chapter
        </Button>
      </Image>
      <Stack direction="row" gap={4} alignItems="center">
        <Button
          color="neutral"
          variant="ghost"
          shape="round"
          size="lg"
          iconOnly
          dim={chapter === 0}
          aria-label="Previous chapter"
          onClick={() => go(chapter - 1)}
        >
          <ArrowLeft />
        </Button>
        <Button
          color="neutral"
          shape="round"
          size="2xl"
          iconOnly
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Button
          color="neutral"
          variant="ghost"
          shape="round"
          size="lg"
          iconOnly
          dim={chapter === CHAPTERS.length - 1}
          aria-label="Next chapter"
          onClick={() => go(chapter + 1)}
        >
          <ArrowRight />
        </Button>
      </Stack>
      <Text role="status" size="sm" color="muted">
        {note}
      </Text>
    </Stack>
  );
}
