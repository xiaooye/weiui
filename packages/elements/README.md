# @weiui/elements

WeiUI's behavior on plain HTML. You write the markup — real buttons, headings, inputs, panels — and
each `wui-*` element upgrades it in place with `@weiui/core`'s state, keyboard handling and ARIA,
styled by `@weiui/css`. There is no Shadow DOM and nothing is re-rendered: the elements find their
parts by `data-part`, write Core's attributes and listeners onto those very nodes, and never create,
replace or move one of yours.

That is what makes this package fit server-rendered pages: the HTML is readable, and where HTML
allows usable, before any JavaScript runs (or if it never does), and needs no hydration step when
it does.

```js
import "@weiui/css";
import { defineAccordion, defineDialog } from "@weiui/elements";

defineAccordion();
defineDialog();
```

## Registration

Importing registers nothing and touches no page global, so the package is safe to import on a
server. Each element family has its `define…()`, and `defineAll()` registers every one; each is
duplicate-safe (a tag already defined is left as it is). Each subpath carries only its own element
and the shared helpers, so a page that uses one element ships one:

```js
import { defineTabs } from "@weiui/elements/tabs";
defineTabs();
```

Subpaths: `accordion`, `button`, `checkbox`, `combobox`, `dialog`, `menu`, `popover`, `select`,
`switch`, `tabs`, `tooltip`. The root also exports `defineVisual()` for `wui-badge`, `wui-card`,
`wui-divider`, `wui-skeleton`, `wui-spinner`, `wui-container`, `wui-stack`, `wui-grid` and
`wui-aspect-ratio`, which only carry WeiUI's classes and `variant`/`size` modifiers.

## How the elements work

- **Parts.** A part is a descendant marked `data-part="…"` that belongs to the element — not to a
  `wui-*` element nested inside it. Parts added or removed later are picked up (a
  `MutationObserver` watches the subtree), so content may stream in after the element connects.
- **Attributes you write are kept.** Your classes, `id`s on parts Core does not name, `data-*`,
  `aria-label` and the rest stay as written. Core's own attributes (`role`, `aria-expanded`, `id`s
  it links parts with, `hidden` on a closed panel, `data-state`…) are written and diffed.
