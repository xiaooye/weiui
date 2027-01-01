"use client";

import {
  Button,
  Heading,
  Image,
  ListItem,
  ScrollArea,
  Stack,
  VirtualList,
  type VirtualListHandle,
} from "@weiui/react";
import { useRef, useState } from "react";
import { landscape } from "./landscape";

const TITLES = [
  "Fog",
  "Low water",
  "The light goes out over the northern breakwater",
  "Two boats too many",
  "What the baker saw from her window at six",
  "A dry rope",
  "Ice on the moorings",
];

interface Entry {
  id: string;
  title: string;
  /** A heading has none. */
  year?: number;
}

/** A harbour's logbooks: a hundred years, ten to a year, under a heading for each decade. */
const ENTRIES: readonly Entry[] = Array.from({ length: 10 }, (_, at) => 1920 + at * 10).flatMap(
  (decade) => [
    { id: `${decade}`, title: `${decade}s` },
    ...Array.from({ length: 100 }, (_, at) => ({
      id: `${decade}-${at}`,
      title: TITLES[(decade / 10 + at * 3) % TITLES.length] ?? "",
      year: decade + Math.floor(at / 10),
    })),
  ],
);

const isHeading = (index: number) => ENTRIES[index]?.year === undefined;

export function VirtualListDemo() {
  const list = useRef<VirtualListHandle>(null);
  const [open, setOpen] = useState("1960-42");
  return (
    <Stack gap={3} style={{ inlineSize: "100%" }}>
      <Button
        color="neutral"
        variant="soft"
        size="sm"
        style={{ alignSelf: "start" }}
        onClick={() => list.current?.scrollToKey(open)}
      >
        Show the open one
      </Button>
      <div
        style={{
          blockSize: "30rem",
          overflow: "clip",
          border: "1px solid var(--wui-color-border)",
          borderRadius: "var(--wui-shape-radius-lg)",
          background: "var(--wui-color-background)",
        }}
      >
        <ScrollArea label="Logbooks" inset={4}>
          <VirtualList
            ref={list}
            label="Logbooks"
            count={ENTRIES.length}
            getKey={(index) => ENTRIES[index]?.id ?? index}
            isHeading={isHeading}
            minLaneWidth={140}
            gap={16}
            rowGap={20}
            estimateSize={(index, width) => (isHeading(index) ? 44 : (width * 4) / 3 + 76)}
          >
            {({ index }) => {
              const { id, title, year } = ENTRIES[index] ?? {};
              return year === undefined ? (
                <Heading level={4} size={5} style={{ paddingBlock: "var(--wui-spacing-2)" }}>
                  {title}
                </Heading>
              ) : (
                <ListItem
                  variant="bare"
                  title={title}
                  titleLines={2}
                  meta={year}
                  leading={
                    <Image src={landscape((index * 47) % 360, 300, 400)} alt="" ratio="3 / 4" />
                  }
                  selected={id === open}
                  onSelect={() => setOpen(id ?? "")}
                />
              );
            }}
          </VirtualList>
        </ScrollArea>
      </div>
    </Stack>
  );
}
