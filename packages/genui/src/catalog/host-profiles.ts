/*
 * The catalog of an application's own views (`@weiui/genui/host`): every profile of a generated
 * document, without what is refused there because its author is not trusted, and the components only
 * an application may use. `derive.ts` reads it with `host: true`: a prop is as the component
 * declares it, not narrowed; one that takes elements is a slot as well as text; one with a shape a
 * document's types do not describe is any JSON, which the application's type checker reads in the
 * compiled view.
 *
 * Generation time only, as `profiles.ts`.
 */

import type { ComponentRegistryEntry } from "@weiui/core/registry";
import type { GenEvent } from "../format";
import { boxlessReason } from "../layout/rules";
import { type ComponentProfile, componentProfiles, type PartProfile } from "./profiles";
import type { PropType } from "./types";

const flow = ["@flow"];
const text: PropType = { type: "string" };
const bool: PropType = { type: "boolean" };
const texts: PropType = { type: "array", items: text };
const swipes = "its icon and handler are the application's code";
const noSwipe = { swipeStart: swipes, swipeEnd: swipes };

const own: Readonly<Record<string, ComponentProfile>> = {
  StackItem: {
    kind: "layout",
    description: "A child of a Stack with its own share of the line.",
    children: "nodes",
    accepts: flow,
  },
  GridItem: {
    kind: "layout",
    description: "A child of a Grid with its own cells.",
    children: "nodes",
    accepts: flow,
  },
  List: {
    kind: "layout",
    description: "A list of ListItems, one under another.",
    children: "nodes",
    accepts: flow,
  },
  ListGroup: {
    kind: "layout",
    description: "ListItems under one label.",
    children: "nodes",
    accepts: flow,
  },
  ListItem: {
    kind: "content",
    description:
      "One row: leading, title, description, meta, trailing. `press` is a press on the row.",
    children: "nodes",
    accepts: flow,
    events: ["press"],
    omit: noSwipe,
  },
  FeedCard: {
    kind: "content",
    description:
      "One entry of a feed: byline, title, a text that folds, media, facts, actions. `press` is a press on the entry.",
    children: "nodes",
    accepts: flow,
    events: ["press"],
    omit: noSwipe,
  },
  PosterCard: {
    kind: "content",
    description:
      "An upright cover (`picture`), or one drawn from its title. `press` is a press on it; its `action` slot takes the press on the cover.",
    children: "none",
    events: ["press"],
  },
  Shelf: {
    kind: "layout",
    description:
      "Covers in columns and in sections that fold, in a ScrollArea. The host draws each: give it as a block.",
    children: "none",
    events: ["more"],
  },
  MediaViewer: {
    kind: "content",
    description:
      "Pictures as large as the window, in a Dialog of `size` `screen`: `items` bound to the data, `at` the one looked at. `dismiss`: it was pulled away or closed.",
    state: "at",
    stateType: { type: "number" },
    children: "none",
    events: ["change", "dismiss"],
  },
  PagedText: {
    kind: "content",
    description:
      "A long text to read, as pages or one scroll: `chapters` bound to the data. `press`: a press in the middle.",
    children: "none",
    events: ["press"],
  },
  ReaderProgress: {
    kind: "control",
    description:
      "How far in a long text the reader is. `change`: the line was pulled to another share.",
    children: "none",
    events: ["change"],
  },
  HeroCard: {
    kind: "layout",
    description:
      "The large card a page opens with: a picture as its ground, a title, words, progress, up to three actions.",
    children: "nodes",
    accepts: flow,
  },
  CommentThread: {
    kind: "content",
    description:
      "Comments and the answers to them (`comments`, bound to the data), in a ScrollArea. `press`: the answers of a comment that are not loaded were asked for, `value` its ID. `more`: the end came near.",
    state: "sort",
    stateType: text,
    children: "none",
    events: ["change", "press", "more"],
  },
  MediaItem: {
    kind: "content",
    description: "A ListItem led by a picture (`src`), or by what fills its `image` slot.",
    adapterProps: {
      src: { type: { type: "string", format: "image" }, description: "The picture's address." },
      alt: { type: text, description: "What the picture shows; empty when the title says it." },
      placeholder: {
        type: { type: "string", format: "image" },
        description: "A small picture shown until it loads.",
      },
      fallbackText: { type: text, description: "Shown in the picture's place without one." },
      badge: { type: text, description: "A mark over the picture." },
    },
    slots: { image: flow },
    children: "nodes",
    accepts: flow,
    events: ["press"],
    omit: noSwipe,
  },
  LoadState: {
    kind: "content",
    description:
      "What stands in the place of content that is loading, empty, failed or offline: its children once `state` is ready. `press` is its retry.",
    adapterProps: {
      title: { type: text, description: "What happened." },
      description: { type: text, description: "What to do about it." },
      headingLevel: {
        type: { type: "number", enum: [1, 2, 3, 4, 5, 6] },
        description: "The title's heading level.",
      },
      retryLabel: { type: text, description: "The retry button's text; `press` answers it." },
      retrying: { type: bool, description: "The retry is under way." },
      compact: { type: bool, description: "In one line." },
      announce: { type: bool, description: "Speaks it when it appears." },
    },
    slots: { visual: flow },
    children: "nodes",
    accepts: flow,
    events: ["press"],
  },
  FilterBar: {
    kind: "control",
    description:
      "Filters to press, one or (`multiple`) several at once. `press`: the one chosen was pressed again.",
    state: "value",
    stateType: {
      type: "union",
      of: [text, { type: "number" }, texts, { type: "array", items: { type: "number" } }],
    },
    children: "none",
    events: ["change", "press"],
  },
  Image: {
    kind: "content",
    description: "A picture that holds its place while it loads. `press` is its retry.",
    children: "nodes",
    accepts: flow,
    events: ["press"],
  },
  Lyrics: {
    kind: "content",
    description:
      "The words of a song, the line that is sung kept in place. `change`: a line was pressed.",
    children: "nodes",
    accepts: flow,
  },
  MediaBar: {
    kind: "content",
    description: "What plays, in one bar: cover, name, progress and a few buttons.",
    children: "nodes",
    accepts: flow,
  },
  PlayingMark: {
    kind: "inline",
    description: "Three bars that move while something plays.",
    children: "none",
  },
  Sparkline: {
    kind: "content",
    description: "One series over time as a small line.",
    children: "none",
  },
  Collapse: {
    kind: "layout",
    description: "Opens and closes what it holds in its place, by `open`.",
    children: "nodes",
    accepts: flow,
  },
  Prose: {
    kind: "content",
    description: "Running text at a reading measure.",
    children: "text-or-nodes",
    accepts: flow,
  },
  IconTile: {
    kind: "inline",
    description: "An icon on a tile of color.",
    children: "text-or-nodes",
    accepts: flow,
  },
  ScrollArea: {
    kind: "layout",
    description: "Content that scrolls in its own place. `more`: its end came near.",
    children: "nodes",
    accepts: flow,
    events: ["more"],
  },
  VirtualList: {
    kind: "layout",
    description:
      "A long list that draws only the items in sight: one child with `each`. `more`: its end came near.",
    adapterProps: {
      estimateSize: {
        type: { type: "number" },
        description: "About how tall a row is, in pixels.",
      },
    },
    omit: { count: "its child's `each` says it" },
    children: "nodes",
    accepts: flow,
    events: ["more"],
  },
  CollapsingHeader: {
    kind: "layout",
    description: "A row (`header`) that goes as what is below it is read on, and comes back.",
    children: "nodes",
    accepts: flow,
  },
  LocalTheme: {
    kind: "layout",
    description: "What it holds has a theme of its own.",
    children: "nodes",
    accepts: flow,
  },
  AppShellNotice: {
    kind: "content",
    description: "What the application says at the edge of its shell. `press` is its action.",
    state: "open",
    stateType: bool,
    children: "text-or-nodes",
    accepts: flow,
    events: ["press"],
  },
  AppShellPane: {
    kind: "layout",
    description: "A pane of the shell beside or over the main region. `dismiss`: it was closed.",
    state: "open",
    stateType: bool,
    children: "nodes",
    accepts: flow,
    events: ["dismiss"],
  },
  AppShellIndex: {
    kind: "layout",
    description: "A shell's second navigation: the places of a section.",
    children: "nodes",
    parts: {
      group: { description: "Places under one label.", children: "nodes", accepts: flow },
      item: {
        description: "One place. `press`: it was chosen.",
        children: "nodes",
        accepts: ["AppShellIndex.item"],
        events: ["press"],
      },
    },
    accepts: flow,
    events: ["press"],
  },
};

