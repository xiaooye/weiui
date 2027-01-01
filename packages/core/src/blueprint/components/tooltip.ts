import {
  and,
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  context,
  core,
  element,
  from,
  not,
  omit,
  or,
  own,
  setOwn,
  slot,
} from "../format";
import { arrowPart, placedBy, placementProps } from "./shared";

export const tooltip = blueprint({
  name: "Tooltip",
  controller: "Tooltip",
  options: {
    // Left to Core while not given: the provider's delay, else none.
    openDelay: asProp({ optional: true }),
    closeDelay: asProp(),
    // Open or closed: its own, or held by its owner (`v-model:open`, `open` / `onOpenChange`).
    open: asModel({ current: call("isOpen") }),
    // The TooltipProvider around it, if any: its tooltips share an open delay and a warm-up.
    group: from(context("TooltipProvider")),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    Tooltip: {
      // No element of its own: the trigger is the consumer's element, the content beside it.
      props: placementProps({ side: "top", align: "center", offset: 8 }),
      // While it shows, Escape anywhere on the page hides it.
      documentKeys: { while: call("isOpen"), call: "documentKeyDown" },
      // A delay still running as the tooltip goes would open or close nothing anyone sees.
      dispose: "cancelPending",
      render: [slot({ scope: { open: call("isOpen") } })],
    },
    TooltipTrigger: {
      childrenDescription: "Element or visible content that receives the tooltip interaction.",
      description:
        "The element the tooltip describes: the consumer's own single child (a button, a link), which takes the trigger's props.",
      tag: { child: true },
      part: "trigger",
      // The consumer's own describing IDs are kept: Core adds the tooltip's while it shows.
      args: [{ describedBy: attr("aria-describedby") }],
    },
    TooltipContent: {
      childrenDescription: "Content displayed in the tooltip.",
      tag: "span",
      part: "content",
      class: ["wui-tooltip__content"],
      // Rendered while it shows, and for as long as the stylesheet takes to fade it out.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      effects: [
        { rises: call("isOpen"), run: setOwn("opened", true) },
        {
          while: and(own("opened"), not(call("isOpen"))),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
      ],
      // In the top layer, anchored above its trigger, where the browser can; measured otherwise,
      // and moved to the end of the page where there is no top layer.
      layer: { anchored: true, portal: true, ...placedBy },
    },
    TooltipArrow: arrowPart("tooltip"),
  },
  unrendered: {
    root: "The tooltip renders no element of its own (as React's): its trigger is the consumer's element.",
  },
});
