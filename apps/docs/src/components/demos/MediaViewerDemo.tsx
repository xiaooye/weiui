"use client";

import { Button, Dialog, DialogContent, Image, MediaViewer, Stack } from "@weiui/react";
import { useRef, useState } from "react";
import { landscape } from "./landscape";

const PICTURES = Array.from({ length: 24 }, (_, at) => {
  const [width, height] = at % 3 === 1 ? [1200, 1600] : [1600, 1067];
  return {
    id: `picture-${at}`,
    src: landscape((at * 47) % 360, width, height),
    thumbnail: landscape((at * 47) % 360, 120, 120),
    alt: `Harbour, ${at + 1}`,
    ratio: width / height,
  };
});

export function MediaViewerDemo() {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const thumbs = useRef(new Map<number, HTMLElement>());
  return (
    <>
      <Stack direction="row" wrap="wrap" gap={2}>
        {PICTURES.slice(0, 6).map((picture, index) => (
          <Button
            key={picture.id}
            ref={(node) => {
              if (node) thumbs.current.set(index, node);
              else thumbs.current.delete(index);
            }}
            variant="ghost"
            aria-label={picture.alt}
            onClick={() => {
              setAt(index);
              setOpen(true);
            }}
          >
            <Image src={picture.thumbnail} alt="" width={72} ratio="1" />
          </Button>
        ))}
      </Stack>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="screen" swipeable={false} aria-label="Pictures">
          <MediaViewer
            items={PICTURES}
            at={at}
            onAtChange={setAt}
            onClose={() => setOpen(false)}
            origin={(_, index) => thumbs.current.get(index)}
            rail
            scrubber
            slideshow
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
