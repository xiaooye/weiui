/**
 * The fixtures the display group's scenarios mount: the components that have no behavior of their
 * own (cards, layout, text, status), by name, and exactly what each must render.
 */
export const displayFixtureContracts = {
  card: 'An outlined card holding, in order: in its header, a heading (level 3) "Plan"; as its content, the text "Everything in Free, plus priority support."; in its footer, a button "Upgrade". After the card, a button "After". The card is a plain container: it has no role and no name of its own.',
  layout:
    'A container (at most "40rem" wide) holding, in order: a column stack (gap 4) of a heading (level 2) "Dashboard", a divider, a grid of two columns (gap 2) holding the texts "Revenue" and "Costs" (each a text component), and an aspect-ratio box (16 to 9) holding the text "Chart area"; then a row stack holding the text "Left" (a text component), a spacer and a button "Right". After the container, a button "After". The container, the stacks, the grid, the spacer and the aspect-ratio box are plain containers: none has a role or a name.',
  "code-forms":
    'In order: a paragraph (a plain `p`) reading "Run " then inline code "npm install" then " first."; then the code component as a block (its `inline` off) holding two lines of text, "pnpm add @weiui/core" and "pnpm build", separated by one line break and nothing else. After it, a button "After".',
  typography:
    'In order: a heading (level 1) "Release notes"; a text component (a paragraph, small and muted) reading "Version 2.0 is out."; a badge "New"; inline code "npm install"; a key (the keyboard component) "Esc"; a label component "Email", required (its required mark hidden from assistive technology), for the text input after it; and a link (a plain `a`, `href="#docs"`) holding the text "Docs" and, in a visually-hidden component, "(opens the documentation)".',
  "kbd-shortcut":
    'A key (the keyboard component) given the shortcut `mod+s` and, as its content, the text "Save": the shortcut is what it shows.',
  status:
    'In order: a spinner with its default name ("Loading"); a spinner labelled "Saving"; a progress bar labelled "Upload" at 40 of 100; an indeterminate progress bar labelled "Sync"; a skeleton of three text lines; a skeleton that is not visible (`visible` off) around the text "Loaded"; an empty state titled "No results" with the description "Try another search." and, as its action, a button "Clear filters".',
  timeline:
    'A timeline of three items, in order: "Ordered" with the time "9:00"; "Shipped" with the description "Left the warehouse."; "Delivered".',
  "search-input":
    'A search input named "Search products" (by `aria-label`), empty, clearable as it is by default, with its magnifier before it (decorative). After it, a button "After".',
  portal:
    'A `section` labelled "Origin" holding three portals, in order: one with no container given, holding a paragraph "In body"; one whose container is the element with the id `portal-target`, holding a paragraph "In target"; and a disabled one, holding a paragraph "In place". After the section, an empty `section` labelled "Target", with the id `portal-target`.',
} as const satisfies Record<string, string>;

export type DisplayFixtureName = keyof typeof displayFixtureContracts;
