"use client";

import { Bookmark, Home, Pause, Play } from "@weiui/icons/react";
import {
  AppShell,
  AppShellActions,
  AppShellBar,
  AppShellDock,
  AppShellIndex,
  AppShellIndexItem,
  AppShellMain,
  AppShellNav,
  AppShellNavItem,
  AppShellPane,
  Button,
  Heading,
  Image,
  List,
  ListItem,
  Prose,
  Spacer,
  Stack,
  Text,
  useAppShell,
} from "@weiui/react";
import { useState } from "react";
import { landscape } from "./landscape";

interface Story {
  id: string;
  place: string;
  title: string;
  about: string;
  hue: number;
}

const STORIES: readonly Story[] = [
  {
    id: "pilot",
    place: "harbour",
    title: "Pilot",
    about: "The harbour master finds a map nobody drew.",
    hue: 210,
  },
  {
    id: "low-water",
    place: "harbour",
    title: "Low water",
    about: "A boat comes back without its crew.",
    hue: 20,
  },
  {
    id: "light",
    place: "harbour",
    title: "The light goes out",
    about: "Nobody has been up the tower for a year, and the lamp was cleaned this morning.",
    hue: 150,
  },
  {
    id: "pass",
    place: "hills",
    title: "Over the pass",
    about: "The road closes at four. It is ten past three.",
    hue: 260,
  },
  {
    id: "hut",
    place: "hills",
    title: "The upper hut",
    about: "Two names in the visitors' book are in the same hand.",
    hue: 320,
  },
  {
    id: "ferry",
    place: "islands",
    title: "The last ferry",
    about: "It leaves with one passenger more than it sold tickets.",
    hue: 180,
  },
];
const PLACES = [
  { id: "all", label: "All" },
  { id: "harbour", label: "Harbour" },
  { id: "hills", label: "Hills" },
  { id: "islands", label: "Islands" },
];

/** Which layout the shell has now: anything inside it can ask. */
function LayoutName() {
  const { layout } = useAppShell();
  return (
    <Text as="span" size="sm" color="muted">
      {layout}
    </Text>
  );
}

/** What can be done with the open story: a phone has it in AppShellActions instead. */
function StoryButtons(props: { saved: boolean; onSave: () => void; onListen: () => void }) {
  const { layout } = useAppShell();
  if (layout === "phone" || layout === "phone-wide") return null;
  return (
    <>
      <Spacer />
      <Button variant="ghost" color="neutral" startIcon={<Play />} onClick={props.onListen}>
        Listen
      </Button>
      <Button variant="ghost" color="neutral" startIcon={<Bookmark />} onClick={props.onSave}>
        {props.saved ? "Saved" : "Save"}
      </Button>
    </>
  );
}

function Player({ story }: { story: Story }) {
  const { layout } = useAppShell();
  const [paused, setPaused] = useState(false);
  const button = (
    <Button
      variant="ghost"
      color="neutral"
      iconOnly
      aria-label={paused ? "Play" : "Pause"}
      onClick={() => setPaused(!paused)}
    >
      {paused ? <Play /> : <Pause />}
    </Button>
  );
  const cover = <Image src={landscape(story.hue, 80, 80)} alt="" ratio="1 / 1" width={40} />;
  // A phone on its side stands them one over another, the first the lowest.
  if (layout === "phone-wide")
    return (
      <>
        {button}
        {cover}
      </>
    );
  return (
    <Stack direction="row" gap={3} alignItems="center" paddingInline={2}>
      {cover}
      <Text as="span" size="sm" lines={1}>
        {story.title}
      </Text>
      <Spacer />
      {button}
    </Stack>
  );
}

export function AppShellDemo() {
  const [page, setPage] = useState<"stories" | "saved">("stories");
  const [place, setPlace] = useState("all");
  const [open, setOpen] = useState<Story>();
  const [playing, setPlaying] = useState<Story>();
  const [saved, setSaved] = useState<readonly string[]>([]);

  const title =
    page === "saved" ? "Saved" : (PLACES.find(({ id }) => id === place)?.label ?? "All");
  const stories = STORIES.filter((story) =>
    page === "saved" ? saved.includes(story.id) : place === "all" || story.place === place,
  );
  const isSaved = open !== undefined && saved.includes(open.id);
  const save = () => {
    if (open) setSaved(isSaved ? saved.filter((id) => id !== open.id) : [...saved, open.id]);
  };
  const listen = () => setPlaying(open);
  const go = (to: "stories" | "saved") => {
    setPage(to);
    setOpen(undefined);
  };

  return (
    <AppShell
      style={{
        blockSize: "36rem",
        inlineSize: "100%",
        border: "1px solid var(--wui-color-border)",
        borderRadius: "var(--wui-shape-radius-lg)",
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(undefined);
      }}
    >
      <AppShellNav>
        <AppShellNavItem
          label="Stories"
          icon={<Home />}
          current={page === "stories"}
          onSelect={() => go("stories")}
        />
        <AppShellNavItem
          label="Saved"
          icon={<Bookmark />}
          badge={saved.length}
          current={page === "saved"}
          onSelect={() => go("saved")}
        />
      </AppShellNav>
      <AppShellBar>
        <strong>Harbour Radio</strong>
        <Spacer />
        <LayoutName />
      </AppShellBar>
      {page === "stories" && (
        <AppShellIndex>
          {PLACES.map(({ id, label }) => (
            <AppShellIndexItem
              key={id}
              label={label}
              tail={
                id === "all" ? undefined : `${STORIES.filter((story) => story.place === id).length}`
              }
              current={place === id}
              onSelect={() => setPlace(id)}
            />
          ))}
        </AppShellIndex>
      )}
      <AppShellMain>
        <Stack gap={2} paddingInline={4} paddingBlock={3}>
          <Heading level={4} size={3}>
            {title}
          </Heading>
          {stories.length === 0 ? (
            <Text color="muted">Open a story and save it, and it is kept here.</Text>
          ) : (
            <List label={title}>
              {stories.map((story) => (
                <ListItem
                  key={story.id}
                  title={story.title}
                  description={story.about}
                  descriptionLines={1}
                  leading={
                    <Image src={landscape(story.hue, 320, 180)} alt="" ratio="16 / 9" width={88} />
                  }
                  selected={open?.id === story.id}
                  onSelect={() => setOpen(story)}
                />
              ))}
            </List>
          )}
        </Stack>
      </AppShellMain>
      <AppShellPane
        open={open !== undefined}
        kind="read"
        label={open?.title ?? ""}
        backLabel={title}
        onBack={() => setOpen(undefined)}
        bar={<StoryButtons saved={isSaved} onSave={save} onListen={listen} />}
      >
        {open && (
          <Stack gap={4} paddingInline={4} paddingBlock={4}>
            <Image src={landscape(open.hue, 640, 360)} alt="" ratio="16 / 9" />
            <Prose>
              <h4>{open.title}</h4>
              <p>{open.about}</p>
            </Prose>
          </Stack>
        )}
      </AppShellPane>
      {open && (
        <AppShellActions>
          <AppShellNavItem label="Listen" icon={<Play />} onSelect={listen} />
          <AppShellNavItem label={isSaved ? "Saved" : "Save"} icon={<Bookmark />} onSelect={save} />
        </AppShellActions>
      )}
      <AppShellDock player={playing !== undefined}>
        {playing ? (
          <Player key={playing.id} story={playing} />
        ) : (
          <Text as="span" size="sm" color="muted">
            Nothing is playing
          </Text>
        )}
      </AppShellDock>
    </AppShell>
  );
}
