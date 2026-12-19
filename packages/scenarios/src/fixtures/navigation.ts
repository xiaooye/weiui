/**
 * The fixtures the navigation group's scenarios mount — Alert, Drawer, Sidebar, SpeedDial,
 * Stepper, Toast, TreeView — by name, and exactly what each must render.
 */
export const navigationFixtureContracts = {
  alert:
    'An alert (role "alert") that can be dismissed, reading "Payment failed" and "Your card was declined.", with its dismiss button "Dismiss". After it, a button "Show warning" that adds, after itself, a second alert (not dismissible, no "Dismiss" button) reading "Storage almost full". The page has no other alert.',
  drawer:
    'A button "Filters" that opens a modal drawer: a dialog named "Filters" (by `aria-label`) holding, in order, a text field "Search", a menu button "Sort" whose menu holds the items "Newest" and "Oldest", and a button "Close" that closes the drawer. After the trigger, outside the drawer, a button "After".',
  "drawer-open-initially":
    'As `drawer`, but open at first (`defaultOpen`) and without the menu: a button "Filters" and its modal drawer, a dialog named "Filters" (by `aria-label`) holding a text field "Search" and a button "Close" that closes it. After the trigger, outside the drawer, a button "After".',
  sidebar:
    'A sidebar, expanded at first, holding in order: its toggle button, named "Toggle sidebar", which narrows the sidebar to icons and widens it again; a navigation landmark named "Main" holding the items "Dashboard", "Projects" and "Settings", each a button named by its label, "Dashboard" the current page (`aria-current="page"`); then a submenu: a button "Reports", collapsed at first, that shows a group named "Reports" holding the item buttons "Monthly" and "Yearly". The owner holds the current page: choosing any item makes it the current page, and only it.',
  "speed-dial":
    'A speed dial that opens on a click: a group named "Quick actions" holding its trigger — a button named "Open actions" while closed and "Close actions" while open — that shows a menu named "Quick actions" of the menu items "Share", "Print" and "Download" (each named by its label). Choosing an action runs it. After the dial, a status (role "status") reading "Last action: none" until an action runs, then "Last action: <action>"; then a button "Elsewhere".',
  "speed-dial-hover":
    "As `speed-dial`, but the dial opens while the pointer is on it and closes 200 ms after the pointer leaves it.",
  stepper:
    'A stepper whose steps can be picked: three steps "Account", "Shipping", "Payment", each a button whose name holds its label (and may hold its number or a mark before it), "Shipping" the current step (`aria-current="step"`). The owner holds the current step: picking a step makes it current. After the stepper, a button "After".',
  "stepper-static":
    'A stepper whose steps cannot be picked: the steps "Account", "Shipping", "Payment", "Shipping" current, none of them a button or in the tab order. After it, a button "After".',
  toast:
    'Three buttons that each show a toast lasting 5000 ms, then a status, then a toaster region (role "region") named "Notifications", empty at first, that holds the toasts in the order they came. The buttons: "Save" shows a polite toast (role "status") reading "Saved" and "Your changes are stored."; "Delete" shows an urgent toast (role "alert") reading "Delete failed"; "Archive" shows a polite toast reading "Archived" with an action button "Undo". Each toast has its close button "Close notification". The status reads "Undo: not pressed" until "Undo" runs, then "Undo: pressed". Toasts shown during the fixture are gone when it unmounts.',
  "tree-view":
    'A single-selection tree named "Files" (by `aria-label`), nothing expanded or selected at first. Its items, each a treeitem named by its label (an open branch\'s name may go on with the names of the items inside it): "Documents" (a branch holding "Reports" — itself a branch holding "Q1" and "Q2" — and "Invoices"), "Downloads" (a branch holding "Setup"), "Drafts" (disabled), "Music". The owner holds the selection: selecting an item makes it, and only it, selected. After the tree, a button "After".',
  "tree-view-multiple":
    "As `tree-view`, but multi-selectable (`aria-multiselectable`): selecting an item toggles it in the selection, which may hold several.",
  "tree-view-checkboxes":
    'As `tree-view-multiple`, with a checkbox in each item named "Check <label>" ("Check Documents"…), unchecked at first, that checks the item and every item inside it; a branch some of whose items are checked reads mixed.',
  "tree-view-lazy":
    'A tree named "Files", nothing expanded, of the items "Archive" — a branch whose items are loaded the first time it expands, and are then "2019" and "2020" — and "Music".',
} as const satisfies Record<string, string>;

export type NavigationFixtureName = keyof typeof navigationFixtureContracts;
