"use client";

import { Bookmark } from "@weiui/icons/react";
import { Button, Image, ListItem } from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const BOOKS = [
  { id: "harbour", title: "Harbour lights", left: "12 pages left", hue: 210, progress: 0.9 },
  {
    id: "tides",
    title: "The tide tables of a small island",
    left: "Chapter 2",
    hue: 20,
    progress: 0.2,
  },
  { id: "charts", title: "Sea charts", left: "New", hue: 150, progress: 0 },
];

export function ListItemDemo() {
  const [open, setOpen] = useState("");
  const [saved, setSaved] = useState<readonly string[]>([]);
  return (
    <ul
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))",
        gap: "var(--wui-spacing-6)",
        inlineSize: "100%",
        maxInlineSize: "34rem",
        margin: 0,
        padding: 0,
        listStyle: "none",
      }}
    >
      {BOOKS.map(({ id, title, left, hue, progress }) => (
        <li key={id}>
          <ListItem
            variant="bare"
            onSelect={() => setOpen(id)}
            selected={open === id}
            title={title}
            titleLines={2}
            leading={
              <Image src={landscape(hue, 300, 400)} alt="" ratio="3 / 4" progress={progress} />
            }
            meta={left}
            trailing={
              <Button
                variant="ghost"
                color="neutral"
                iconOnly
                aria-label={`Save ${title}`}
                aria-pressed={saved.includes(id)}
                onClick={() =>
                  setSaved((ids) =>
                    ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id],
                  )
                }
              >
                <Bookmark />
              </Button>
            }
          />
        </li>
      ))}
    </ul>
  );
}
