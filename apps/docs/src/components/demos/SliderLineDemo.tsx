"use client";

import { Pause, Play } from "@weiui/icons/react";
import { Button, Image, Slider, Stack, Text } from "@weiui/react";
import { useRef, useState } from "react";
import { landscape } from "./landscape";

const LENGTH = 238;
const CHAPTERS = [
  { value: 0, label: "Opening" },
  { value: 64, label: "The map" },
  { value: 151, label: "Low water" },
];

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The picture of a chapter: a player has one every few seconds. */
const still = (seconds: number) =>
  landscape(210 + 60 * CHAPTERS.filter(({ value }) => value <= seconds).length, 320, 180);

export function SliderLineDemo() {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  // Where it was as it last started, stopped or jumped, which a player would tell.
  const [place, setPlace] = useState(84);
  const since = useRef(0);
  const jump = (to: number) => {
    since.current = performance.now();
    setPlace(to);
  };
  const toggle = () => {
    const played = playing ? (performance.now() - since.current) / 1000 : 0;
    jump(place + played < LENGTH ? place + played : 0);
    setPlaying(!playing);
  };
  return (
    <Stack gap={5} style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
      <Stack direction="row" gap={4} alignItems="center">
        <Button
          color="neutral"
          shape="round"
          size="lg"
          iconOnly
          aria-label={playing ? "Pause" : "Play"}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Slider
          variant="line"
          label="Place in the episode"
          value={place}
          max={LENGTH}
          rate={playing ? 1 : 0}
          buffered={190}
          marks={CHAPTERS}
          hint={({ value, label }) => (
            <Image
              src={still(value)}
              alt=""
              ratio="16 / 9"
              width={160}
              badge={`${label} ${clock(value)}`}
            />
          )}
          formatValueText={(seconds) => `${clock(seconds)} of ${clock(LENGTH)}`}
          onValueCommit={jump}
        />
      </Stack>
      <Stack direction="row" gap={4} alignItems="center">
        <Text as="span" size="sm" color="muted">
          Volume
        </Text>
        <Slider
          variant="line"
          handle="hover"
          label="Volume"
          showTooltip
          value={volume}
          onValueChange={setVolume}
          style={{ maxInlineSize: "8rem" }}
        />
      </Stack>
    </Stack>
  );
}
