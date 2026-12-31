"use client";

import { Button, Image, PosterCard, ScrollArea, Shelf } from "@weiui/react";
import { landscape } from "./landscape";

const NAMES = [
  "Harbour lights",
  "Low water",
  "Two boats too many",
  "A dry rope",
  "Ice on the moorings",
];
const ids = (from: number, count: number) =>
  Array.from({ length: count }, (_, at) => `game-${from + at}`);
const SECTIONS = [
  { id: "browser", items: ids(0, 60) },
  { id: "desk", title: "On the desk", collapsible: true, items: ids(60, 240) },
];

export function ShelfDemo() {
  return (
    <div style={{ blockSize: "34rem", inlineSize: "100%", overflow: "clip" }}>
      <ScrollArea label="Games" inset={3}>
        <Shelf label="Games" sections={SECTIONS} minItemWidth={130}>
          {({ id }) => {
            const at = Number(id.slice(5));
            return (
              <PosterCard
                title={NAMES[at % NAMES.length]}
                titleLines={1}
                description={`${(at * 7) % 40} hours`}
                href={`#${id}`}
                progress={at % 4 === 1 ? (at % 10) / 10 : undefined}
                badge={at % 9 === 0 ? "New" : undefined}
                picture={
                  at % 5 === 3 ? undefined : (
                    <Image src={landscape((at * 47) % 360, 300, 450)} alt="" fit="cover" />
                  )
                }
                action={<Button size="sm">Play</Button>}
              />
            );
          }}
        </Shelf>
      </ScrollArea>
    </div>
  );
}