/** Events a view has beside a generated document's. */
const events: Readonly<Record<string, readonly GenEvent[]>> = {
  Input: ["change", "submit", "escape"],
  Textarea: ["change", "submit", "escape"],
  SearchInput: ["change", "submit", "escape"],
  Dialog: ["change", "dismiss"],
  Drawer: ["change", "dismiss"],
  Popover: ["change", "dismiss"],
  Menu: ["change", "dismiss"],
  CommandPalette: ["change", "dismiss"],
  Tooltip: ["change"],
  Toast: ["press", "dismiss"],
  Alert: ["dismiss"],
  Sidebar: ["change"],
  SidebarSubMenu: ["change"],
  SpeedDial: ["change"],
  Splitter: ["change"],
};

/** What a view's data holds as the component's own value, where a generated document's is a list. */
const stateTypes: Readonly<Record<string, PropType>> = {
  ToggleGroup: { type: "union", of: [text, texts] },
  Slider: {
    type: "union",
    of: [{ type: "number" }, { type: "array", items: { type: "number" }, maxItems: 2 }],
  },
};

function openText<P extends ComponentProfile | PartProfile>(name: string, given: P): P {
  const { omit, ...rest } = given;
  // The one prop its children say, here too.
  const profile = (
    name === "MessageList"
      ? { ...rest, omit: { count: omit?.count ?? "its children are counted" } }
      : rest
  ) as P;
  if (profile.children === "node") return { ...profile, accepts: flow };
  // A part its owner reads as data gives its text only.
  return profile.children === "text" && boxlessReason(name) === undefined
    ? { ...profile, children: "text-or-nodes", accepts: flow }
    : profile;
}

