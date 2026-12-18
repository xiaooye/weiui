# @weiui/genui

Generative UI for WeiUI. A language model writes an interface as data, and this package checks
that data against WeiUI's component specification. It then renders the interface with real WeiUI
components, safely, while it is still streaming.

- `@weiui/genui` is framework-neutral. It holds the format, the catalog, the JSON Schema, the
  validator, the streaming parsers, repeats and expressions over data, `toPlainText`,
  `canonicalize` and the action dispatcher.
- `@weiui/genui/react` holds the renderer, `<GenUI>`.
- `@weiui/genui/react/standard` maps every catalog component to its `@weiui/react` export.

No model is called by this package. You bring the model; this package gives it a schema and
reads what it writes.

## The format

A document is a flat table of nodes. A node points to its children by id and never nests them.
A model can then write one node at a time, a patch can change one node, and a renderer can keep
the nodes that did not change.

```json
{
  "version": "1.1",
  "locale": "en",
  "root": "settings",
  "nodes": [
    {
      "id": "settings",
      "component": "Stack",
      "props": { "gap": 4 },
      "children": ["title", "theme-field", "notify", "danger"]
    },
    { "id": "title", "component": "Heading", "props": { "level": 2 }, "children": "Settings" },
    { "id": "theme-field", "component": "Field", "children": ["theme-label", "theme"] },
    { "id": "theme-label", "component": "Field.label", "children": "Theme" },
    {
      "id": "theme",
      "component": "Select",
      "props": { "placeholder": "Choose a theme" },
      "bind": { "value": "/settings/theme" },
      "children": ["light", "dark"]
    },
    {
      "id": "light",
      "component": "Select.item",
      "props": { "value": "light" },
      "children": "Light"
    },
    { "id": "dark", "component": "Select.item", "props": { "value": "dark" }, "children": "Dark" },
    {
      "id": "notify",
      "component": "Switch",
      "props": { "label": "Email me" },
      "bind": { "checked": "/settings/notify" }
    },
    {
      "id": "danger",
      "component": "Alert",
      "props": { "color": "destructive" },
      "children": ["warning", "delete"]
    },
    { "id": "warning", "component": "Text", "children": "Deleting your account cannot be undone." },
    {
      "id": "delete",
      "component": "Button",
      "slot": "action",
      "props": { "color": "destructive" },
      "children": "Delete account",
      "on": { "press": { "action": "delete-account" } }
    }
  ],
  "data": { "settings": { "theme": "dark", "notify": true } }
}
```

A document has `version` (`1`, or `"1.N"` with a minor version), `root`, `nodes`, `data` and an
optional `locale` (BCP 47), the language numbers, dates and plurals are formatted in. A node's
fields, in the order a model should write them:

