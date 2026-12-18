import { asProp, blueprint, omit, slot } from "../format";

export const tooltipProvider = blueprint({
  name: "TooltipProvider",
  controller: "TooltipGroup",
  options: {
    openDelay: asProp(),
    skipDelayDuration: asProp(),
    now: omit("The page's clock, the default."),
  },
  parts: {
    TooltipProvider: {
      description:
        "Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once. Every Tooltip inside it belongs to its group.",
      // No element of its own: its tooltips sit where the consumer puts them.
      render: [slot()],
    },
  },
});
