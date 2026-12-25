"use client";

import { ListGroup, ListItem, Switch, toast } from "@weiui/react";
import { useState } from "react";

export function ListGroupDemo() {
  const [subtitles, setSubtitles] = useState(true);
  return (
    <ListGroup label="Playback" style={{ inlineSize: "100%", maxInlineSize: "28rem" }}>
      <ListItem title="Quality" meta="1080p" onSelect={() => toast("Quality")} />
      <ListItem title="Speed" meta="Normal" onSelect={() => toast("Speed")} />
      <ListItem
        title="Subtitles"
        description="Shown when the spoken language is not yours."
        trailing={
          <Switch
            aria-label="Subtitles"
            checked={subtitles}
            onChange={(event) => setSubtitles(event.target.checked)}
          />
        }
      />
    </ListGroup>
  );
}
