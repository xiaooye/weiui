/*
 * The shell of an application: its navigation, the row at the top, the places of a page, its
 * content, the panes that open beside or over it, and the dock. Each is written once, in any order
 * inside the shell; the window decides where it stands, and the controller which parts have no
 * place in it. Those are hidden, not taken away: what they hold is kept for the next layout.
 *
 * Each region says it is on the page before that is painted, and the shell answers with a layout.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  core,
  defined,
  type EffectSpec,
  el,
  element,
  emit,
  eq,
  fallback,
  icon,
  ifElse,
  item,
  list,
  listens,
  none,
  not,
  or,
  own,
  partId,
  prop,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

/** The part is one of the shell's while it is on the page. */
const placed = (method: string): readonly EffectSpec[] => [
  { while: true, beforePaint: true, run: call(method, element("self")) },
];
/** What an item is drawn with, which says nothing itself, and the dot on it. */
const sign = (name: "icon" | "picture") =>
  el("span", {
    class: [`wui-app-shell__nav-${name}`],
    attrs: { "aria-hidden": "true" },
    children: [
      slot({ name }),
      when(prop("dot"), [el("span", { class: ["wui-app-shell__nav-dot"], children: [] })]),
    ],
  });
/** What tells an item from the others. */
const value = fallback(prop("value"), prop("label"));
const chosen = ifElse(listens("select"), emit("select", value), none);

const cell = (tag: string) =>
  el(tag, {
    part: "navLink",
    args: [{ href: prop("href"), current: prop("current"), onSelect: chosen }],
    class: ["wui-app-shell__nav-link"],
    children: [
      when(slotted("picture"), [sign("picture")], [sign("icon")]),
      el("span", {
        class: ["wui-app-shell__nav-label"],
        children: [
          el("span", { class: ["wui-app-shell__nav-name"], children: [text(prop("label"))] }),
          when(defined(call("getBadge", prop("badge"))), [
            " ",
            el("span", {
              class: ["wui-app-shell__nav-badge"],
              children: [text(call("getBadge", prop("badge")))],
            }),
          ]),
          when(core("isExternalHref", prop("href")), [
            el("span", {
              class: ["wui-app-shell__nav-away"],
              attrs: { "aria-hidden": "true" },
              children: ["↗"],
            }),
          ]),
        ],
      }),
      when(defined(prop("note")), [
        el("span", { class: ["wui-app-shell__nav-note"], children: [text(prop("note"))] }),
      ]),
    ],
  });

/** Whether the places of a page are a column, which alone has room for a second button in each. */
const inColumn = eq(call("getIndexForm", item("presentation")), "column");
const hasAction = defined(prop("action"));

