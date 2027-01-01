"use client";

import type { ThreadComment } from "@weiui/core";
import { Avatar, Button, CommentThread, ScrollArea } from "@weiui/react";

const NAMES = ["Mara", "Jon", "Ines", "Tom", "Ada"];
const WORDS = [
  "It froze in one night.",
  "As it did in 1963, when they walked across to the lighthouse and back before noon.",
  "Is the ferry running?",
  "Not before Thursday, says the harbour master.",
];

const make = (id: string, seed: number, depth: number): ThreadComment => ({
  id,
  author: NAMES[seed % NAMES.length],
  text: WORDS[(seed * 3) % WORDS.length],
  time: `${(seed % 11) + 1} h`,
  facts: `${(seed * 13) % 90} points`,
  writer: seed % 5 === 0,
  replies:
    depth > 0
      ? Array.from({ length: (seed % 3) + 1 }, (_, at) =>
          make(`${id}-${at}`, seed + at + 1, depth - 1),
        )
      : [],
  more: depth === 0 && seed % 7 === 0 ? 12 : undefined,
});
const COMMENTS = Array.from({ length: 80 }, (_, at) => make(`c${at}`, at, at % 6));
const points = ({ facts = "0" }: ThreadComment) => Number.parseInt(facts, 10);

export function CommentThreadDemo() {
  return (
    <div style={{ blockSize: "36rem", inlineSize: "100%", overflow: "clip" }}>
      <ScrollArea label="Comments" inset={4}>
        <CommentThread
          comments={COMMENTS}
          sorts={[
            { value: "first", label: "First" },
            { value: "top", label: "Top", compare: (a, b) => points(b) - points(a) },
          ]}
          avatar={({ comment }) => <Avatar name={comment?.author ?? ""} size="sm" />}
          actions={
            <Button variant="link" color="neutral" size="sm">
              Reply
            </Button>
          }
        />
      </ScrollArea>
    </div>
  );
}
