/*
 * Vue's fixtures for the content group's scenarios: lists, shelves, cards and players.
 */
import type { ContentFixtureName } from "@weiui/scenarios";
import type { Component } from "vue";
import { fixture } from "./shared";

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

export const contentFixtures: Record<ContentFixtureName, Component> = {
  "app-shell": fixture(
    `<AppShell><AppShellNav><AppShellNavItem label="Home" href="#home" current /><AppShellNavItem label="Music" href="#music" /></AppShellNav><AppShellBar><strong>Harbour Radio</strong></AppShellBar><AppShellMain><p>Low water is at ten.</p></AppShellMain></AppShell>`,
  ),
  "app-shell-notice": fixture(
    `<button type="button">Before</button><AppShellNotice open label="Saved to Later." action="Undo" />`,
  ),
  collapse: fixture(
    `<Collapse open><button type="button">Shown</button></Collapse><Collapse :open="false"><button type="button">Hidden</button></Collapse><button type="button">After</button>`,
  ),
  "comment-thread": fixture(
    `<ScrollArea label="Comments" max-height="20rem"><CommentThread :comments="COMMENTS" /></ScrollArea>`,
    () => ({ COMMENTS }),
  ),
  "feed-card": fixture(
    `<FeedCard href="#harbour" title="The harbour freezes over" author="Mara Holt" time="2 hours ago" text="The first boats are stuck." facts="128 points" /><button type="button">After</button>`,
  ),
  "hero-card": fixture(
    `<HeroCard title="Harbour lights" description="The harbour master finds a map." :progress="0.4" progressLabel="12 minutes left" tint="teal" />`,
  ),
  "icon-tile": fixture(
    `<IconTile color="#0a7d5a">Aa</IconTile><button type="button">After</button>`,
  ),
  image: fixture(`<Image :src="PIC" alt="A lake at dusk" ratio="16 / 9" />`, () => ({ PIC })),
  list: fixture(
    `<List label="Recent"><ListItem href="#lights" title="Harbour lights" /><ListItem href="#tides" title="Tide tables" current /><ListItem href="#charts" title="Sea charts" /></List><button type="button">After</button>`,
  ),
  "list-group": fixture(
    `<ListGroup label="Playback"><ListItem href="#quality" title="Quality" /><ListItem href="#speed" title="Speed" /></ListGroup>`,
  ),
  lyrics: fixture(`<Lyrics :lines="LINES" :position="5" />`, () => ({ LINES })),
  "media-bar": fixture(
    `<MediaBar title="Low water" description="The Lamps" :position="30" :duration="180"><button type="button">Play</button></MediaBar>`,
  ),
  "media-viewer": fixture(`<MediaViewer :items="PICTURES" />`, () => ({ PICTURES })),
  "paged-text": fixture(`<PagedText label="Harbour lights" :chapters="CHAPTERS" />`, () => ({
    CHAPTERS,
  })),
  "playing-mark": fixture(`<PlayingMark /><button type="button">After</button>`),
  "poster-card": fixture(
    `<PosterCard href="#harbour" title="Harbour lights" description="Played yesterday" :progress="0.4" /><button type="button">After</button>`,
  ),
  prose: fixture(`<Prose size="lg"><h2>Low water</h2><p>By ten the last boat is in.</p></Prose>`),
  "reader-progress": fixture(
    `<ReaderProgress :value="0.42" chapter="Chapter 12" remaining="8 minutes left" />`,
  ),
  "scroll-area": fixture(
    `<ScrollArea axis="x" label="Seasons"><a href="#spring">Spring</a><a href="#summer">Summer</a></ScrollArea>`,
  ),
  shelf: fixture(
    `<ScrollArea label="Games" maxHeight="24rem"><Shelf label="Games" :lanes="3" :sections="SECTIONS"><template #default="{ id }"><span>{{ id }}</span></template></Shelf></ScrollArea>`,
    () => ({ SECTIONS }),
  ),
  sparkline: fixture(`<Sparkline label="Price" :values="PRICES" />`, () => ({ PRICES })),
  "time-picker": fixture(
    `<TimePicker label="Starts at" clearable defaultValue="14:30" /><button type="button">After</button>`,
  ),
  "virtual-list": fixture(
    `<ScrollArea label="Episodes" maxHeight="20rem"><VirtualList :count="1000" :estimateSize="44"><template #default="{ index }">Episode {{ index + 1 }}</template></VirtualList></ScrollArea>`,
  ),
};
