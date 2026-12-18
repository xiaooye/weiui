/*
 * The AI provider an element is in: an announcer and how it speaks (`provided("announcer")`,
 * `provided("announce")`). A family whose blueprint is the provider (`provider: "ai"`) owns one
 * when no element around it does, with its two live regions made as its last children; any other
 * element no provider is around speaks through the page's, its regions at the end of `<body>`.
 */
import { type Announcer, createAnnouncer } from "@weiui/core/ai";
import { type State, stateOf, type X } from "./element.js";
import { GENERATED } from "./patch.js";

const owned = new WeakMap<State, Announcer>();

/**
 * An announcer and its two live regions, made empty at once (a region made as it speaks misses
 * its first words), in `parent`: first in a provider, last in `<body>`. Its timers stop while none of the elements
 * using it is on the page.
 */
function regionsFor(parent: Element, announcer: Announcer): (s: State) => void {
  const document = parent.ownerDocument;
  const regions = [announcer.getPoliteProps(), announcer.getAssertiveProps()].map((props) => {
    const region = document.createElement("div");
    region.setAttribute(GENERATED, "");
    region.className = "wui-sr-only";
    for (const [name, value] of Object.entries(props.attributes ?? {}))
      if (value !== undefined && value !== null && value !== false)
        region.setAttribute(name, value === true ? "" : String(value));
    return region;
  });
  const write = () => {
    const state = announcer.getState();
    for (const [at, priority] of (["polite", "assertive"] as const).entries()) {
      const region = regions[at] as HTMLElement;
      // In a provider, first: where its children arrive after it (as a parser gives them), they
      // follow the regions just as when they were there before it upgraded.
      if (!region.isConnected)
        parent.insertBefore(
          region,
          parent === document.body
            ? null
            : at === 0
              ? parent.firstChild
              : (regions[0]?.nextSibling ?? null),
        );
      if (region.textContent !== state[priority]) region.textContent = state[priority];
    }
  };
  announcer.subscribe(write);
  write();
  const users = new Set<State>();
  return (s) => {
    users.add(s);
    s.y.add({
      on: () => users.add(s),
      off: () => {
        users.delete(s);
        if (users.size === 0) announcer.clear();
      },
    });
  };
}

/** The page's own announcer, for the AI elements no provider is around: its regions in `<body>`. */
const pages = new WeakMap<Document, { announcer: Announcer; use: (s: State) => void }>();

/**
 * The announcer of the nearest provider around the element, or its own where it is one (`provider`),
 * else the page's: the page is the provider of an element no other is around (`AiProvider` in
 * the other runtimes).
 */
export function announcer(x: X, provider?: 1): Announcer | undefined {
  for (let up = x.s.h.parentElement; up; up = up.parentElement) {
    const around = stateOf(up);
    const found = around && owned.get(around);
    if (found) return found;
  }
  if (provider) {
    let own = owned.get(x.s);
    if (!own) {
      own = createAnnouncer();
      owned.set(x.s, own);
      regionsFor(x.s.h, own)(x.s);
    }
    return own;
  }
  const document = x.s.h.ownerDocument;
  let page = pages.get(document);
  if (!page) {
    const made = createAnnouncer();
    page = { announcer: made, use: regionsFor(document.body, made) };
    pages.set(document, page);
  }
  page.use(x.s);
  return page.announcer;
}

/** How the provider around it speaks: its `announce` attribute, else Core's default. */
export function announce(x: X): string | undefined {
  return x.s.h.parentElement?.closest("[announce]")?.getAttribute("announce") ?? undefined;
}
