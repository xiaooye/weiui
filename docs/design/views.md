# Views: an application's own screens as design documents

A **view** is a screen, or a part of one, that a host writes as a design document instead of
component code. One document is used in two ways that must draw the same thing:

- **Compiled** (the default): the compiler prints a typed React component. Nothing of GenUI is in
  the bundle, the type checker reads the result, and it renders on a server as any component does.
- **Rendered**: `<GenView>` draws the document at run time, for a screen its owner may change
  without a release. It is loaded only where it is used.

A view is GenUI's document format with a few additions, checked against a second, **host**
catalog. A generated document is untrusted input and keeps the catalog, limits and refusals it has
today; nothing below opens anything to it.

## 1. Rooms: layout by the room there is

Layout follows the width of the **room** a component stands in, not of the window: a list beside an
open pane is narrow on a wide screen.

```ts
/** @weiui/core: the inline size, in CSS pixels, from which a size applies. */
export const ROOM_SIZES = {
  xs: 400,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
  "3xl": 2048,
} as const;
export type RoomSize = keyof typeof ROOM_SIZES;
```

- A room is an element with `container: wui-room / inline-size`. The shell's main region and panes,
  a dialog's and a drawer's content are rooms; `data-wui-room` makes one of any element.
- Outside every room the window's width counts, by the same numbers.
- Everything is CSS: no measuring, so the first paint and a server's markup are already right. A
  size applies from its width up, and what it leaves unset comes from the next smaller size, then
  from the component's own props.

`at` on the layout components, and on those whose size it may change, in every runtime:

```tsx
<Grid columns={1} gap={3} at={{ sm: { columns: 2 }, xl: { columns: 3, gap: 5 } }} />
<GridItem at={{ sm: { columnSpan: 2 } }} />
<Stack direction="column" at={{ md: { direction: "row", alignItems: "center" } }} />
<StackItem at={{ lg: { basis: "20rem", grow: 0 } }} />
```

| Component         | What `at` may set                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grid              | `columns`, `templateColumns`, `templateRows`, `gap`, `rowGap`, `columnGap`, `paddingInline`, `paddingBlock`, `justifyItems`, `alignItems`, `justifyContent` |
| GridItem          | `column`, `row`, `columnSpan`, `rowSpan`, `justifySelf`, `alignSelf`                                                                                        |
| Stack             | `direction`, `wrap`, `gap`, `rowGap`, `columnGap`, `paddingInline`, `paddingBlock`, `alignItems`, `justifyContent`                                          |
| StackItem         | `grow`, `shrink`, `basis`, `alignSelf`                                                                                                                      |
| Button, Heading   | `size`                                                                                                                                                      |
| FilterBar (React) | `size`, `gap`                                                                                                                                               |

Any element is shown only in some rooms with `data-wui-show-from="<size>"` and
`data-wui-show-until="<size>"` (from that size up; below that size). What is not shown is
`display: none`, so it is also out of reach of a keyboard and a screen reader.

## 2. What a node may say (format 1.2)

```ts
interface GenNodeInput {
  // …1.1
  /** Props by the size of the room, for a component that takes `at`. */
  at?: Partial<Record<RoomSize, Record<string, JsonValue>>>;
  /** Shown only from, or only below, a size. */
  show?: { from?: RoomSize; until?: RoomSize };
  /** How it comes, goes and moves. */
  motion?: GenMotion;
}

/** Core's motion words (`@weiui/core/motion`), nothing else: no free durations or curves. */
interface GenMotion {
  preset?: MotionPreset;
  direction?: MotionDirection;
  speed?: MotionDuration;
  easing?: MotionEasing;
  /** Also when it is first shown, not only when `when` or a list brings it later. */
  appear?: boolean;
  /** With `each`: milliseconds between one item and the next, 0–80, for the first items only. */
  stagger?: number;
  /** On a Stack, Grid or List: its children glide to their places when their order changes. */
  shift?: boolean;
}
```

`motion` on a node with `when` or `each` is Core's presence: it also plays on the way out. The
reader's preference for less motion always wins; a document cannot turn it off. A 1.1 reader
ignores the three fields with a warning, as for any minor version.

A generated document may use them too, where the host's catalog says `layout: true` (`at`, `show`)
or `motion: true` (`motion`). A view's catalog has both.

## 3. The host catalog

`@weiui/genui/host` exports `createViewCatalog(options)`: every component of the default and the
opt-in catalogs, and the ones a generated document is refused, because here the author is the
application itself:

- `List`, `ListGroup`, `ListItem`, `MediaItem`, `LoadState`, `FilterBar`, `Image`, `Prose`,
  `IconTile`, `ScrollArea`, `VirtualList`, `StackItem`, `GridItem`, `CollapsingHeader`,
  `LocalTheme`, `FileUpload`, and the shell's `AppShellNotice`, `AppShellPane`, `AppShellIndex`.
- Props a generated document is refused: Grid's templates, Stack's and Grid's padding. They are the
  component's own props, checked by Core as they are in code.
- A prop that takes elements (`ListItem`'s `leading`, `Card`'s `picture`) is a slot.
- Links may be relative; an image may come from any address the application gives it.
- Limits are an application's: long texts, and lists as long as its data.

- In a view a value in `at` may be an expression (`{ "op": "if", … }`), read where the node stands.
- Beside a component's props a node takes the page's attributes: `data-*`, `aria-*`, `role`, `title`,
  `id`, `lang`, `dir`, `tabIndex`, `autoFocus`, `autoComplete`, `enterKeyHint`, `inputMode`; written or
  bound. `props.ref` is a name: the host's `refs[name]` gets the element (React; not in a list).
