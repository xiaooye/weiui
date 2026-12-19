/**
 * The fixtures the actions group's scenarios mount, by name, and exactly what each must render:
 * buttons, links and the navigation built of them — only what they do, not how they look.
 */
export const actionsFixtureContracts = {
  button:
    'Five buttons, in order, each named by its text, then a status. "Save": each activation adds one to the status\'s count of saves. "Bold": a toggle button, not pressed, each activation toggling its pressed state. "Delete": disabled. "Upload": each activation adds one to the count of uploads and puts the button in its loading state (busy, its activation ignored) until "Finish upload" is pressed. "Finish upload": ends the upload. The status (role "status") named "Activity" (by `aria-label`) reads "Saves: <n>, uploads: <n>", at first "Saves: 0, uploads: 0".',
  "button-icons":
    'Buttons with icons, each icon a text character given to the button\'s icon slot (`startIcon`, `endIcon`), not its text. In order: a button with the start icon "★", the text "Save" and the end icon "→"; a button that holds only an icon (`iconOnly`), the start icon "✕", named "Close" by `aria-label`. Then three layouts, each a plain container (no role, no name) holding one icon-only button with the start icon "✕", named by `aria-label`: a Stack with its defaults (a column, its items stretched across it), "Close in column"; a Stack, `direction` "row", "Close in row"; a Grid, `columns` 1, "Close in grid".',
  "button-group":
    'A group (role "group") named "History" (by `aria-label`) of three buttons: "Undo", "Redo" (disabled), "Repeat"; after it, a button "After". Nothing else: the group is not a toolbar, and has no keys of its own.',
  link: 'Three links, in order, each named by its text alone: "Details" (`href="#details"`), followed when activated: a status (role "status") named "Followed" (by `aria-label`) reads "none", then the text of the last link followed; "Docs" (`href="https://example.com/docs"`, an external link, with whatever icon the runtime draws for one); "Home" (`href="#home"`), the current page (`aria-current="page"`).',
  breadcrumb:
    'A breadcrumb: a navigation named "Breadcrumb" holding a list of three items: a link "Home", a link "Products", and "Laptop" — the current page, as text, not a link — with the separators the runtime draws between them.',
  "breadcrumb-collapsed":
    'A breadcrumb shown with at most three items (`maxItems` 3) of five: "Home", "Products", "Computers", "Laptops" (links), "Ultrabook" (the current page, as text). It shows "Home", then an item named "More items" in place of "Products" and "Computers", then "Laptops" and "Ultrabook".',
  "bottom-nav":
    'A bottom navigation: a navigation named "Bottom navigation" of three buttons, "Home", "Search", "Profile", each named by its label alone (any icon or badge decorative); "Home" is the current page. Pressing one makes it the current page, and none other.',
  "app-bar":
    'An app bar: the page\'s header (a banner landmark) holding the brand text "Acme" and a navigation named "Main" (by `aria-label`) of buttons "Overview", "Pricing", "Blog"; "Overview" is the current page. Pressing one makes it the current page, and none other.',
  chip: 'Chips, in order: "Design" and "Research", each removable with its remove button — a button whose name starts with "Remove" (removing a chip takes it off the page); "Vegan", a filter chip that is a toggle button, not pressed, each activation toggling it; "Gluten-free", a disabled filter chip; "Archived", a disabled removable chip; "Starred", a filter chip with the icon "★" before its text (in its `icon` slot: decoration, not in its name), not pressed, each activation toggling it. After them, a button "After".',
} as const satisfies Record<string, string>;

export type ActionsFixtureName = keyof typeof actionsFixtureContracts;