/** Written on a `<span>`, for a place that takes words only (a title, a button). */
const span = {
  as: {
    type: { type: "string", enum: ["span"] } as PropType,
    description: "`span`: drawn on a <span>, where only words may stand (a title's slot).",
  },
};
/** An item that is its one child: a Card is then as tall as its cell. */
const itself = {
  asChild: {
    type: bool,
    description:
      "It is its one child, not an element around it: a Card so fills the item's cell. The child is one node that is always there.",
  },
};
const SPANS: readonly string[] = ["Stack", "Grid", "StackItem", "GridItem"];

export const hostProfiles: Readonly<Record<string, ComponentProfile>> = {
  ...Object.fromEntries(
    Object.entries(componentProfiles).map(([name, { optIn: _, ...profile }]) => [
      name,
      {
        ...openText(name, profile as ComponentProfile),
        ...(profile.parts === undefined
          ? {}
          : {
              parts: Object.fromEntries(
                Object.entries(profile.parts).map(([part, own]) => [
                  part,
                  openText(`${name}.${part}`, own),
                ]),
              ),
            }),
        ...(profile.slots === undefined
          ? {}
          : { slots: Object.fromEntries(Object.keys(profile.slots).map((slot) => [slot, flow])) }),
        events: [...new Set([...(profile.events ?? []), ...(events[name] ?? [])])],
        ...(stateTypes[name] === undefined ? {} : { stateType: stateTypes[name] }),
      },
    ]),
  ),
  ...own,
};
for (const name of SPANS) {
  const profile = hostProfiles[name];
  if (profile !== undefined)
    (hostProfiles as Record<string, ComponentProfile>)[name] = {
      ...profile,
      adapterProps: name.endsWith("Item") ? { ...span, ...itself } : span,
    };
}

/**
 * What the registry does not list as components of their own: compositions, and the shell's parts a
 * view uses on their own.
 */
export const hostRegistry: readonly ComponentRegistryEntry[] = [
  "MediaItem",
  "LoadState",
  "FilterBar",
  "CollapsingHeader",
  "LocalTheme",
  "AppShellPane",
  "AppShellIndex",
].map(
  (name) =>
    ({
      name,
      status: "stable",
      parts: name === "AppShellIndex" ? ["root", "group", "item"] : ["root"],
    }) as unknown as ComponentRegistryEntry,
);