- **Scalar options are attributes**, reflected to properties, named as in Core's specification
  (`open`, `value`, `modal`, `orientation`, `activation-mode`, `open-delay`…). Complex values
  (`filter`, an accordion's list of open values) are properties only.
- **State.** Disclosure state is its attribute, kept in step: `open` on a dialog, popover, menu,
  tooltip, select or combobox list, `open` on an accordion item, `value` on tabs. Setting it
  changes the state and dispatches nothing, as with `<details open>`. A form control follows native
  inputs instead: its `value` (or the input's own `checked`) attribute is the starting value and
  what a form reset returns to; the property is the live value.
- **Events** bubble, cross shadow roots (`composed`), carry the new value in `detail`, and are named
  after WeiUI React's callbacks: `value-change`, `open-change`, `input-value-change`,
  `checked-change`, `select`. Where Core lets the owner say no, the event is cancelable:
  `preventDefault()` keeps the state as it was.
- **Forms.** `wui-select` and `wui-combobox` are form-associated (`ElementInternals`: form value,
  `required` validity, reset, restore, a disabled fieldset). On a page without `ElementInternals`
  form support, add `<input type="hidden" data-part="hiddenInput">` inside and it carries the value.
  `wui-checkbox` and `wui-switch` upgrade a native checkbox, which takes part in forms itself.
- **Disconnecting** removes every listener, page listener and timer the element added; connecting
  again wires it up anew, with its state kept.
- `custom-elements.json` (the Custom Elements Manifest, `customElements` in `package.json`) lists
  every tag's attributes, properties and events for editors and agents.

## Elements

Each section: the HTML, then what it is without JavaScript, then its events.

### Accordion

```html
<wui-accordion type="single">
  <wui-accordion-item value="shipping" open>
    <h3><button type="button" data-part="trigger">Shipping</button></h3>
    <div data-part="content">Ships in two days.</div>
  </wui-accordion-item>
  <wui-accordion-item value="warranty" disabled>
    <h3><button type="button" data-part="trigger">Warranty</button></h3>
    <div data-part="content">Two years of cover.</div>
  </wui-accordion-item>
</wui-accordion>
```

Without JavaScript: every panel shows under its heading; the headers do nothing.
`type="multiple"` lets several stay open. `element.value` is the open items' values.
Events: `value-change` (`string[]`, cancelable).

### Tabs

```html
<wui-tabs value="profile">
  <div data-part="list" aria-label="Account">
    <button type="button" data-part="trigger" data-value="profile">Profile</button>
    <button type="button" data-part="trigger" data-value="billing" disabled>Billing</button>
  </div>
  <div data-part="content" data-value="profile">Profile panel</div>
  <div data-part="content" data-value="billing">Billing panel</div>
</wui-tabs>
```

Without JavaScript: every panel shows, one after another; the tabs do nothing.
`orientation="vertical"`, `activation-mode="manual"`. Events: `value-change` (`string`, cancelable).

### Dialog

```html
<wui-dialog>
  <button type="button" data-part="trigger">Edit profile</button>
  <div data-part="overlay"></div>
  <dialog data-part="content">
    <h2 data-part="title">Edit profile</h2>
    <p data-part="description">Change your name, then save.</p>
    <label>Name <input name="name"></label>
    <button type="button" data-part="close">Cancel</button>
  </dialog>
</wui-dialog>
```

A `<dialog>` content opens with `showModal()` in the browser's top layer where it can: its
`::backdrop` dims the page, which is inert behind it, and the overlay stays hidden. Elsewhere it
opens over the overlay. A `<div>` content works too, always over the overlay; unlike a
`<dialog>`, it shows in place without JavaScript: an ordinary section of the page (its form still
works), while the trigger does nothing. Add `data-wui-overlay="fallback"` to an ancestor (the
`<html>` element for the page) to keep every overlay under it off the top layer. Modal by default (focus kept inside, the page does not scroll);
`modal="false"` makes it non-modal. A `close` part with no text of its own is named "Close".
Events: `open-change` (`boolean`, cancelable).

### Popover

```html
<wui-popover>
  <button type="button" data-part="trigger">Settings</button>
  <div data-part="content" aria-label="Display settings">
    <label>Width <input name="width"></label>
    <button type="button" data-part="close">Done</button>
  </div>
</wui-popover>
```

Without JavaScript: the content shows in place after the trigger. Closes on Escape, a press
outside or a scroll of the page around it (`sticky-on-scroll` keeps it); `modal` keeps focus
inside. Events: `open-change` (`boolean`, cancelable).

### Tooltip

```html
<wui-tooltip open-delay="300">
  <button type="button" data-part="trigger">Save</button>
  <span data-part="content">Save changes</span>
</wui-tooltip>
```

Without JavaScript: the text shows beside the trigger. The trigger must be focusable (a button or
a link). Events: `open-change` (`boolean`).

### Menu

```html
<wui-menu>
  <button type="button" data-part="trigger">Actions</button>
  <div data-part="content">
    <button type="button" data-part="item" data-value="copy">Copy</button>
    <button type="button" data-part="item" disabled>Cut</button>
    <div data-part="separator"></div>
    <button type="button" data-part="item" data-type="checkbox" data-checked>Word wrap</button>
  </div>
</wui-menu>
```

Without JavaScript: the items show as a list of buttons after the menu button (links, `<a href>`,
work as links). Events: `open-change` (`boolean`); on the chosen item, bubbling: `select` (its
`data-value`, or its text) and, for `data-type="checkbox"` or `"radio"`, `checked-change`.

### Select

```html
<wui-select name="fruit" value="apple">
  <button type="button" data-part="trigger" aria-label="Fruit">
    <span data-part="value">Pick a fruit</span>
  </button>
  <div data-part="content">
    <div data-part="item" data-value="apple">Apple</div>
    <div data-part="item" data-value="cherry" disabled>Cherry</div>
  </div>
</wui-select>
```

Without JavaScript: a button that does nothing, and the options as a list after it; nothing is
submitted. `data-part="value"` shows the chosen option's text, or what it was written with (or the
`placeholder` attribute) until a choice. Events: `value-change` (`string`, cancelable),
`open-change` (`boolean`, cancelable).

### Combobox

```html
<wui-combobox name="fruit">
  <input data-part="input" aria-label="Fruit">
  <div data-part="content">
    <div data-part="item" data-value="apple">Apple</div>
    <div data-part="item" data-value="banana">Banana</div>
  </div>
</wui-combobox>
```

Without JavaScript: the plain text field (give the input its own `name` to submit the text), and
the options as a list after it. The list shows the options whose label contains the text;
`element.filter` takes another `(text, item) => boolean`, or `null` for all. An optional
`data-part="empty"` shows when nothing matches. Events: `value-change`, `input-value-change`
(`string`, cancelable), `open-change` (`boolean`, cancelable).

### Checkbox and Switch

```html
<wui-checkbox indeterminate>
  <label><input type="checkbox" name="all"> Select all</label>
</wui-checkbox>
<wui-switch>
  <label><input type="checkbox" name="wifi" checked> Wi-Fi</label>
</wui-switch>
```

Without JavaScript: the native checkbox, in its form as ever. The upgrade adds Core's ARIA (the
switch role, the mixed state), `disabled` and `invalid` from the element's attributes (an input
written `disabled` disables the element), and an optional `data-part="description"` and
`data-part="error"` that describe it. Events: `checked-change` (`boolean`, cancelable: the input
goes back).

