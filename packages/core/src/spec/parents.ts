import { activityParents } from "../ai/activity/spec-facts";
import { conversationParents } from "../ai/conversation/spec-facts";
import { promptParents } from "../ai/prompt/spec-facts";

/**
 * Where a part sits inside another: what a controller cannot tell by being called (its part
 * methods give an element's attributes, not what holds it). By `data-wui-component`: child part →
 * the part that holds it (`null`: a sibling of the top part). A part not listed sits in the top
 * part (`root`, or the component's first part where it has no `root`), which sits in nothing. `pnpm spec:update` writes each part's `parent` into the specification
 * from this, and fails on a name here that is not a part of the component.
 */
export const partParents: Readonly<Record<string, Readonly<Record<string, string | null>>>> = {
  accordion: { trigger: "item", content: "item" },
  autocomplete: { item: "content", empty: "content", loading: "content" },
  calendar: {
    previousTrigger: "header",
    nextTrigger: "header",
    title: "header",
    monthSelect: "header",
    yearSelect: "header",
    weekday: "grid",
    cell: "grid",
    day: "cell",
  },
  combobox: { item: "content", empty: "content", loading: "content" },
  "color-picker": { areaThumb: "area", format: "formatGroup", swatch: "swatchGroup" },
  "command-palette": {
    overlay: null,
    input: "root",
    list: "root",
    group: "list",
    groupLabel: "group",
    item: "list",
    // Beside the listbox, not in it: a listbox holds options only.
    empty: "root",
    loading: "root",
  },
  "date-picker": { preset: "presets" },
  dialog: { title: "content", description: "content", close: "content" },
  drawer: { close: "content" },
  "file-upload": { remove: "item", progress: "item" },
  menu: {
    item: "content",
    itemIndicator: "item",
    separator: "content",
    label: "content",
    group: "content",
  },
  "multi-select": {
    item: "content",
    selectAll: "content",
    create: "content",
    groupLabel: "content",
    loading: "content",
  },
  popover: { close: "content", arrow: "content" },
  select: { item: "content" },
  sidebar: {
    groupLabel: "group",
    submenuTrigger: "submenu",
    submenuContent: "submenu",
    submenuIndicator: "submenuTrigger",
  },
  slider: { range: "track" },
  "speed-dial": { menu: "root", action: "menu" },
  tabs: { trigger: "list" },
  tooltip: { arrow: "content" },
  "tree-view": { trigger: "item", indicator: "item", checkbox: "item", branch: "item" },
  ...conversationParents,
  ...promptParents,
  ...activityParents,
};

/**
 * The optional wrappers a part may sit in, between it and its parent: by `data-wui-component`,
 * child part → the parts that may come between (a menu's item straight in its content, or in a
 * group there). Each wrapper sits in the same parent itself. `pnpm spec:update` writes each part's
 * `via` into the specification from this, and fails on a name that is not a part of the component
 * or a wrapper that does not sit where the part does.
 */
export const partVia: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  "command-palette": { item: ["group"] },
  // Every item the menu collects is looked for in its groups too (MenuContent's `collect.through`);
  // the headings and separators between them go in a group as well.
  menu: { item: ["group"], separator: ["group"], label: ["group"] },
  sidebar: { item: ["group"] },
};