export const appShell = blueprint({
  name: "AppShell",
  controller: "AppShell",
  options: {
    solo: asProp(),
    breakpoints: asProp(),
    widthSteps: asProp(),
    hysteresis: asProp(),
    hideOnScroll: asProp(),
    keyboard: asProp(),
    skipLabel: asProp({ optional: true }),
    onLayoutChange: asProp({ event: "layout-change" }),
  },
  parts: {
    AppShell: {
      childrenDescription:
        "Its parts, in the order they are read: AppShellNav, AppShellBar, AppShellIndex, AppShellMain, its AppShellPanes, AppShellActions, AppShellNotice, AppShellDock.",
      description:
        "Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The page itself does not scroll: its content does.",
      tag: "div",
      part: "root",
      class: ["wui-app-shell"],
      effects: [
        ...placed("connect"),
        { follows: call("getRules"), beforePaint: true, run: call("refresh") },
      ],
      children: [
        el("a", {
          part: "skip",
          class: ["wui-app-shell__skip"],
          children: [text(call("getSkipLabel"))],
        }),
        slot(),
      ],
    },
    AppShellNav: {
      childrenDescription:
        "AppShellNavItems, the first two of them the ones that always stay: a low window leaves out the others from the last on (`folded`).",
      description:
        "The navigation of the application: a rail beside the content, with its words beside the icons on a wide screen, or the bottom row of a phone's dock.",
      tag: "nav",
      part: "nav",
      class: ["wui-app-shell__nav"],
      effects: placed("placeNav"),
      children: [
        el("div", { part: "navItems", class: ["wui-app-shell__nav-items"], children: [slot()] }),
        when(slotted("pinned"), [
          el("div", {
            part: "navPinned",
            class: ["wui-app-shell__nav-pinned"],
            children: [slot({ name: "pinned" })],
          }),
        ]),
      ],
    },
    AppShellNavItem: {
      description:
        "One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who is here.",
      tag: "div",
      part: "navItem",
      args: [{ value }],
      class: [
        "wui-app-shell__nav-item",
        { class: "wui-app-shell__nav-item--separated", when: prop("separated") },
        { class: "wui-app-shell__nav-item--picture", when: slotted("picture") },
      ],
      props: {
        value: {
          type: "string",
          description: "What `onSelect` and `folded` call it. Default: its `label`.",
        },
        label: { type: "string", required: true, description: "Its name, always in sight." },
        note: {
          type: "string",
          description:
            "A few words more, at the end of a wide rail; elsewhere only a screen reader reads them. Say here what its dot means.",
        },
        badge: {
          type: "number",
          description: "How many are waiting, after its name: 99+ past 99, nothing for 0.",
        },
        dot: { type: "boolean", description: "Whether its icon has a dot: something is new." },
        href: {
          type: "string",
          description:
            "Where it leads: it is a link then. One that leads off the site opens in a new tab, and says so with an arrow after its name.",
        },
        current: { type: "boolean", description: "Whether it is where the reader is." },
        separated: { type: "boolean", description: "Whether a group begins with it, in a rail." },
      },
      events: ["select"],
      children: [when(defined(prop("href")), [cell("a")], [cell("button")])],
    },
    AppShellBar: {
      childrenDescription: "The title of the page, and what can be done anywhere in it.",
      description:
        "The row over everything but the navigation. A phone has none: a page there draws its own, which scrolls with it.",
      tag: "header",
      part: "bar",
      class: ["wui-app-shell__bar"],
      effects: placed("placeBar"),
    },
    AppShellIndex: {
      childrenDescription: "AppShellIndexItems, in AppShellIndexGroups if they have names.",
      description:
        "The places of a page, such as its sources: a column beside the content, or one row over it. On a phone the row is written in the content, under the title of the page (in AppShellMain): it stays at the top as the page goes on, and steps aside with the dock. The current one is kept in view.",
      tag: "nav",
      part: "index",
      args: [prop("presentation")],
      class: ["wui-app-shell__index"],
      props: {
        presentation: {
          type: { oneOf: ["auto", "row"] },
          default: "auto",
          description:
            "`auto` is a column where the window has room for one, and a row elsewhere; `row` is a row in every window. A phone has a row either way.",
        },
        expandLabel: {
          type: "string",
          optional: true,
          description: 'The name of the button that shows them all. Default: "Show all".',
        },
      },
      // The button that shows all of a row that has no room for them.
      events: ["expand"],
      provides: ["presentation"],
      effects: [
        {
          follows: prop("presentation"),
          beforePaint: true,
          run: call("placeIndex", element("self"), prop("presentation")),
        },
      ],
      children: [
        el("div", { part: "indexList", class: ["wui-app-shell__index-list"], children: [slot()] }),
        when(listens("expand"), [
          el("button", {
            part: "indexExpand",
            args: [prop("expandLabel")],
            class: ["wui-app-shell__index-expand"],
            on: { click: emit("expand") },
            children: [icon("chevron-up")],
          }),
        ]),
        when(slotted("end"), [
          el("div", {
            part: "indexEnd",
            class: ["wui-app-shell__index-end"],
            children: [slot({ name: "end" })],
          }),
        ]),
      ],
    },
    AppShellIndexGroup: {
      childrenDescription: "The AppShellIndexItems of the group.",
      description: "Some of the places under one name, which shows in a column.",
      tag: "div",
      part: "indexGroup",
      args: [prop("label")],
      class: ["wui-app-shell__index-group"],
      props: { label: { type: "string", description: "The name of the group." } },
      children: [
        when(defined(prop("label")), [
          el("div", {
            class: ["wui-app-shell__index-group-label"],
            attrs: { "aria-hidden": "true" },
            children: [text(prop("label"))],
          }),
        ]),
        slot(),
      ],
    },
    AppShellIndexItem: {
      description: "One place of the page: a button.",
      tag: "div",
      part: "indexItem",
      args: [{ value }],
      class: [
        "wui-app-shell__index-item",
        { class: "wui-app-shell__index-item--current", when: prop("current") },
      ],
      props: {
        value: { type: "string", description: "What `onSelect` calls it. Default: its `label`." },
        label: { type: "string", required: true, description: "Its name." },
        note: {
          type: "string",
          description: "Smaller words under its name in a column, and after it in a row.",
        },
        tail: { type: "string", description: "A word or a number after its name." },
        action: {
          type: "string",
          description:
            "What is to be done about it (“Sign in”), in place of `tail`: a button of its own in a column, plain words in a row.",
        },
        current: { type: "boolean", description: "Whether it is the one that shows." },
      },
      events: ["select", "action"],
      children: [
        el("button", {
          part: "indexButton",
          args: [{ current: prop("current"), onSelect: chosen }],
          class: ["wui-app-shell__index-button"],
          children: [
            when(slotted("icon"), [
              el("span", {
                class: ["wui-app-shell__index-icon"],
                attrs: { "aria-hidden": "true" },
                children: [slot({ name: "icon" })],
              }),
            ]),
            el("span", {
              class: ["wui-app-shell__index-label"],
              children: [
                text(prop("label")),
                when(defined(prop("note")), [
                  " ",
                  el("span", {
                    class: ["wui-app-shell__index-note"],
                    children: [text(prop("note"))],
                  }),
                ]),
              ],
            }),
            when(or(defined(prop("tail")), hasAction), [
              when(not(and(hasAction, inColumn)), [
                " ",
                el("span", {
                  class: ["wui-app-shell__index-tail"],
                  children: [text(fallback(prop("action"), prop("tail")))],
                }),
              ]),
            ]),
          ],
        }),
        when(and(hasAction, inColumn), [
          el("button", {
            part: "indexAction",
            class: ["wui-app-shell__index-action"],
            on: { click: emit("action", value) },
            children: [text(prop("action"))],
          }),
        ]),
      ],
    },
    AppShellMain: {
      childrenDescription:
        "The page: a vertical ScrollArea fills it, between rows of the page's own if it has some, also one inside a Stack, a Grid or plain Tabs. Without one the page scrolls as a whole, and a Stack that is last in it reaches the end of it.",
      description:
        "The content. What scrolls in it ends clear of the dock and of a notice, and of the window's safe areas.",
      tag: "main",
      part: "main",
      class: ["wui-app-shell__main"],
      own: { key: partId },
      args: [own("key")],
      effects: placed("placeMain"),
    },
    AppShellPane: {
      childrenDescription: "What it is open for, laid out as the content of AppShellMain is.",
      description:
        "What opens beside the content, or over it. It takes the whole content where there is no room for both. Name it with `label`: what it covers is out of reach until it closes. The row at its top holds the way back (`onBack`) and the `bar`; without either there is none.",
      tag: "section",
      part: "pane",
      args: [{ kind: prop("kind"), level: prop("level"), label: prop("label") }],
      class: ["wui-app-shell__pane", { class: "wui-app-shell__pane--flush", when: prop("flush") }],
      when: prop("open"),
      props: {
        open: { type: "boolean", description: "Whether it is open: its owner closes it." },
        kind: {
          type: { oneOf: ["read", "look", "side", "stay", "page", "full"] },
          default: "side",
          description:
            "`read` stands beside a list, which is as narrow as it can be; `look` and `side` lie over the end of the content, wide and narrow, up to the gap between two of its lanes; `stay` is a column that is always there, in a window with room for it; `page` takes the place of the content and leaves the column of its places in reach; `full` lies over all but the navigation and the dock, and on a phone over the dock too: with AppShellActions of its own, a book, its bar and the dock come back over the text as the reader scrolls up.",
        },
        level: {
          type: { oneOf: [1, 2] },
          default: 1,
          description:
            "2 for one that opens over another; over a `full` one it leaves that one's bar in sight, and the tabs right under it.",
        },
        label: {
          type: "string",
          required: true,
          description: "What it is called: the title of what it shows.",
        },
        backLabel: {
          type: "string",
          optional: true,
          description: 'Where its back button leads, in a few characters. Default: "Back".',
        },
        flush: {
          type: "boolean",
          description:
            "What is in it reaches its top and its bottom, with no room kept there: a picture, a game.",
        },
      },
      events: ["back"],
      effects: [
        {
          follows: list(prop("open"), prop("kind"), prop("level")),
          beforePaint: true,
          run: call("placePane", element("self"), { kind: prop("kind"), level: prop("level") }),
        },
      ],
      children: [
        when(and(not(eq(prop("kind"), "stay")), or(listens("back"), slotted("bar"))), [
          el("div", {
            part: "paneBar",
            class: ["wui-app-shell__pane-bar"],
            children: [
              when(listens("back"), [
                el("button", {
                  part: "paneBack",
                  args: [emit("back")],
                  class: ["wui-app-shell__pane-back"],
                  children: [
                    icon("chevron-left"),
                    el("span", {
                      class: ["wui-app-shell__pane-back-label"],
                      children: [text(fallback(prop("backLabel"), string("appShell", "back")))],
                    }),
                  ],
                }),
              ]),
              slot({ name: "bar" }),
            ],
          }),
        ]),
        el("div", { part: "paneBody", class: ["wui-app-shell__pane-body"], children: [slot()] }),
      ],
    },
    AppShellDock: {
      childrenDescription:
        "The player. A phone on its side stands them over the navigation, the first the lowest, and leaves out those it has no room for.",
      description:
        "What stays at the bottom of the window: the player. A phone's lies over its navigation, and all of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1, where letting go opens it, and its `distance` in pixels.",
      tag: "section",
      part: "dock",
      args: [prop("player")],
      class: ["wui-app-shell__dock"],
      props: {
        player: {
          type: "boolean",
          description: "Whether there is something to play: a phone has no player until then.",
        },
      },
      // A phone's player is pulled up; keep a button in it that does the same.
      events: ["expand", "pull"],
      effects: [
        {
          follows: prop("player"),
          beforePaint: true,
          run: call(
            "placeDock",
            element("self"),
            prop("player"),
            emit("expand"),
            emit("pull", call("getDockPull")),
          ),
        },
      ],
    },
    AppShellActions: {
      childrenDescription: "AppShellNavItems with `onSelect`, or other buttons.",
      description:
        "What can be done with what is open: it takes the place of a phone's navigation while it is on the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar; `showDock()` brings both.",
      tag: "section",
      part: "actions",
      class: ["wui-app-shell__actions"],
      effects: placed("placeActions"),
    },
  },
});
