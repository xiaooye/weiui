"use client";

import { Bookmark, Check, MoreHorizontal } from "@weiui/icons/react";
import {
  Button,
  Image,
  List,
  ListItem,
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuTrigger,
} from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const EPISODES = [
  {
    id: "pilot",
    title: "Pilot",
    about: "The harbour master finds a map nobody drew.",
    time: "42 min",
    hue: 210,
  },
  {
    id: "low-water",
    title: "Low water",
    about: "A boat comes back without its crew.",
    time: "39 min",
    hue: 20,
  },
  {
    id: "lighthouse",
    title: "The light goes out",
    about: "Nobody has been up the tower for a year, and the lamp was cleaned this morning.",
    time: "51 min",
    hue: 150,
  },
];

const flip = (ids: readonly string[], id: string) =>
  ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id];

export function ListDemo() {
  const [open, setOpen] = useState("pilot");
  const [saved, setSaved] = useState<readonly string[]>([]);
  const [watched, setWatched] = useState<readonly string[]>([]);
  return (
    <List label="Episodes" style={{ inlineSize: "100%", maxInlineSize: "36rem" }}>
      {EPISODES.map(({ id, title, about, time, hue }) => {
        const save = {
          label: saved.includes(id) ? "Remove from saved" : "Save",
          icon: <Bookmark />,
          on: saved.includes(id),
          onSelect: () => setSaved((ids) => flip(ids, id)),
        };
        const watch = {
          label: watched.includes(id) ? "Not watched" : "Watched",
          icon: <Check />,
          on: watched.includes(id),
          onSelect: () => setWatched((ids) => flip(ids, id)),
        };
        return (
          <Menu key={id} align="end">
            <MenuContextTrigger asChild>
              <ListItem
                href={`#${id}`}
                onSelect={() => setOpen(id)}
                selected={open === id}
                read={watched.includes(id)}
                title={title}
                description={about}
                descriptionLines={1}
                leading={<Image src={landscape(hue, 320, 180)} alt="" ratio="16 / 9" width={88} />}
                meta={time}
                swipeStart={save}
                swipeEnd={watch}
                trailing={
                  <>
                    <MenuTrigger asChild>
                      <Button
                        variant="ghost"
                        color="neutral"
                        iconOnly
                        aria-label={`More for ${title}`}
                      >
                        <MoreHorizontal />
                      </Button>
                    </MenuTrigger>
                    <MenuContent narrow="sheet" title={title}>
                      <MenuItem icon={save.icon} onSelect={save.onSelect}>
                        {save.label}
                      </MenuItem>
                      <MenuItem icon={watch.icon} onSelect={watch.onSelect}>
                        {watch.label}
                      </MenuItem>
                    </MenuContent>
                  </>
                }
              />
            </MenuContextTrigger>
          </Menu>
        );
      })}
    </List>
  );
}
