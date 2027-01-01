"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Image,
  List,
  ListItem,
  SearchInput,
  Spacer,
  Stack,
  Text,
} from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const STORIES = ["Pilot", "Low water", "The light goes out", "Over the pass", "The last ferry"];

/** A picture as large as the window, in the dark whatever the page's theme. */
function Picture() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Look at the picture</Button>
      </DialogTrigger>
      <DialogContent size="screen" tone="dark">
        <Stack>
          <Stack direction="row" alignItems="center" paddingInline={[4, 2]} paddingBlock={2}>
            <DialogTitle>Harbour lights</DialogTitle>
            <Spacer />
            <DialogClose />
          </Stack>
          <Spacer />
          <Image
            src={landscape(210, 1280, 720)}
            alt="Hills over a harbour, under a low sun"
            ratio="16 / 9"
            style={{ marginInline: "auto", maxInlineSize: "calc((100dvh - 8rem) * 16 / 9)" }}
          />
          <Spacer />
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

/** A search: its top edge stays where it is as the answers under it come and go. */
function Search() {
  const [words, setWords] = useState("");
  const found = STORIES.filter((title) => title.toLowerCase().includes(words.toLowerCase()));
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Search the stories</Button>
      </DialogTrigger>
      <DialogContent placement="top">
        <DialogTitle className="wui-sr-only">Search the stories</DialogTitle>
        <Stack gap={3}>
          <SearchInput
            aria-label="Search the stories"
            value={words}
            onChange={(event) => setWords(event.target.value)}
          />
          {found.length === 0 ? (
            <Text color="muted">No story is called that.</Text>
          ) : (
            <List label="Stories" density="dense">
              {found.map((title) => (
                <ListItem key={title} title={title} href={`#${encodeURIComponent(title)}`} />
              ))}
            </List>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

export function DialogScreenDemo() {
  return (
    <>
      <Picture />
      <Search />
    </>
  );
}
