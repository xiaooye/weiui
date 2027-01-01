"use client";

import { Avatar, Button, FeedCard, Image, ScrollArea, VirtualList } from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const ENTRIES = Array.from({ length: 400 }, (_, at) => ({
  id: `entry-${at}`,
  author: ["Mara Holt", "Jon Reed", "Ines Vale"][at % 3] ?? "",
  title:
    ["The harbour freezes over", "Two boats too many", "A map in the net loft"][(at * 5) % 3] ?? "",
  text:
    at % 4 === 1
      ? ""
      : "The first boats are stuck, and the ferry waits outside the breakwater. ".repeat(
          1 + ((at * 7) % 6),
        ),
  pictures: at % 4 === 3 ? 0 : at % 5 === 2 ? 3 : 1,
  ratio: [3 / 2, 4 / 5, 1, 16 / 9][at % 4] ?? 1,
}));

/** A wall of entries: as many columns as fit, each entry in the shortest. */
export function FeedCardDemo() {
  const [open, setOpen] = useState<string>();
  return (
    <div style={{ blockSize: "36rem", inlineSize: "100%", overflow: "clip" }}>
      <ScrollArea label="Harbour news" inset={3}>
        <VirtualList
          label="Harbour news"
          count={ENTRIES.length}
          getKey={(index) => ENTRIES[index]?.id ?? index}
          minLaneWidth={230}
          gap={12}
          estimateSize={(index, width) => {
            const { pictures = 0, ratio = 1, text = "" } = ENTRIES[index] ?? {};
            return 150 + (pictures ? width / ratio : 0) + (text ? 76 : 0);
          }}
        >
          {({ index }) => {
            const entry = ENTRIES[index];
            if (!entry) return null;
            const { id, author, title, text, pictures, ratio } = entry;
            return (
              <FeedCard
                title={title}
                author={author}
                time="2 h"
                text={text || undefined}
                textLines={3}
                avatar={<Avatar name={author} size="sm" />}
                mediaRatio={ratio}
                media={
                  pictures > 0
                    ? [0, 1, 2]
                        .slice(0, pictures)
                        .map((at) => (
                          <Image
                            key={at}
                            src={landscape((index * 47 + at * 60) % 360, 480, 360)}
                            alt=""
                            fit="cover"
                          />
                        ))
                    : undefined
                }
                facts={`${(index * 37) % 400} points`}
                actions={
                  <Button variant="ghost" color="neutral" size="sm">
                    Save
                  </Button>
                }
                selected={id === open}
                read={index % 6 === 5}
                onSelect={() => setOpen(id)}
              />
            );
          }}
        </VirtualList>
      </ScrollArea>
    </div>
  );
}