### Button and the visual elements

```html
<wui-button variant="solid" size="lg"><button type="button">Save</button></wui-button>
<wui-badge variant="soft">New</wui-badge>
```

Without JavaScript: the native button, and the badge's text. `wui-button` styles the button or
link inside it; the others style themselves.

## Server-rendered pages

Render the HTML above as it is, from any server or static generator; load the stylesheet and one
module script:

```html
<link rel="stylesheet" href="/weiui.css">
<script type="module">
  import { defineAll } from "/vendor/@weiui/elements/index.js";
  defineAll();
</script>
```

Elements already in the page upgrade when they are defined; elements added later upgrade as they
connect. To keep closed panels from flashing before the script runs, hide them until then:

```css
wui-accordion:not(:defined) [data-part="content"],
wui-dialog:not(:defined) [data-part="content"] {
  display: none;
}
```

Do this only where hiding is right for a visitor without JavaScript too: without it, the content
stays readable.

## Coming from the attribute-driven elements

The elements no longer build their own DOM from attributes and `items`:

- Write the parts as HTML children (above) instead of `trigger="…"`, `title="…"`, `content="…"`,
  `label="…"` attributes and `element.items = […]`; `WeiElementItem` and `normalizeElementProps`
  are gone.
- `wui-button` styles a `<button>` you write inside it rather than wrapping its text in one.
- Events are kebab-case with the value itself as `detail`: `valuechange` → `value-change`
  (`detail` was `{ value }`), `openchange` → `open-change`, `checkedchange` → `checked-change`,
  `inputvaluechange` → `input-value-change`. A menu's `select` is now dispatched on the item.
- Tooltip's `delay` attribute is `open-delay` (with `close-delay`), as Core names it.
- `wui-checkbox`/`wui-switch` upgrade your `<input type="checkbox">` and label; `name`, `value`
  and `checked` go on the input.
- A select's or combobox's `value` attribute is its starting value; read the live one from the
  `value` property or `value-change`.
