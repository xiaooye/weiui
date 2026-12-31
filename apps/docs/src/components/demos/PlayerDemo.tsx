"use client";

import {
  Button,
  Grid,
  List,
  ListItem,
  Lyrics,
  MediaBar,
  PlayingMark,
  Sparkline,
  Stack,
  Text,
} from "@weiui/react";
import { useState } from "react";

const song = [
  { text: "Low water, and the harbour sleeps", at: 0, translation: "潮水退去，港口睡了" },
  {
    text: "Only the lamps are moving",
    at: 4,
    words: [
      { text: "Only ", at: 4 },
      { text: "the ", at: 4.6 },
      { text: "lamps ", at: 5 },
      { text: "are ", at: 5.8 },
      { text: "moving", at: 6.2, until: 7.4 },
    ],
  },
  { text: "By ten the last boat is in", at: 8 },
  { text: "Nobody counts the hours", at: 12 },
  { text: "Leave a light on the stairs", at: 16 },
  { text: "I will be home by the morning", at: 20 },
];

/** A bar and its words, both on the clock of the same player: told only of a start or a jump. */
export function PlayerDemo() {
  const [place, setPlace] = useState({ position: 0, rate: 0, at: 0 });
  const now = () => place.position + (place.rate * (Date.now() - place.at)) / 1000;
  const go = (position: number, rate: number) => setPlace({ position, rate, at: Date.now() });
  return (
    <Stack gap={4}>
      <Grid templateRows="18rem">
        <Lyrics
          lines={song}
          position={place.position}
          rate={place.rate}
          onSeek={(position) => go(position, 1)}
        />
      </Grid>
      <MediaBar
        title="Low water"
        description="The Lamps"
        position={place.position}
        duration={24}
        rate={place.rate}
        showTime
        onSeek={(position) => go(position, place.rate)}
        onPrevious={() => go(0, place.rate)}
        onNext={() => go(0, place.rate)}
      >
        <Button variant="ghost" color="neutral" onClick={() => go(now(), place.rate ? 0 : 1)}>
          {place.rate ? "Pause" : "Play"}
        </Button>
      </MediaBar>
    </Stack>
  );
}

/** An order a reader changes, by hand or with the arrow keys on a handle. */
export function ReorderDemo() {
  const [songs, setSongs] = useState(["Low water", "Morning boat", "Lamps", "Stairs"]);
  return (
    <List
      label="Up next"
      onReorder={({ from, to }) =>
        setSongs((before) => {
          const after = [...before];
          after.splice(to, 0, ...after.splice(from, 1));
          return after;
        })
      }
    >
      {songs.map((title) => (
        <ListItem
          key={title}
          title={title}
          current={title === "Low water"}
          leading={title === "Low water" ? <PlayingMark /> : undefined}
          handle
        />
      ))}
    </List>
  );
}

const prices = [79, 79, 74, 74, 69, 72, 72, 59, 64, 64, 61, 58];
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export function SparklineDemo() {
  const [target, setTarget] = useState(55);
  return (
    <Stack gap={6} paddingBlock={6}>
      <Sparkline label="Price this year" values={prices} height={32} color="primary" />
      <Sparkline
        label="Price this year"
        values={prices}
        labels={months}
        shape="step"
        height={160}
        filled
        interactive
        target={target}
        onTargetChange={setTarget}
        formatValue={(value) => `$${value}`}
      />
      <Text size="sm" color="muted">{`Tell me at $${target}`}</Text>
    </Stack>
  );
}
