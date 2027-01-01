/*
 * React's fixtures for the content group's scenarios: lists, shelves, cards and players.
 */
import type { ContentFixtureName } from "@weiui/scenarios";
import type { ComponentType } from "react";
import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellNav,
  AppShellNavItem,
} from "../../components/AppShell";
import { AppShellNotice } from "../../components/AppShellNotice";
import { Collapse } from "../../components/Collapse";
import { CommentThread } from "../../components/CommentThread";
import { FeedCard } from "../../components/FeedCard";
import { HeroCard } from "../../components/HeroCard";
import { IconTile } from "../../components/IconTile";
import { Image } from "../../components/Image";
import { List } from "../../components/List";
import { ListGroup } from "../../components/ListGroup";
import { ListItem } from "../../components/ListItem";
import { Lyrics } from "../../components/Lyrics";
import { MediaBar } from "../../components/MediaBar";
import { MediaViewer } from "../../components/MediaViewer";
import { PagedText } from "../../components/PagedText";
import { PlayingMark } from "../../components/PlayingMark";
import { PosterCard } from "../../components/PosterCard";
import { Prose } from "../../components/Prose";
import { ReaderProgress } from "../../components/ReaderProgress";
import { ScrollArea } from "../../components/ScrollArea";
import { Shelf } from "../../components/Shelf";
import { Sparkline } from "../../components/Sparkline";
import { TimePicker } from "../../components/TimePicker";
import { VirtualList } from "../../components/VirtualList";

/** A picture of one pixel, so that a test asks the network for none. */
const PIC = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
const COMMENTS = [
  {
    id: "1",
    author: "Mara",
    text: "It froze in one night.",
    replies: [{ id: "2", author: "Jon", text: "As it did in 1963." }],
  },
  { id: "3", author: "Ines", text: "Is the ferry running?" },
];
const LINES = [
  { text: "Low water", at: 0 },
  { text: "Only the lamps move", at: 4 },
];
const PICTURES = [
  { id: "1", src: PIC, alt: "The harbour at dawn", ratio: 1.5 },
  { id: "2", src: PIC, alt: "Boats in the ice", ratio: 0.8 },
];
const CHAPTERS = [
  {
    id: "1",
    title: "Fog",
    blocks: [
      { id: "1-1", text: "It froze in one night." },
      { id: "1-2", text: "Nobody had seen that since 1963." },
    ],
  },
];
const SECTIONS = [
  { id: "web", items: ["Harbour lights", "Low water"] },
  { id: "desk", title: "On the desk", collapsible: true, items: ["Ice"] },
];
const PRICES = [12, 11, 13, 9, 10];

export const contentFixtures: Record<ContentFixtureName, ComponentType> = {
  "app-shell": () => (
    <>
      <AppShell>
        <AppShellNav>
          <AppShellNavItem label="Home" href="#home" current />
          <AppShellNavItem label="Music" href="#music" />
        </AppShellNav>
        <AppShellBar>
          <strong>Harbour Radio</strong>
        </AppShellBar>
        <AppShellMain>
          <p>Low water is at ten.</p>
        </AppShellMain>
      </AppShell>
    </>
  ),
  "app-shell-notice": () => (
    <>
      <button type="button">Before</button>
      <AppShellNotice open label="Saved to Later." action="Undo" />
    </>
  ),
  collapse: () => (
    <>
      <Collapse open>
        <button type="button">Shown</button>
      </Collapse>
      <Collapse open={false}>
        <button type="button">Hidden</button>
      </Collapse>
      <button type="button">After</button>
    </>
  ),
  "comment-thread": () => (
    <>
      <ScrollArea label="Comments" maxHeight="20rem">
        <CommentThread comments={COMMENTS} />
      </ScrollArea>
    </>
  ),
  "feed-card": () => (
    <>
      <FeedCard
        href="#harbour"
        title="The harbour freezes over"
        author="Mara Holt"
        time="2 hours ago"
        text="The first boats are stuck."
        facts="128 points"
      />
      <button type="button">After</button>
    </>
  ),
  "hero-card": () => (
    <>
      <HeroCard
        title="Harbour lights"
        description="The harbour master finds a map."
        progress={0.4}
        progressLabel="12 minutes left"
        tint="teal"
      />
    </>
  ),
  "icon-tile": () => (
    <>
      <IconTile color="#0a7d5a">Aa</IconTile>
      <button type="button">After</button>
    </>
  ),
  image: () => (
    <>
      <Image src={PIC} alt="A lake at dusk" ratio="16 / 9" />
    </>
  ),
  list: () => (
    <>
      <List label="Recent">
        <ListItem href="#lights" title="Harbour lights" />
        <ListItem href="#tides" title="Tide tables" current />
        <ListItem href="#charts" title="Sea charts" />
      </List>
      <button type="button">After</button>
    </>
  ),
  "list-group": () => (
    <>
      <ListGroup label="Playback">
        <ListItem href="#quality" title="Quality" />
        <ListItem href="#speed" title="Speed" />
      </ListGroup>
    </>
  ),
  lyrics: () => (
    <>
      <Lyrics lines={LINES} position={5} />
    </>
  ),
  "media-bar": () => (
    <>
      <MediaBar title="Low water" description="The Lamps" position={30} duration={180}>
        <button type="button">Play</button>
      </MediaBar>
    </>
  ),
  "media-viewer": () => (
    <>
      <MediaViewer items={PICTURES} />
    </>
  ),
  "paged-text": () => (
    <>
      <PagedText label="Harbour lights" chapters={CHAPTERS} />
    </>
  ),
  "playing-mark": () => (
    <>
      <PlayingMark />
      <button type="button">After</button>
    </>
  ),
  "poster-card": () => (
    <>
      <PosterCard
        href="#harbour"
        title="Harbour lights"
        description="Played yesterday"
        progress={0.4}
      />
      <button type="button">After</button>
    </>
  ),
  prose: () => (
    <>
      <Prose size="lg">
        <h2>Low water</h2>
        <p>By ten the last boat is in.</p>
      </Prose>
    </>
  ),
  "reader-progress": () => (
    <>
      <ReaderProgress value={0.42} chapter="Chapter 12" remaining="8 minutes left" />
    </>
  ),
  "scroll-area": () => (
    <>
      <ScrollArea axis="x" label="Seasons">
        <a href="#spring">Spring</a>
        <a href="#summer">Summer</a>
      </ScrollArea>
    </>
  ),
  shelf: () => (
    <>
      <ScrollArea label="Games" maxHeight="24rem">
        <Shelf label="Games" lanes={3} sections={SECTIONS}>
          {({ id }) => <span>{id}</span>}
        </Shelf>
      </ScrollArea>
    </>
  ),
  sparkline: () => (
    <>
      <Sparkline label="Price" values={PRICES} />
    </>
  ),
  "time-picker": () => (
    <>
      <TimePicker label="Starts at" clearable defaultValue="14:30" />
      <button type="button">After</button>
    </>
  ),
  "virtual-list": () => (
    <>
      <ScrollArea label="Episodes" maxHeight="20rem">
        <VirtualList count={1000} estimateSize={44}>
          {({ index }) => `Episode ${index + 1}`}
        </VirtualList>
      </ScrollArea>
    </>
  ),
};
