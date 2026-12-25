"use client";

import { Pause, Play } from "@weiui/icons/react";
import { Button, Image, ScrollArea, Stack, Text } from "@weiui/react";
import { useEffect, useState } from "react";
import { landscape } from "./landscape";

const STILLS = [
  "The harbour at six",
  "Eleven boats",
  "The twelfth mooring",
  "Fog over the bar",
  "The baker's window",
  "A light, far out",
  "Low water",
  "What the mud kept",
  "The upper hut",
  "The last ferry",
];

/** A story, in the lines it is read aloud in. */
const LINES = [
  "At six the harbour master counts the boats.",
  "There are eleven. Last night there were twelve.",
  "He counts them again from the other end.",
  "At the twelfth mooring the rope is still tied.",
  "It is dry for its whole length, and cut.",
  "Nobody on the quay has heard an engine.",
  "The baker has seen a light, out past the bar.",
  "It went the wrong way, she says: in, then out.",
  "He writes it down as she says it.",
  "Low water is at nine. By then he will know where to look.",
  "He puts the kettle on, and waits for the sea to leave.",
];

export function ScrollAreaDemo() {
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [following, setFollowing] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setNow((line) => (line + 1) % LINES.length), 2200);
    return () => clearInterval(timer);
  }, [playing]);
  return (
    <Stack gap={5} style={{ inlineSize: "100%" }}>
      <ScrollArea axis="x" label="Stills" controls fade snap="start">
        <Stack direction="row" gap={3}>
          {STILLS.map((title, at) => (
            <div key={title}>
              <Image src={landscape(at * 36, 320, 180)} alt="" ratio="16 / 9" width={200} />
              <Text size="sm" color="muted">
                {title}
              </Text>
            </div>
          ))}
        </Stack>
      </ScrollArea>
      <ScrollArea
        label="Low water, read aloud"
        maxHeight={208}
        fade
        follow={following ? { key: now } : null}
        onFollowChange={setFollowing}
      >
        <Stack gap={3}>
          {LINES.map((line, at) => (
            <Text key={line} data-keep={at} size="xl" leading="tight" focus={at === now}>
              {line}
            </Text>
          ))}
        </Stack>
      </ScrollArea>
      <Stack direction="row" gap={2} wrap="wrap">
        <Button
          color="neutral"
          variant="soft"
          size="sm"
          startIcon={playing ? <Pause /> : <Play />}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? "Pause" : "Play"}
        </Button>
        {!following && (
          <Button color="neutral" variant="ghost" size="sm" onClick={() => setFollowing(true)}>
            Back to this line
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
