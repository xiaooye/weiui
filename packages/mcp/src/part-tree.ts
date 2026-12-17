/**
 * Where a part sits inside another. The specification lists a component's parts but not their
 * nesting, so the exceptions to "every part is a child of `root`" are written here, by
 * `data-wui-component`: child part -> the part that holds it (`null`: a sibling of the top part).
 * A test checks every name here against the specification, so a renamed part cannot leave a stale
 * line behind.
 */
export const PART_PARENTS: Readonly<Record<string, Readonly<Record<string, string | null>>>> = {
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
    empty: "list",
    loading: "list",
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
    submenuTrigger: "submenu",
    submenuContent: "submenu",
    submenuIndicator: "submenuTrigger",
  },
  slider: { range: "track" },
  "speed-dial": { menu: "root", action: "menu" },
  tabs: { trigger: "list" },
  tooltip: { arrow: "content" },
  "tree-view": { trigger: "item", indicator: "item", checkbox: "item", branch: "item" },
};

/** The part that holds `part` in `component`, `null` for a top-level part, `undefined` if unlisted. */
export function parentOf(component: string, part: string): string | null | undefined {
  return PART_PARENTS[component]?.[part];
}