- StackItem and GridItem take `asChild`: the item is its one child, so a Card fills its cell.
- Stack, Grid and their items take `as: "span"`, for a slot where only words may stand.

`Block` stands for a component the application wrote by hand (a drawing, a player, a chart of its
own): `{ "component": "Block", "props": { "name": "weather", "params": { … } } }`. Its params may be
bound. The name must be one the host registers; an unknown one is an error when checked, and a note
in place when rendered. A Block's child with a `slot` is an element prop of that name, and `shift` on a
Block needs its component to pass a `ref` on to the element that holds the children. Icons are blocks as well: `props.icon` style props are slots.

`VirtualList` holds one child with `each`: the list draws only the items in sight. Its `more` event
fires when its end comes near.

Events beside `press`, `change` and `submit`: `more` (above), `dismiss` (an overlay, a pane or a
notice was closed) and `escape` (the key, in an Input, SearchInput or Textarea). `submit` of such a
field is Enter in it (Ctrl or ⌘ and Enter in a Textarea). It gives what the field holds as `value`.

## 4. Data and actions

The host owns both. A view reads its data by reference and names actions; it holds neither.

- **Data** is what the host passes in. For a compiled view it is any typed value; the renderer
  takes the same value and never copies, limits or validates it as a document's own `data` is.
- **Actions** are functions by name. An action gets its `params`, resolved. `change` adds the new
  value as `value`.
- A state prop bound to data (`value`, `checked`, `open`) is controlled: what the user does calls
  `set(pointer, value)`, and the host decides.

What a screen does (loading, saving, permissions, routes) stays in the application's code: a hook
or a store that gives the data and the actions. The view is only how it looks.

## 5. The compiler

`compileView(document, options)` in `@weiui/genui/compile`, published as `@wx-dev/ui/genui/compile`
(Node and browser, no DOM):

```ts
interface CompileOptions {
  /** The component's name: `OverviewTiles`. */
  name: string;
  catalog?: Catalog;
  /** Where the host's types are: `Data` and `Actions` are imported from there, by these names. */
  model?: { from: string; data?: string; actions?: string };
  /** Block name → the module and export that draw it. */
  blocks?: Record<string, { from: string; export?: string }>;
  /** Package name to import from. @default "@wx-dev/ui" */
  package?: string;
  /** @default "react" */
  target?: "react" | "vue" | "svelte" | "elements";
}
interface CompiledView {
  code: string;
  issues: readonly Issue[];
  components: readonly string[];
}
```

It prints what a person would write:

- `export function OverviewTiles({ data, actions, set }: OverviewTilesProps)`, plain JSX, props by
  their own names, `each` as `.map` with its key, `when` as a condition, actions as calls with typed
  params. An expression becomes a JavaScript expression; an operator that formats (dates, numbers,
  plurals) is imported from `@wx-dev/ui/genui/ops`, a module of pure functions the renderer uses too.
- **No `style` and no class name.** A node's `layout` becomes the props of a `StackItem` or
  `GridItem` around it (`asChild`), `at` and `show` as in section 1, `motion` a `Presence`.
  A design whose layout has no such form is an issue, not a style.
- A repository runs `node <package>/genui/compile-cli.js views.json [--check]`. A `source` may be a
  glob; `output`, `name`, `model` and `blocks` then take `{dir}`, `{name}` (`batch-button`) and
  `{Name}` (`BatchButton`). Top-level `blocks` are for every view, their files relative to the config
  (`"src/parts/Fan#Fan"`). A block named nowhere is another view of that name, else the export
  `{Name}` of a file `{Name}`; both, and a `./` model, are looked for beside the output, then upward.
- Deterministic: the same document gives the same bytes, so a generated file can be checked in and
  a build can tell that it is stale. Its first line says it is generated and from what.
- The same document compiles for Vue and Svelte (a component file each) and for Elements: a function
  that gives a tree of `h(tag, props, …children)`, which `mount` of `@wx-dev/ui/genui/dom` draws and
  `update` patches. A component a runtime does not have is an issue (`not-in-runtime`): the charts,
  the table and the editor, MediaItem, LoadState, FilterBar, CollapsingHeader and LocalTheme outside
  React; in Elements the shell's pane and index too, which are parts of the shell's own element.
- What comes and goes is a `PresenceGroup` (`…/react|vue|svelte/motion`): what left stays, drawn as it
  last was, until it is gone.
- Composer's export of a still design has no styles in React; a layout no prop says is an issue.

## 6. Where a view is drawn or changed

In stages: the compiler and the renderer first, then MCP, then Composer's own controls.

- **Composer** opens a view with sample data, keeps every field it does not edit, and edits `at`,
  `show` and `motion`: a size switch over the canvas, and a motion section in the inspector that
  plays what it sets. The palette lists the host's components in a group of their own.
- **MCP** (`read_design`, `edit_design`, `check_usage`, `export_design`): the same document, the same
  checks, and `export_design` with `target: "view"` is the compiler (`name`, `runtime`, `model`,
  `blocks`). A document with data, lists, conditions, actions or a component a design lacks is read as
  a view, or with `view: true`; it is edited with GenUI's own operations (`{ "op": … }`).
  `describe_design` states the three new fields, and with `view: true` the catalog of a view.
- **WebMCP** registers the same tools in a page (`document.modelContext`), with their annotations. It is a draft in a trial, so it adds a way in and
  nothing depends on it.
- **A running application** shows a view to an agent as a projection and takes a proposal
  (`@weiui/genui/exchange`); `at`, `show` and `motion` are paths a host may grant like any prop.
