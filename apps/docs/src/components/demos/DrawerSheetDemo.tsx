"use client";

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHandle,
  DrawerTrigger,
  Image,
  List,
  ListItem,
  ScrollArea,
  Stack,
  Text,
  toast,
} from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

const TITLES = [
  "Pilot",
  "Low water",
  "The light goes out",
  "Over the pass",
  "The upper hut",
  "The last ferry",
];
const EPISODES = Array.from({ length: 24 }, (_, at) => ({
  id: at + 1,
  title: `${at + 1}. ${TITLES[at % TITLES.length]}`,
  time: `${38 + ((at * 7) % 15)} min`,
  hue: (at * 47) % 360,
}));

/** A long list: it opens at two thirds of the page, and shows one of its episodes in its place. */
function Episodes() {
  const [chosen, setChosen] = useState<(typeof EPISODES)[number]>();
  return (
    <Drawer side="bottom" snapPoints={[0.65, "full"]}>
      <DrawerTrigger asChild>
        <Button variant="outline">Episodes</Button>
      </DrawerTrigger>
      <DrawerContent
        title={chosen?.title ?? "Episodes"}
        onBack={chosen && (() => setChosen(undefined))}
      >
        <DrawerHandle />
        <DrawerBody>
          <ScrollArea restoreKey={`drawer-sheet-demo-${chosen?.id ?? "episodes"}`}>
            {chosen ? (
              <Stack gap={3} paddingInline={4} paddingBlock={2}>
                <Image src={landscape(chosen.hue, 640, 360)} alt="" ratio="16 / 9" />
                <Text color="muted" numeric>
                  {chosen.time}
                </Text>
              </Stack>
            ) : (
              <List label="Episodes">
                {EPISODES.map((episode) => (
                  <ListItem
                    key={episode.id}
                    title={episode.title}
                    meta={episode.time}
                    onSelect={() => setChosen(episode)}
                  />
                ))}
              </List>
            )}
          </ScrollArea>
        </DrawerBody>
        <DrawerClose />
      </DrawerContent>
    </Drawer>
  );
}

/** A question: as tall as what it holds. Its handle comes last, for focus to start at Cancel. */
function Remove() {
  return (
    <Drawer side="bottom">
      <DrawerTrigger asChild>
        <Button color="destructive" variant="outline">
          Remove the download
        </Button>
      </DrawerTrigger>
      <DrawerContent title="Remove the download?">
        <Stack paddingInline={4} paddingBlock={[0, 4]}>
          <Text color="muted">24 episodes, 5.1 GB. What you have watched is kept.</Text>
        </Stack>
        <DrawerFooter>
          <Stack direction="row" gap={2}>
            <DrawerClose asChild>
              <Button color="neutral" variant="soft" fullWidth>
                Cancel
              </Button>
            </DrawerClose>
            <DrawerClose asChild>
              <Button color="destructive" fullWidth onClick={() => toast("Removed")}>
                Remove
              </Button>
            </DrawerClose>
          </Stack>
        </DrawerFooter>
        <DrawerHandle />
      </DrawerContent>
    </Drawer>
  );
}

export function DrawerSheetDemo() {
  return (
    <>
      <Episodes />
      <Remove />
    </>
  );
}