| Field       | Meaning                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `id`        | `^[A-Za-z][A-Za-z0-9_-]{0,63}$`, unique. `__proto__`, `constructor` and `prototype` are refused.                       |
| `component` | A catalog name. A part is written `Parent.part` (`Card.header`, `Tabs.trigger`) and sits directly in its parent.       |
| `slot`      | Fills a named slot of the parent, for example an `Alert`'s or `EmptyState`'s `action`.                                 |
| `when`      | Shown only while this binding is true (see [Data](#data-references-repeats-expressions)).                              |
| `each`      | `{ in, as?, key?, empty? }`: shown once per item of the list at `in`.                                                  |
| `props`     | Only the props the catalog lists, with the listed types, enums, ranges and formats. Values as written, never computed. |
| `bind`      | Maps a prop (or a text component's `children`) to a data reference, or to an expression computed from data.            |
| `children`  | An array of ids, or a string of text, as the component allows. Text is always text and never HTML.                     |
| `on`        | `press`, `change` or `submit` mapped to `{ action, params }`. The action must be one the host declared.                |
| `loading`   | While this binding is true, the node is a placeholder (`aria-busy`, named "Loading").                                  |
| `error`     | While this binding is a text (or true), the node is that message instead, spoken at once.                              |
| `live`      | `"polite"` or `"assertive"`: the node's text is spoken when it changes.                                                |

A streamed node is drawn once a field past `when` and `each` has begun (or it is complete), so a
node never shows before its condition or its list is known.

The catalog's state lives in `data`, and `onDataChange` hands it back to you. Send it to the
model as context on the next turn.

## Data: references, repeats, expressions

**References** are strings, and none can reach a prototype:

- `/orders/0/total`: a JSON Pointer from the root of `data`.
- `0/total`, `0#`: the item the nearest repeat shows, and its index. `1/name` is the item of the
  repeat around that one.
- `$order/total`, `$order#`: the item of the enclosing repeat named `order` (`each.as`).

**Repeats.** `"each": { "in": "/orders", "as": "order", "key": "/id", "empty": "no-orders" }`
shows the node once per item. Inside it, bindings and expressions read the item. `key` points into
each item at a value that stays the same when the list changes: items are found by key, so when a
`data` patch appends, removes or moves items (`{ "op": "move", "from": "/orders/3", "path":
"/orders/0" }`), the items it did not touch are not drawn again, and what the user typed into an
item stays with that item. `empty` names a node shown in the repeat's place when no item shows; it
is listed in no `children` and is checked as a child of the repeat's parent. `when` on a repeated
node filters items. Repeats nest up to `maxRepeatDepth`; the root cannot repeat.

**Expressions** are JSON, never code: `{ "ref": … }` reads data, `{ "op": name, "args": […],
"options": {…} }` computes, `{ "literal": … }` is a value as written; a string in `args` is text,
not a reference. The operators are a fixed list (`EXPRESSION_OPS`, described for a model by
`describeOps()`):

- compare and decide: `eq ne lt lte gt gte and or not if coalesce`
- measure: `empty length contains`
- compute: `add sub mul div mod min max sum round floor ceil abs`
- text and lists: `concat string number lower upper trim slice join at`
- format with `Intl` in the document's locale: `formatNumber formatDate formatRelative formatList
  plural` (`{ "op": "plural", "args": [{ "ref": "/n" }], "options": { "one": "# item", "other":
  "# items" } }`)

Validation checks every expression before it runs: its operators, the kinds of their arguments,
their options (an `Intl` combination it refuses is refused here), its size and its depth, and
whether what it gives fits the prop it feeds: an expression that gives text cannot feed
`disabled`, and `{ "op": "if", … }` choosing between `"success"` and `"purple"` cannot feed an enum
that has no `"purple"`. Evaluation is total: anything wrong at run time gives `null`, and a value
the prop refuses leaves the node's own. A step budget (`EVALUATION_BUDGET`) bounds the cost of any
expression over any data.

Use them for `when`, computed props (`"bind": { "disabled": { "op": "empty", "args": [{ "ref":
"/form/email" }] } }`), validation (`"bind": { "invalid": … }`, or a Field's `error`), text
(`"bind": { "children": { "op": "formatNumber", … } }`) and action params. A state prop (an
Input's `value`, a Switch's `checked`, a Select's `value`, an Accordion's open items) binds only to a
reference, since the user writes it back.

**Forms.** A node with `on.submit` is a form. On submit, the values of the controls inside it are
collected (by `name`, else by id; a control inside a repeat gives a list) and passed to the action
as `context.values`. A required control left empty, or one marked invalid, stops the submit: the
controls are marked `aria-invalid` (a component that takes no attributes, such as MultiSelect, is
marked `data-genui-invalid` on its node's own element), the first takes focus, and the reason is
spoken. A form cannot hold a form.

**Dates.** A date is ISO 8601 calendar text, `"2026-03-05"`, of a day that exists (`2026-02-29` is
refused). A range is `{ "start": "2026-03-02", "end": "2026-03-04" }`, start not after end, and
nothing else. Calendar and DatePicker hold one or the other as their `mode` says (`single` or
`range`), and a value of the other form shows as nothing chosen. A date names a day, not an
instant: it reaches the component as local midnight and comes back as the local day, so no time
zone moves it. The component shows it through `Intl` in the document's locale (`5. März 2026` in
`de-DE`); `formatDate` and `toPlainText` read a calendar date in UTC for the same reason.

**Collections.** A component that takes its items as data (Combobox, AutoComplete, MultiSelect,
Transfer, TreeView) takes them as part children, `{ "component": "Combobox.item", "props": {
"value": "de", "label": "Germany" } }`, so items repeat over data like any node. A TreeView's item
holds its branch as child items. A Splitter's panels and a Stepper's steps are parts too; a panel
holds any nodes. The renderer reads these parts from what shows (a hidden or loading item is none)
and hands them to the component, which draws them. Combobox is one choice from its items, typed to
filter, drawn by React's `AutoComplete` without free text; AutoComplete's state is its text, which
a suggestion fills.

**Versions.** `GENUI_VERSION` is the major version, `GENUI_MINOR_VERSION` the minor. A document of a
newer minor version is read, and what this version does not know (a field, an operator, a patch
operation) is ignored with an `unknown-field` warning. Another major version is an
`unsupported-version` error and nothing of it is drawn.

**Plain text and canonical form.** `toPlainText(doc, catalog)` reads an interface as a screen
reader would, in order (a control as "Label: value", an action as "[Send]"), for an accessible
summary, a transcript or the model's next turn. `canonicalize(doc, catalog)` writes a document in
one spelling (nodes depth first, empty fields left out, keys sorted, RFC 8785 JSON), so documents
that mean the same compare, hash and cache alike.

## The catalog

`createCatalog(options)` holds what a model may use:

- **Components.** The default is every stable component the package exposes (45; 67 entries with
  their parts). A preview
  component (for example `UsageMeter`) needs `preview: true`.
- **Actions.** Each action has optional `params` (a JSON Schema subset), `destructive` and
  `confirm` wording.
- **Limits.** See [Limits](#limits).
- **Links and images.** A link policy, plus `allowImage(url)`. Without it, no image loads.

The catalog data is generated from `@weiui/core/spec` and `@weiui/core/registry`, then checked in
(`src/catalog/catalog.generated.ts`), so the runtime does not pay for the spec.
`src/__tests__/catalog-drift.test.ts` fails when Core changes under it. Regenerate it with
`pnpm --filter @weiui/genui catalog:update`.

- Controller options come from the spec.
- Visual props (a Button's `variant`, a Stack's `gap`) are read from the React components' prop
  types (`@weiui/react`'s source) with the TypeScript compiler API at generation time and marked
  `source: "runtime"`. A `Date` is a calendar date; an item part's props are the fields of the
  component's list items (`AutoComplete:options`, `TreeView:nodes`).
  `src/catalog/profiles.ts` holds only decisions: a narrower type, a prop refused with its reason,
  a renamed field (a tree node's `id` is its item's `value`), and which option holds a date
  state in range mode. The drift test fails when a component's props change under it.

## Giving it to a model

Give the model a schema as the input schema of a tool, or as a structured-output format, plus a
short description of the catalog. The process is the same with any provider:

```ts
import { createCatalog, describeCatalog, documentSchema, patchSchema } from "@weiui/genui";

const catalog = createCatalog({
  actions: {
    "save-settings": { description: "Save the settings." },
    "delete-account": {
      description: "Delete the account.",
      destructive: true,
      confirm: { title: "Delete your account?" },
    },
  },
});

const tool = {
  name: "show_interface",
  description: `Show the user an interface.\n\n${describeCatalog(catalog)}`,
  input_schema: documentSchema(catalog, { compact: true }), // or patchSchema(catalog, { list: true })
};
```

The following is a provider sketch, not tied to any SDK or model. It assumes a client that
streams a tool call's arguments as text deltas:

```ts
import { createDocumentStream } from "@weiui/genui";
import { GenUI } from "@weiui/genui/react";
import { standardComponents } from "@weiui/genui/react/standard";

const stream = createDocumentStream(catalog);
for await (const delta of toolArgumentDeltas(response)) stream.push(delta); // your client's stream
const tree = stream.end();
if (tree.errors.length > 0) sendBackToModel(tree.errors); // each has a path, a message and a hint

<GenUI catalog={catalog} components={standardComponents} stream={stream}
  actions={{ "save-settings": save, "delete-account": remove }} onDataChange={remember} />;
```

### Schema size

The default catalog is 45 components (67 entries with their parts) with no actions. Sizes are counted in characters of
`JSON.stringify`. They include repeats, expressions and states, and every visual prop the React
components declare.

| Schema                                                     | Size (characters) |
| ---------------------------------------------------------- | ----------------- |
| Full `documentSchema` (with descriptions, lengths, ranges) | 86,123            |
| Compact `documentSchema`                                   | 31,210            |
| Full `patchSchema`                                         | 90,982            |
| Compact `patchSchema`                                      | 35,575            |
| `describeCatalog` text                                     | 16,684            |

Compact mode drops descriptions, string lengths and number ranges, which the validator still
enforces, and says once, in `$defs/node`, the fields every node has (`id`, `when`, `each`,
`bind`, `loading`, `error`, `live`): each node refers to it and closes itself with
`unevaluatedProperties: false`. It keeps every type, every enum, the URL patterns and the date
pattern. Narrow the catalog with
`components: [...]` to make both schemas smaller.

### Two ways to stream

1. **A whole document.** Pass JSON text to `createDocumentStream`. A tolerant incremental parser
   reads it, and after every chunk you get a valid tree. Prose or a code fence around the JSON is
   skipped.
2. **Patch operations.** Pass NDJSON to `createPatchStream`, one op per line:
   - `add`, `set`, `text`, `append`, `child`, `remove`, `data`, `move` (data, as JSON Patch),
     `root`, `bind`, `on`, `field` (a node's `when`, `each`, `loading`, `error`, `live` or `slot`)
   - `createPatchStream(catalog, { version })` reads ops of a newer minor version leniently.
   - `add`, `set`, `text` and `append` show while their line is still being written.
   - An op is all or nothing: if any part is refused, the node stays as it was.
   - `apply(op)` takes ops the SDK has already parsed.

In both, a node that settles keeps its object identity. Only the nodes a chunk changed re-render.

## The renderer

`<GenUI catalog components document|stream actions onAction onDataChange onReject strings locale
timeZone politeness label />`

- **Loading.** The renderer imports no component library itself. You pass a component map, and
  only what you pass lands in your bundle.
  - `standardComponents` imports the catalog's components from `@weiui/react` (about what those
    components cost there).
  - A hand-written map with a few components costs only those components.
  - A map entry may be a `React.lazy` component. Each node has its own `Suspense`, so a lazy
    component shows a skeleton until its chunk loads.
  - Measured with `pnpm --filter @weiui/genui size` (esbuild from the workspace, minified,
    browser ESM, gzip level 9; React and `@weiui/react` external):

    | Entry                                              | Minified | Gzipped |
    | -------------------------------------------------- | -------- | ------- |
    | `@weiui/genui`                                     | 139.8 KB | 39.3 KB |
    | `@weiui/genui` with the `@weiui/core` it uses      | 140.0 KB | 39.3 KB |
    | `@weiui/genui/react`, beyond the core entry        | 19.9 KB  | 6.8 KB  |
    | `@weiui/genui/react` with the core modules it uses | 76.9 KB  | 25.3 KB |

    The catalog data is 46.8 KB of the core entry minified.
- **Streaming.** A child that has been named but not yet written shows as a `wui-skeleton`
  placeholder. The root is `aria-busy` while streaming. "Interface updating" and "Interface
  ready" are spoken through the AI announcer (`AiProvider` / `useAnnouncer`).
- **Data.** Each node subscribes to its own entry and to the data; a node whose resolved props
  come out equal is not drawn again. A state prop bound to nothing keeps the user's change per
  node (per item, in a repeat) until the document sets a new value.
- **States and speech.** `loading` and `error` are driven by data (above). A `live` node's text,
  an error and a blocked submit are spoken through the AI announcer. `politeness` sets how the
  interface's own "updating" and "ready" are spoken (`polite`, `assertive` or `off`).
- **Focus.** When an update removes the element that has focus, focus moves to the nearest node
  around it that is still there, else to the region, never to the page.
- **Errors.** Each node has its own error boundary. A node that throws, or a component missing
  from the map, becomes a short `role="note"`, and the rest of the tree renders. A new version
  of the node retries.
- **Server rendering.** A complete document renders on the server with `renderToString`, with
  no browser globals at import.

## Security model

The document is untrusted input, and everything in it is checked again before it does anything.

- **No code.** There is no `eval`, no `Function`, no HTML strings and no `dangerouslySetInnerHTML`.
  - Expressions are data read by a fixed table of pure operators; an unknown operator is refused.
  - Text renders as React text.
  - Props outside the catalog are refused. This includes `style`, `className`, `on*` and
    `dangerouslySetInnerHTML`.
  - An event names a declared action and never carries code.
- **URLs.** Link props go through Core's `checkLink`: absolute, allowed protocols only (`https:`,
  `http:` and `mailto:` by default, Core's `DEFAULT_ALLOWED_PROTOCOLS`), no credentials. `javascript:`, `data:`, `vbscript:`, `file:`,
  relative links and protocol-relative links are refused. Links get Core's `LINK_REL` (`noopener noreferrer nofollow ugc`).
  An image must be `https:` and pass `allowImage`, which loads nothing by default.
- **Prototype pollution.**
  - `__proto__`, `constructor` and `prototype` are refused as ids, as prop keys, as data keys and
    as pointer segments.
  - The parser builds objects with `defineProperty`.
- **Actions.**
  - Checked twice: when the document is validated, and again when the event fires.
  - Unknown actions and params that fail the schema never reach a handler. `onReject` gets typed
    errors to send back.
  - A `destructive` action runs only after the user approves a `Confirmation`. Deny has first
    focus, a second press while one is waiting does nothing, and approving twice runs once.
- **Data.**
  - Bound and computed values are checked like props. A bound `href` of `javascript:…` is ignored.
  - Data is size-capped; repeats are capped per list and in all (`maxItems`, `maxRenderedNodes`),
    with a `too-many-items` warning, so nested repeats cannot multiply past the limit.
- **Shape.**
  - Cycles, nodes with two parents and dangling ids are reported and cut.
  - A part outside its parent, or a child the parent does not accept, is dropped with a hint.

Each error has a `code`, a dotted `path`, a `message` and a `hint` written for the model. Strict
mode (`validateDocument(doc, catalog, { mode: "strict" })`) rejects any error. Tolerant mode (the
default, and what streams use) drops what is wrong and keeps the rest.

## Limits

These are the defaults. Change them with `createCatalog({ limits })`.

| Limit                    | Default                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| Nodes                    | 500 (a 100,000-node document is refused at once, in strict mode before any node is read) |
| Depth                    | 24                                                                                       |
| Children per node        | 200                                                                                      |
| Prop string length       | 2,000                                                                                    |
| Text length              | 10,000                                                                                   |
| Data size                | 65,536 characters                                                                        |
| Document or stream size  | 1,000,000 characters                                                                     |
| JSON nesting in a stream | 64                                                                                       |
| Items per repeat         | 200                                                                                      |
| Nodes shown in all       | 2,000 (repeats included)                                                                 |
| Nested repeats           | 3                                                                                        |
| Expression size          | 64 parts (and 16 levels; evaluation within 10,000 steps)                                 |

## Design boundaries

What a document cannot do, on purpose:

- **Run code.** Expressions are a fixed list of pure operators with no functions, loops or
  recursion, so every expression can be checked before it runs and its cost is bounded whatever
  the data. A model's output is untrusted; code from it would be the host's risk.
- **Style itself.** No `style`, `className` or HTML. `@weiui/css` is the visual contract, and
  free-form styling from untrusted output could imitate the host's own interface.
- **Leave its region.** Overlays (Dialog, Drawer, Popover, Tooltip, Menu, SpeedDial) and Portal
  are excluded: drawn over the host's page, generated content could cover the host's interface and
  pass for it. So are the host's own surfaces: notifications (Toast), page chrome (Sidebar, AppBar,
  BottomNav, Breadcrumb) and its navigation (CommandPalette). A control's own popup (a Select's or
  DatePicker's list or calendar) is part of the control: it opens from it, stays by it and closes
  when focus leaves.
- **Say one thing two ways.** Label (Field.label names a control), SearchInput (an Input of type
  `search`) and Spacer (a Stack's or Grid's `gap`) are excluded: one way to say each keeps the
  catalog and the schema small and documents comparable.
- **Speak or frame what it does not show.** VisuallyHidden is excluded: text only assistive
  technology reads would let a document tell a screen reader other than what it shows. AspectRatio
  is a frame for media (video, maps, embeds), which a document never carries.
- **Use the ecosystem integrations.** Editor, DataTable and Chart are on their own subpaths of
  `@weiui/react` with their own libraries (Tiptap, TanStack Table, Recharts), have no Core
  controller to derive from, and take what a document cannot be: Editor's value is HTML, which a
  document never holds or renders; DataTable's columns are accessor and cell functions, and its
  paging, sorting and filtering drive a host's data source; Chart's series are arbitrary records
  shaped by formatter functions. The catalog's components come from `@weiui/react`'s root only,
  so the standard map never pulls those libraries into a host; a document shows a list with a
  repeat, a summary with `formatNumber`.

`src/catalog/profiles.ts` lists every excluded stable component with its reason, and the
derivation refuses an ecosystem integration; the drift test makes each new component a decision.

- **Act on its own.** Its only effects are the actions the host declares, with parameters checked
  twice; a destructive one waits for the user. It cannot fetch, navigate except by a checked
  link, or store anything.
- **Reach outside its data.** References read the document's `data` and nothing else: not the
  host page, its storage, its URL or another document.
- **Load what the host did not allow.** Images load only through `allowImage`; links pass
  `checkLink`.
- **Ask for files or one-time codes.** FileUpload and InputOTP are excluded: a file is the user's
  to hand to the host, not to a generated interface, and a one-time code is a credential.
- **Exceed its limits.** The limits above bound the work any document can cause; a host raises
  them knowingly.
