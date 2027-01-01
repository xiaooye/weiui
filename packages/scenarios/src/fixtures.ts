import { actionsFixtureContracts } from "./fixtures/actions";
import { aiActivityFixtureContracts } from "./fixtures/ai-activity";
import { aiConversationFixtureContracts } from "./fixtures/ai-conversation";
import { aiPromptFixtureContracts } from "./fixtures/ai-prompt";
import { collectionsFixtureContracts } from "./fixtures/collections";
import { contentFixtureContracts } from "./fixtures/content";
import { displayFixtureContracts } from "./fixtures/display";
import { fieldsFixtureContracts } from "./fixtures/fields";
import { navigationFixtureContracts } from "./fixtures/navigation";
import { pickersFixtureContracts } from "./fixtures/pickers";
import { rangesFixtureContracts } from "./fixtures/ranges";

/**
 * The fixtures the scenarios mount, by name, and what each must render. A runtime builds every
 * one of them the plain, documented way a consumer of that runtime would, and nothing more: the
 * scenarios find everything by role and accessible name, so the names below are the contract.
 */
export const fixtureContracts = {
  accordion:
    'A single-expansion accordion, nothing expanded. Three items, each header a button inside a heading: "Shipping" (panel text "Ships in two days."), "Returns" (panel text "Returns are free for 30 days."), "Warranty" (disabled; panel text "Two years of cover."). After the accordion, a button "After".',
  "accordion-multiple":
    'As `accordion`, but several items may be expanded at once: "Shipping", "Returns", "Warranty" (disabled), then a button "After".',
  checkbox:
    'Three checkboxes, in order: "Accept terms" (unchecked), "Select all" (indeterminate), "Subscribe" (disabled, unchecked). Each named by its visible label.',
  switch:
    'Two switches, in order: "Wi-Fi" (off), "Airplane mode" (disabled, off). Each named by its visible label.',
  "switch-track-labels":
    'One switch "Dark mode" (off), named by its visible label, whose track shows the word "on" while it is on and "off" while it is off: its on and off labels, each the content of its slot, which say nothing to assistive technology.',
  dialog:
    'A button "Edit profile" that opens a modal dialog titled "Edit profile" with the description "Change your name, then save.", a text field "Name", and a button "Cancel" that closes it.',
  popover:
    'A button "Settings" that opens a non-modal popover (a dialog) named "Display settings", holding a text field "Width" and a button "Done" that closes it. After the trigger, outside the popover, a button "Elsewhere", and a read-only text field "Notes" whose text overflows it, so that it scrolls on its own.',
  menu: 'A menu button "Actions" whose menu holds, in order: items "Copy", "Cut" (disabled), "Paste", "Delete", "Duplicate", a separator, and a checkbox item "Word wrap" (unchecked, toggled when chosen). After the button, a button "Next", and a status (role "status") reading "Last action: none" until an item is chosen, then "Last action: <item>".',
  select:
    'A select-only combobox named "Fruit" (by `aria-label`), reading "Pick a fruit" until a choice, with options "Apple", "Banana", "Blueberry", "Cherry" (disabled), "Durian". After it, a button "Elsewhere".',
  combobox:
    'An editable combobox: a text field named "Fruit" (by `aria-label`), empty, whose list offers "Apple", "Banana", "Blueberry", "Cherry" (disabled), "Durian" — only those whose name contains the typed text, ignoring case. After it, a button "Elsewhere".',
  tabs: 'Horizontal tabs with automatic activation: a tab list named "Account" with tabs "Profile" (selected), "Password", "Billing" (disabled), "Notifications"; each panel holds only the text "<Tab> panel" (e.g. "Profile panel").',
  "tabs-vertical": 'As `tabs`, but with `orientation="vertical"`.',
  tooltip:
    'A button "Save" with the tooltip "Save changes", shown with no delay and drawn with its arrow (the arrow part, which says nothing), then a button "Other".',
  // Open at first: what opens the overlay is the component's own `defaultOpen`, nothing the user did.
  "dialog-open-initially":
    'As `dialog`, but open at first (`defaultOpen`): a button "Edit profile" and its modal dialog titled "Edit profile", described "Change your name, then save.", holding a text field "Name" and a button "Cancel" that closes it.',
  // A page that gives its overlays a container (a preview frame): off the top layer they go there.
  "dialog-in-container":
    'An empty region "Preview" (`id="preview"`), then an element `id="page"` holding a dialog open at first (`defaultOpen`) whose content is given `to="#preview"`: a button "Edit profile" and its dialog titled "Edit profile", holding a button "Cancel" that closes it.',
  // Not modal (`modal` false): the page behind stays usable while they are open.
  "overlays-not-modal":
    'A button "Behind" and a status (role "status") reading "Behind pressed: <count>" (0 at first), one more for each click on the button. Then a drawer, not modal: a button "Filters" and its content named "Filters", holding a button "Close" that closes it. Then a dialog, not modal: a button "Profile" and its content named "Profile", holding a button "Close" that closes it. Then a command palette, not modal, named "Commands", opened by Ctrl/⌘+K, with the one command "New file".',
  // `onInteractOutside` on the overlays that close on a press outside.
  "overlays-interact-outside":
    'A checkbox "Keep open", unchecked at first; a button "Elsewhere"; and a status (role "status") reading "Outside presses: <count>" (0 at first). Then a menu button "Actions" whose menu holds the item "Copy"; a command palette, modal (the default), named "Commands", opened by Ctrl/⌘+K, with the one command "New file"; and a speed dial labelled "Quick actions" with the action "Share". Each is given `onInteractOutside` (Vue `@interact-outside`, Elements the `interact-outside` event), which counts one press outside and, while "Keep open" is checked, prevents it (`event.preventDefault()`).',
  "popover-open-initially":
    'As `popover`, but open at first (`defaultOpen`): a button "Settings" and its non-modal popover (a dialog) named "Display settings", holding a text field "Width" and a button "Done" that closes it. After the trigger, outside the popover, a button "Elsewhere".',
  "menu-open-initially":
    'A menu button "Actions", open at first (`defaultOpen`), whose menu holds the items "Copy" and "Paste". After the button, a status (role "status") reading "Last action: none" until an item is chosen, then "Last action: <item>".',
  "menu-open-initially-as-child":
    "As `menu-open-initially`, but the menu button is the runtime's own Button component standing in for the trigger's element, the trigger's props merged onto it: React's and Vue's `asChild`, Svelte's `child` snippet. Elements has no such merge (a part renders its own element, and a `wui-button` inside the trigger's button would nest buttons): there the trigger's own button, as in `menu-open-initially`.",
  "tooltip-open-initially":
    'A button "Save" with the tooltip "Save changes", shown at first (`defaultOpen`), then a button "Other".',
  ...pickersFixtureContracts,
  ...collectionsFixtureContracts,
  ...fieldsFixtureContracts,
  ...rangesFixtureContracts,
  ...navigationFixtureContracts,
  ...actionsFixtureContracts,
  ...contentFixtureContracts,
  ...displayFixtureContracts,
  ...aiConversationFixtureContracts,
  ...aiPromptFixtureContracts,
  ...aiActivityFixtureContracts,
} as const satisfies Record<string, string>;

export type FixtureName = keyof typeof fixtureContracts;
