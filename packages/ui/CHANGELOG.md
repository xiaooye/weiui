# @wx-dev/ui

## 0.11.0

### Minor Changes

- e16ae6f: On Android, the back button and gesture close the overlay on top (a dialog, a drawer, a menu, a list) and stay on the page. They used to leave the page with the overlay still open. The owner hears of it through `onOpenChange`, as of any other close, and one back closes one overlay. A dialog, a drawer and a popover ask `onEscapeKeyDown` first (`escape-key-down` in Elements), so what keeps them open on Escape keeps them open here too. If your own navigation closes overlays, or steps back inside one, keep back to yourself with `<html data-wui-back="off">`, or with the attribute on some of them; the nearest one counts, and `"on"` gives it back (`OVERLAY_BACK_ATTRIBUTE` in `/core`). An overlay you open with Core's `openLayer` answers back where it has an `onDismiss`. It takes a browser with `CloseWatcher` (Chrome 126 and later); elsewhere back is the page's, as before.
- e16ae6f: New `AppShell`: the frame of a whole application, from a phone to a wide screen. Its navigation, the row at the top, the places of a page, its content, the panes that open beside or over it and the player are each written once, and move as the window changes size, so that a scrolled list, focus and a half-written message stay as they were. A phone has them in a dock that steps aside as the reader scrolls down. `useAppShell()` tells what is inside the layout, the room there is and whether the dock is hidden. It also tells how the places are drawn and what a pane has taken the place of (`index`, `covered`, `cover`). A pane that covers the content (`kind="page"`, or any other where there is no room beside) is a page of its own, and `onPull` on `AppShellDock` lets the full player come up with the finger. `flush` on a pane leaves out the padding of its body, for what fills it by itself. `AppShellNotice` says at the edge of the dock what was just done, with a way back; over a sheet it keeps clear of the buttons at its end, and it stands over what floats at that edge if you name it in `above`. F6 goes from one part to the next.
- e16ae6f: `Button` takes `color="neutral"`, the text's own color in every `variant`; `variant="overlay"`, white on a dark ground, for a button over a picture; and `shape="round"`, a pill, or a circle with `iconOnly`. The sizes `xs` and `2xl` are new, on `ButtonGroup` too. `dot` puts a dot on its icon: something is new. `dim` is for what is not possible for now: the button looks unavailable and says so, but can still be pressed, to tell why.
- e16ae6f: `Card variant="flat"` is the raised surface alone, with no line and no shadow. The card is padded itself, so `CardHeader`, `CardContent` and `CardFooter` add no padding in it.
  
  `tint` lets a color shine over a card from one corner, `picture` fills it behind its content, and `scheme="dark"` keeps it dark on a light page. A picture that is the card's first child, or its last, has the card's corners. With `flush` the card has no padding, and cuts everything in it by its corners, such as a map or a frame.
- e16ae6f: Add the React composition CollapsingHeader (styled in Folio): a row over a ScrollArea that slides away as one reads on and comes back as one turns round, without a change to the size or the position of what scrolls.
- e16ae6f: Composer edits what a node says by the size of its room (`at`, `show`) and its `motion`, which plays on the canvas, and opens an application's own view with sample data: its lists, conditions, actions and Blocks are kept as written.
- e16ae6f: `Confirmation variant="bare"` has no edge, ground or padding, for use inside a card, a sheet or a list that has them. With `presentation="dialog"` it is framed as before.
- e16ae6f: The on-demand CSS tool (`weiui-css`) adds what the chosen components need beside their own stylesheet: the spinner of a button, command palette or multi-select, the calendar of a date picker, the rules every overlay shares, and the `sr-only` helper. Before, these were missing from the bundle unless you listed them. `validate` and `bundle` report the added accessibility files as `dependency_added_a11y`.
  
  **Breaking:** the default config file is now `weiui-css.config.json`, because `weiui init` writes a `weiui.config.json` of its own. Rename your file, or pass its path: `weiui-css bundle weiui.config.json`.
- e16ae6f: `DialogContent size="screen"` covers the window from edge to edge, for a picture, a film or a song's words, and a finger closes it by pulling it down (`swipeable`). `keepDock` leaves an `AppShellDock` in reach over it, and `tone="dark"` shows it in the dark theme whatever the page's; `Stack` takes `tone="dark"` too, for controls over a picture. `placement="top"` stands a dialog near the top of the window, where only its lower edge moves as it grows: a search.
- e16ae6f: A bottom `Drawer` can be a sheet. `DrawerHandle`, `DrawerBody` or a `title` on `DrawerContent` make it one: as tall as what it holds, lifted by an on-screen keyboard, pulled down by a finger from the top of what scrolls. `snapPoints={[0.65, "full"]}` gives it heights to stop at, `snap` and `onSnapChange` hold the one it is at, `dragFrom="handle"` leaves the rest to its content, and `onBack` puts a way back at the start of its bar. **Breaking:** `title` on `DrawerContent` was an HTML attribute, a tooltip; it now names the drawer and shows in it. A drawer that uses none of these looks and works as before.
- e16ae6f: Add the optional `@wx-dev/ui/css/folio.css` and `@wx-dev/ui/css/folio.min.css` sheets for reading lists and media libraries. Load one after the base stylesheet. No change to the default bundle or component API.
- e16ae6f: New: `FeedCard`, one entry of a feed as a row, a tile or in full, with a text that folds, pictures whose place is kept, and swipes. `CommentThread`, comments nested to any depth, of which only those near the view are on the page. `HeroCard`, the large card a page opens with.
  
  VirtualList: the columns of a masonry wall start level again near the top, and `scrollToKey` takes `align` and `focus`.
- e16ae6f: New `IconTile`: an icon on a small ground of its color, the sign of a service or of a group of settings.
- e16ae6f: New `Image`: a picture in a frame that keeps its size while the picture is on its way, once it is there, and when it never comes. `ratio` sets the frame, and `fit="auto"` fills it with a picture of nearly the same shape and shows any other whole. `fallbackText` writes a name in the place of a missing picture, on a color of its own with `fallbackTone="name"`; `onRetry` lets the reader ask for a picture again. `badge`, `progress`, `scrim`, `fade` and children lie on the picture, cut to its corners. A picture that was shown before is there with the first frame when it comes back. `soft` puts it out of focus, as a ground for words, and `ground="white"` is what goods taken on white rest on.
- e16ae6f: `variant="bare"` on `Input` and `Textarea` has no frame and no ground, for the one field of a panel that is all about it, such as a search or a text to translate.
- e16ae6f: `Stack` and `Grid` take `paddingInline` and `paddingBlock`: a step of the spacing scale for both sides, or two for the start and the end (`paddingInline={[5, 2.5]}`; in Elements `padding-inline="5 2.5"`).
- e16ae6f: New `List`, `ListGroup` and `ListItem`: rows whose ends line up, a few settings under one name, and what a card holds (`variant="bare"`), or a picture with its words on it (`variant="cover"`, with `density="dense"` a low one). `status` draws a dot that says how the thing itself is, `expanded` whether what a row opens is open, and `unlined` leaves out the line over a row. A link to another site opens in a new tab (`external`). A press anywhere on an item is a press on its title, a link (`href`) or a button (`onSelect`), and the controls in its slots keep their own. A finger moves an item aside to do one of two things (`swipeStart`, `swipeEnd`); a scroll or a long press never does.
- e16ae6f: `createTheme({ depth: "lit" })` lights a page by one lamp: a raised surface is brighter on the side that faces it, what floats is glass, and buttons, fields and tabs are capsules. Load `@wx-dev/ui/css/lit.css` (or `lit.min.css`) after the main stylesheet for it. Nothing changes without them.
- e16ae6f: React `LocalTheme` scopes light or dark colors to a region and its portals. Choose a paper, sepia, grey or black surface, then adjust brightness and warmth without changing the page.
- e16ae6f: New: `PagedText`, a long text to read as pages, spreads or one scroll, that keeps the reader's place through every change of its letters, with marks, search hits and a spoken sentence drawn over the words. `ReaderProgress`, the line at its foot.
  
  Shelf has `current`, for the contents of a book, and `scrollToKey` takes `align: "center"`.
- e16ae6f: `Menu` opens on what it belongs to. `MenuContextTrigger` wraps a card or a row, and a right click, a long press, the context menu key or Shift+F10 on it opens the menu there. `MenuContent narrow="sheet"` is a sheet on the bottom edge of a phone, with `title` at the top, that a finger can pull down. Items take an `icon`, a `description` and `color="destructive"`; `dim` is for what is not possible for now but can still be chosen, and `closeOnSelect={false}` keeps the menu open. A menu that uses none of these looks and works as before.
- e16ae6f: Menu takes its items as data: `actions` with icons, help lines, groups, a mark on the one chosen, links, next steps in the same menu and the reason one cannot be chosen; `onAction` says which.
  
  Drawer: `wide` has it stand at a side or in the middle, as a dialog, on a wide window (`wideFrom`), keeping its fields, focus and scroll through a resize; DrawerContent has a `size`, and a `step` for several steps in one drawer. A sheet goes smoothly to a new height.
  
  New: `Collapse` opens a part of the page in its place.
  
  ListItem has `checked` and `onCheckedChange` (the item is a switch), `value` and `chevron`; ListGroup a `description`. ScrollArea with `axis="x"` sets its items side by side itself with `gap` and `itemWidth`: the arrow keys go from one to the next.
  
  Menu `moreAfter` folds a long list of `actions`. Drawer: `wide="anchor"` stands by its trigger; Escape and the phone's way back go one step back first (`backOnDismiss`); `dirty` and `onDismissBlocked` keep what was typed. Collapse `maxAnimated`. ListItem `options`, `choice` and `onChoiceChange` for one of several; `arrived` on ListItem and ListGroup scrolls to what a reader came for and marks it.
  
  Menu `actions`: a next step read once it is open, `closeOnSelect`, `step` and `onStepChange`, a mark on links that leave the site; MenuContent `wholeTitle`, and a greatest height beside its trigger. Drawer: `anchor`, `anchorSide` and `anchorAlign`; DrawerContent `size="xs"`, `titleLines` and `discard`. ScrollArea lanes: `insetBlock`, and with both `itemWidth` and `itemHeight` items out of sight are left undrawn at a steady height. Collapse `discard`. ListItem sets very short `options` side by side on a phone too.
- e16ae6f: New: `MediaViewer`, pictures as large as the window, to zoom, turn and pull away, as single pages, spreads or a strip. `PosterCard`, an upright cover, drawn from its title where there is no picture, and `Shelf`, a wall of them in sections that fold.
  
  FeedCard: a dense `row`, `mediaWidth`, `flushMedia`, `titleRoom`, `headingLevel` and `plain`; a fifth of the picture shows through its `cover`. CommentThread: `firstReply`, `branches`, `onAuthor` and a `byline` slot, the words under face and name in a narrow place, and in React only changed comments are drawn again. HeroCard: `logo` and `end` slots, `leadingWidth`, and a cover beside the words in a narrow `md` card. VirtualList: `isWide`, a row across all lanes.
- e16ae6f: MediaBar, Lyrics and a Slider with a `rate` take `trackKey`: something else plays, and the clock alone is set anew. MediaBar says its time in your words (`formatValueText`), Slider has `formatHint` for the value under a pointer. Lyrics has `resume()` on its handle. PosterCard: `read` for a fainter title, `lift` for a cover that rises under a pointer.
- e16ae6f: MediaBar has `middle`, `aside` and `coverSize` for a computer; its line ends before its buttons and says its time as minutes and seconds. Lyrics: `foundLine` and `onEyeLineChange`. Sparkline: `markLowest`, `targetSnap`, `targetLabel`, `floor` and `bare`. ScrollArea lanes take `align`.
- e16ae6f: New: `MediaBar` (what plays, in one bar, that a finger swipes to the next), `Lyrics` (the line that is sung kept in place, word by word, a press to go there), `PlayingMark` and `Sparkline` (one series over time, its points read by a press or the keys, with a target that can be moved). What plays goes on by itself from `position` and `rate`: nothing renders meanwhile.
  
  List has `onReorder`, and ListItem a `handle` for it: a reader changes the order with a finger, a mouse or the arrow keys.
- e16ae6f: New `Prose`: an article written as plain HTML, with its paragraphs, headings, lists, quotes, links, pictures, tables and code set as one. `size` is a step, or the number of pixels a reader picked; `measure` is the widest a line may be; `indent` sets it as Chinese books are. `mark` colors words of it, such as the sentence being read aloud, with no element around them, and `onPhrase` tells which sentence was pressed. What the `selection` slot holds stands beside the words a reader selects. **Breaking:** the `wui-prose` class is now this component's, and still sets plain HTML on an element of your own, but looks different: its headings and spacing are new, `h2` has no line under it, links keep the color of the text, and its words are a step larger, unless `wui-prose--base` is beside it.
- e16ae6f: Add three React compositions: FilterBar for controlled filters, LoadState for loading, empty and recoverable states, and MediaItem for rows and tiles with a reserved image and progress.
  
  In Folio, keep editable text at least 16px on coarse pointers without switching field sizes.
- e16ae6f: PagedText's `onPlaceChange` says why (`hand`, `auto`, `voice`, `goTo`, `layout`). New: `onPress` with the place of what was pressed, `line`, titles as blocks, titles of marks, `fontFamily` as `sans` or `serif`, and pictures that tell their own shape. ReaderProgress has `step` and `onPull`.
- e16ae6f: PagedText as a scroll reads its chapter at `line`. `layout` can change while it is mounted. `onPress` and `onMiddle` say where and with what was pressed; Elements also sends `onMiddle` as the event `middle-press`.
- e16ae6f: Layout follows the room a component stands in: `at` on Grid, GridItem, Stack and StackItem, `data-wui-room`, and `data-wui-show-from` / `data-wui-show-until`. The content of the shell, its panes, dialogs and drawers are rooms.
  
  New: `Shift` in the motion entry (`<wui-motion-shift>` in elements) has the children of one element glide to where an update moves them; `VirtualList` says when its end is near (`onReachEnd`); Card `padding="none"`; Text and Heading `wrap` and `align`; and `scrollViewportOf`, `appShellPart`, `appShellParts`, `imagePart` and `sheetDrag` find what used to take a class name.
- e16ae6f: New `ScrollArea`: a part of the page that scrolls by itself, up and down or along the line. It remembers which item its reader was at, under a name (`restoreKey`) or for its owner to keep (`anchor`, `onAnchor`), and what changes size above that does not move it. `follow` keeps a line in view as the next one is sung or read, until the reader scrolls. `onReachEnd` says when to add more, and `pull` lets a finger ask for what is new or take the area away. `controls`, `snap` and `fade` are for a strip of pictures (`fadeSize` says how far in it fades); `gutter` keeps the room of the scroll bar; `inset` leaves the scroll bar at the edge.
- e16ae6f: `at` also sets the `size` of a Button and a Heading, and the `size` and `gap` of a FilterBar. A StackItem's `basis` takes any CSS size. Text has `strike`; Text and ListItem have `padding`.
  
  Input, SearchInput and Textarea report Enter (`onEnter`; Ctrl or ⌘ and Enter in a Textarea) and Escape (`onEscape`) with what they hold. CommandPalette has `loop`, and `autoFocus` for an `embedded` one; a held Enter no longer runs a command again.
  
  The year choice of a calendar stays short for any `min` and `max`: every year near the one on show, every tenth and hundredth farther away. SearchInput takes Input's props in Vue's and Svelte's types too.
- e16ae6f: `Slider variant="line"` is a thin line, for where a song or a video is and for a volume. It takes only its own height in the layout, and is pressed and dragged in the room around it. `buffered` draws how much has arrived, `marks` cut it where its chapters begin and name them, `handle` says when the dot shows, `lineWidth` and `handleSize` how large the line and the dot are, and the `hint` slot shows something above the pointer. With `rate` it moves by itself, so a player gives `value` only as it starts, stops or jumps. `readOnly` shows a value of any slider without letting it be moved.
- e16ae6f: `Slider variant="line"` takes `mediaTime`, a function that writes a time. The line then lies over the lower edge of a picture or a video, and shows where it is while it is pointed at, dragged or has the keyboard's focus. It takes no room outside the picture, and shortens its times where the picture is narrow.
- e16ae6f: `Slider origin` is the value that the fill of a single handle begins at, such as 0 on a scale from -10 to 10.
- e16ae6f: `Slider` takes `onValueCommit` (Vue `@value-commit`, Elements `valueCommit`), which reports the value a move ended on: once as the pointer lets go, and after a key, when it is not the value the move began with. A press that was canceled is not reported. Use it for what is costly to follow, such as seeking a video or saving. With it, a dragged thumb follows the pointer on its own, even while you hold the value. A pointer that moves between two steps no longer reports the same value again through `onValueChange`, nor does a dragged `Splitter` the same sizes. Keys still report every press.
- e16ae6f: PagedText goes on by itself with `pace` (signs a minute) or `speed` (pixels a second), a strip of MediaViewer with `stripSpeed`: moved by the compositor, waiting while the reader touches it, selects words or has a menu open, and for `paused`.
  
  PosterCard has slots for `stills`, `controls`, `aside` and the lines below its title, and takes `titleRoom` and `showAction`.
- e16ae6f: Svelte `Presence` takes a `child` snippet that renders your own element in place of the wrapper `div`: `{#snippet child({ props })}<li {...props}>…</li>{/snippet}`. The element can then take part in a grid, flex or list layout directly. Content passed as children still renders inside a `div`, as before.
- e16ae6f: `Tabs` and `ToggleGroup` take `variant="plain"`: no tray, the selected tab darker and bolder with its panel right under it, a pressed toggle on a light tint. `TabsList overflow="scroll"` keeps its tabs in one row that scrolls sideways, fades where there is more, and brings the selected tab into view. `Tabs detached` is for tabs whose content is elsewhere on the page: they name no panel. `ToggleGroup deselectable={false}` keeps the last pressed item pressed, and `fullWidth` lets the buttons share all of the width. A toggle that looks lower than the target now takes a press over the whole target.
- e16ae6f: `Text` and `Heading` take `lines`, the most lines they show before an ellipsis; a screen reader still reads all of it. `Heading` takes `size`, for a heading that should look like another level than the one it is, or larger than any (`"display"`). `Text` takes `leading`, `numeric` (figures of one width), `focus` (for lines that take turns, such as a song's lyrics), the sizes `2xl` and `4xl`, and `color="warning"`.
- e16ae6f: `themeToCss` takes a name as its third argument and then applies the theme to the elements with `data-wui-theme="<name>"` instead of the whole page: `themeToCss(theme, undefined, "parent")`. The region follows the page into dark mode, and reduced motion, compact density and increased contrast still reach it.
- e16ae6f: **Breaking:** DatePicker's and Calendar's `onRangeChange` is given a `CalendarRange`: with `openEnded`, and when a span is cleared, an end is `null`.
  
  New: `TimePicker`, a time of day as `HH:mm`, typed into a field or chosen from a list of hours and one of minutes (`min`, `max`, `step`, `clearable`, `readOnly`, `required`).
  
  DatePicker and Calendar: `granularity="month"` chooses a month; `openEnded` lets a span have one end only; the year choice goes from `min` to `max`. DatePicker also has `readOnly`, marks typed text that is no date as invalid, reads numbers in the order of its locale, takes two dates with a dash between them for a span, clears when its field is emptied, and its clear button is 44px. A press on a FieldLabel now goes to a composite control such as a date picker's button.
  
  CommandPalette: `query`, `defaultQuery` and `onQueryChange`; `embedded` in a dialog that is open; `hotkey` (`"none"` for none); `numbered` for Alt+1 to Alt+9; `showStatus`; `closable`; and an item's `disabledReason`, shown and read out.
  
  Card `padding` takes steps of the spacing scale; DialogContent, TabsTrigger, TabsContent, AppBar and Container take `padding="none"`; Button and BreadcrumbItem take `lines={1}`; Prose, and the labels of Checkbox, Switch and RadioGroupItem, take `wrap`. `wrap` on Text, Heading and Prose is what `wui-break-words` and `wui-pre-wrap` were written for: neither class has had a rule.
  
  Every room says what lies over its end (a dock, a player, a safe area) in the public token `--wui-room-end`; `data-wui-room-end` on an element keeps that much clear.
- e16ae6f: MediaViewer: a blur of the picture can be its ground (`ambient`, `ground`), its bars are held by `chrome`, go by themselves with `chromeDelay` and can be drawn by you (`top`, `bottom`, `count`, `thumb`), and `framed` stands the picture between them. `defaultPlace` and `onPlaceChange` keep the picture, its part and the share of a long one. `apart` has a picture stand alone in a spread. A strip takes `stripGap`.
- e16ae6f: MediaViewer: `panes` has a page read in halves or quarters, `pages` opens a grid of all pictures (`overview`), a strip widens under two fingers, a double tap and the wheel with Ctrl (`scale`), and `stripStep` turns it by half a screen.
  
  FeedCard takes `padding` and stands without a title, and one button stays on the line of the facts in a narrow card. CommentThread has `hideNext`. A large HeroCard fits a low window.
- e16ae6f: MediaViewer: `quickTap`, `onLargeChange`, `stripStart` and `stripEnd`.
- e16ae6f: `genui/compile-cli.js` takes globs, `{dir}`, `{name}` and `{Name}` in its patterns, and blocks shared by every view; a block named nowhere is another view or a file of its name. In a view, a FilterBar has `press` (the chosen one pressed again) and a StackItem or GridItem takes `asChild`, so that a Card fills its cell.
- e16ae6f: **Breaking:** the Composer's React code carries no `style` any more: what a node's layout says is written as props of the components around it, and an export that would need one no component has (`maxWidth` on a Button) is refused with the node's name.
  
  Views say more: `at` may read data, a `StackItem`'s `basis` in `at` takes any CSS size, a node takes `data-*`, `aria-*`, `role`, `title` and other attributes of the page, `props.ref` names one of the host's `refs`, Stack and Grid take `as: "span"`, and a `Block` takes slots and `shift`. The AI components compile.
  
  `compileView` has a `target`: Vue, Svelte and WeiUI Elements beside React. `@wx-dev/ui/genui/dom` draws a view compiled for Elements. `PresenceGroup` is in `@wx-dev/ui/vue/motion` and `@wx-dev/ui/svelte/motion`.
  
  The MCP design tools read, edit, check and compile views (`export_design` with `target: "view"`).
- e16ae6f: Views: an application writes its own screens as design documents. `@wx-dev/ui/genui/compile` (and `node <package>/genui/compile-cli.js <config.json> [--check]`) prints one as a typed React component; `GenView` from `@wx-dev/ui/genui/react/view` draws the same at run time from the application's own data. `@wx-dev/ui/genui/host` has the catalog of a view, `@wx-dev/ui/genui/ops` the pure functions a compiled view uses.
  
  Document format 1.2: `at` (props by the size of the room), `show` and, in a catalog with `motion: true`, `motion`. `PresenceGroup` in `@wx-dev/ui/react/motion` lets children that come and go by being rendered play on their way out.
- e16ae6f: New `VirtualList`: hundreds or thousands of rows in a `ScrollArea`, of which only those near the view are on the page. Rows are as tall as they need to be, in one lane or in as many as fit (`minLaneWidth`), each new one in the shortest, and none changes its lane while it is read; rows that are all as tall as each other stand in their order, so that one that goes leaves no gap. They stand right in the first frame. A picture that comes late above the view moves nothing the reader looks at. A row that `isHeading` picks out stays at the top of the view. The arrow keys, Page Up, Page Down, Home and End go from row to row, the row with the focus stays on the page, and `scrollToKey` shows any of them.

### Patch Changes

- e16ae6f: Phone navigation and action bars grow with larger text. Labels stay on one line, icons stop growing at 28px, and the page, player and notices keep clear of the enlarged bar.
- e16ae6f: `AppShellDock` now makes room for two lines of text and playback controls at larger browser font sizes. The page and its panes reserve the same space so the last item stays within reach.
- e16ae6f: An `Avatar` beside a long text keeps its size.
- e16ae6f: Button's `color` works with every `variant`: `success` and `warning` now change the button, and `destructive` colors `ghost`, `soft` and `link` too. In plain HTML the classes are `wui-button--success` and `wui-button--warning`. The colors are three custom properties on the button: `--wui-button-accent`, `--wui-button-accent-foreground` and `--wui-button-accent-text`.
- e16ae6f: Chart series finish drawing in 0.4 seconds as they appear and as their data changes. Lines, areas, pies and radars took 1.5 seconds. The fifth series of the default palette now has a color: it named a token that does not exist.
- e16ae6f: The box of a `Checkbox` without a label stands in the middle of its target.
- e16ae6f: Every result of the command palette can be reached above a phone's on-screen keyboard: the list shrinks to the room that is left and scrolls, and on a narrow screen the palette starts at the top. The list also scrolls in browsers without `overflow-block`. Commands out of view are not drawn until they are scrolled to, and each one says its place in the whole list (`aria-posinset`, `aria-setsize`).
- e16ae6f: While an input method is composing (Chinese, Japanese, Korean), its Enter, Escape and arrow keys no longer run a command, choose an option, commit a date, a color or a page number, or close the dialog or popup around the field. In an `InputNumber`, its arrows, Home, End, Page Up and Page Down no longer change the number.
- e16ae6f: Styles that named a missing token now use the right one. The dots of `danger` and `info` timeline items, a step in error, the badge of `BottomNav`, a failed `ToolCall`, a failed task in `TaskList`, a critical `UsageMeter` and a destructive `Confirmation` show their color, `ResponseError` has its border, the line between two steps of a `Stepper` animates, and the `DataTable` expander, large `Pagination` buttons and the `Sidebar` trigger's icon have their size.
- e16ae6f: `createTheme({ brand, oled: true })` gives dark mode a pure black canvas without ambient gradients. In dark mode, `AppShellPane kind="read" data-empty-surface="canvas"` lets an empty reading pane beside a list match the page background.
  
  On an interactive `Slider variant="line"` without `mediaTime`, `data-hit-area="above"` shifts the touch target and hint upward while the track stays in place. A `ScrollArea axis="x" snap="center"` with full-width pages now settles on the nearest page if a swipe stops between pages.
- e16ae6f: A dark `Card` with a `tint` is lit in that color from its corner, and does not lift under the pointer. The tint had no effect on a dark card before.
- e16ae6f: A `Dialog` leaves sooner than it comes, and its backdrop with it: in over `--wui-motion-duration-base`, out over `--wui-motion-duration-fast`.
- e16ae6f: `Field` now lists each ID only once in `aria-describedby`, keeping the caller's IDs first even when `FieldControl` wraps a field-aware control such as `Textarea`.
- e16ae6f: A finger can swipe a drawer away from anywhere in it, a navigation drawer that holds a `Sidebar` included. The swipe used to end at once unless it began on the drawer's own background, and so did a swipe on a toast's words. A drawer now leaves alone what is not a swipe towards its edge: a slider, a divider, a color area or the edge of a React `DataTable` column dragged inside it, a drag that begins in a field, text selected with the mouse, and a scroll. Long content put straight into a left or right drawer scrolls under a finger. A `Sidebar` in a drawer fills its width, without an edge or a shadow of its own.
- e16ae6f: Typing in an `Editor` code block highlights only the block that changed, and no longer detects its language again on every key: a block without one keeps the language it was taken for until its length changes by a fifth. A controlled `Editor` serializes its document once per change instead of twice.
- e16ae6f: In Elements, a `wui-field` that is taken off the page, or gets another `name`, leaves the check of its `wui-form`. The form went on checking it under the old name, so a field with a check of its own could keep the form from being sent.
- e16ae6f: Two corrections to the custom elements. A length written as a plain number in an attribute (`<wui-skeleton width="200">`) is that many pixels, as in the other runtimes. `align` on `<wui-menu>`, `<wui-popover>` and `<wui-tooltip>` places the panel and no longer moves the text inside the element to that side, which browsers do for an attribute of that name.
- e16ae6f: `EmptyState` breaks its title and its description into lines of about the same length, so that no word stands alone on the last one.
- e16ae6f: Escape closes the overlay on top also when focus is on nothing, as after what had it left the page.
- e16ae6f: A design whose saved value is no longer among the host's `choices` opens again in `@wx-dev/ui/genui/exchange` (Preview). That field shows its default, and a `reset-choice` issue names the node, the field and the allowed values. The saved file keeps its value until a new one is chosen. Composer and the MCP tool `read_design` report the same issue for a projection file that holds such a value.
- e16ae6f: The drop zone of `FileUpload` tells its `hint` to a screen reader as well.
- e16ae6f: `FileUpload` takes the same file twice in a row, such as one that was removed or refused before. Browsers report no choice of a file their input already holds.
- e16ae6f: A PagedText or a MediaViewer has the height of its place in a part of an AppShell, a Dialog of `size="screen"` and a Drawer, through any number of Stacks and Grids, as a ScrollArea has. PagedText keeps clear of the bars that lie over its ends.
- e16ae6f: In Folio, give standalone checkboxes and radio buttons a full 44px square hit area without enlarging the glyph or changing rows wrapped in a label.
- e16ae6f: Use the neutral raised surface behind uncropped covers in dark Folio themes.
- e16ae6f: In Folio, give an input with a clear button or other adornments one continuous field surface.
- e16ae6f: In the optional Folio stylesheet, reserve space for standalone link buttons without stretching sentences, keep the main toolbar clear of the scrolling fade, and give uncropped covers a muted ground in dark mode.
- e16ae6f: Image accepts a `placeholder` in every runtime: a colour or a tiny picture's `data:` URL. The tiny picture fills the frame out of focus until the full picture is decoded. With reduced motion the swap is immediate.
- e16ae6f: A required `Input` is no longer drawn in red as the page opens. What the browser finds wrong with a field shows once it was used, or its form was sent (`:user-invalid`); `invalid` shows at once, as before.
- e16ae6f: The layout rules of Stack and Grid are plain selector lists, which a browser finds by class name instead of trying about 240 rules on every element of the page. Their look, classes and attributes are the same.
- e16ae6f: `@wx-dev/ui/tokens` loads one fewer JavaScript module without changing the generated tokens or theme output.
- e16ae6f: A `Button` with `variant="link"` has no clear border at its sides any more, so its words begin and end where the text around it does.
- e16ae6f: The option the arrow keys highlight scrolls into view in `Select`, `Combobox`, `AutoComplete`, `MultiSelect`, `CommandPalette`, `Transfer` and `PromptTrigger`. Only the list scrolls, never the page. `Select` opens at its chosen option, already highlighted. The search field of a `MultiSelect` stays at the top while its options scroll. Moving the pointer within one option no longer renders the list again, and the command palette draws its list once as it opens instead of twice.
- e16ae6f: `createTheme({ depth: "matte" })`: tabs of words alone keep room that grows with their letters, mark the chosen one with a short underline, and keep the width of their words as it changes. A switch that is off has a thumb that stands out from its track, and every switch is pressed in an area of at least 44 by 44 pixels.
- e16ae6f: React and Vue: menu items, `SpeedDial` actions, `ToggleGroup` items, `Splitter` panels and `Stepper` steps written inside a fragment (`<>`, a `v-for`) no longer share a key with those next to them, so the warnings about duplicate keys are gone. The headless React `Menu` numbers the items inside a fragment too, so the arrow keys reach every one of them.
- e16ae6f: `MenuSeparator` draws its line. It had no style of its own, and showed only where its consumer gave it one.
- e16ae6f: In React, a `TabsTrigger` inside `MenuContextTrigger asChild` keeps its tab identity, state and panel association, so arrow keys, Home and End can reach it. An untitled context menu is labelled by the actual trigger that opened it.
- e16ae6f: The text in a menu starts at the menu's own edge, however the text around its trigger is aligned.
- e16ae6f: React `MessageList` and `Message` no longer make every message render again when a key is typed beside the list, text streams into the last message or the reader scrolls away from the end. Messages whose elements your code keeps between renders (`useMemo`) now render again only when the list's length, its Tab stop or the provider's configuration changes. In the headless `MessageList` such messages also tell a screen reader the list's new length; they used to keep the old one.
- e16ae6f: On a touch screen, the tap on a modal's backdrop that closes it no longer presses what lies behind it as well. Zooming in with two fingers no longer squeezes a dialog, a bottom drawer or the command palette as if the on-screen keyboard had opened.
- e16ae6f: A popover, menu or tooltip too tall for the room beside its anchor keeps its padding from the window's edge in browsers with CSS anchor positioning, too, where it touched the edge.
- e16ae6f: What a swipe, a long press or a drag opens shows no focus ring on its first control, as what a click opens never did. Opened from the keyboard it shows one.
- e16ae6f: A dialog dims the page behind it once and no longer blurs it, as a drawer and the command palette do. A `DialogOverlay` next to a modal `DialogContent` used to dim the page a second time; it now shows only where the browser has no top layer. To restyle the scrim, use `::backdrop` on a class of your own (`.my-dialog::backdrop`). The drawer, the command palette, the toast, the date popup and the color picker drop a blur that their opaque background hid. If your theme makes `--wui-surface-overlay` translucent, add the blur in your own CSS.
- e16ae6f: Popover, Menu, Dialog and Tooltip content fades out as it closes in every runtime, instead of leaving within one frame. It is inert meanwhile, and goes at once where nothing is played (motion off, a hidden page).
- e16ae6f: New utility classes: `wui-p-1`, `wui-p-3` and `wui-p-5`, the padding steps that were missing, and `wui-truncate`, which keeps the text of a `Text`, `Heading`, `Link` or `Button` on one line and ends it with an ellipsis where it does not fit, also in a `Stack` or a `StackItem` inside another `Stack`. In Elements it goes on `<wui-text>` or `<wui-heading>`. The CSS page of the documentation lists every utility class.
- e16ae6f: `Prose` accepts `fontFamily` (sans, serif, mono or display) and `leading` (tight, snug, normal, relaxed or loose). Without these options its typography stays the same. Serif uses `--wui-font-family-serif` or installed system fonts, including Chinese Song faces.
- e16ae6f: React's `SelectTrigger` and `SelectItem` have the Select's look without `className="wui-select__trigger"` and `className="wui-select__item"`, as `SelectContent` already did. The class names can stay. A trigger that had no class is now as wide as its container; its arrow is still yours to add.
- e16ae6f: The registry record of a component (`/registry/<Name>.json`) lists every React prop. Before, it left out the ones with the same type in Core, almost half of them. The MCP server's `get_component`, the CLI's offline docs and `llms-full.txt` now list the props React takes. **Breaking:** options that a runtime fills in itself, such as `scheduler`, `announcer` and `strings`, are gone, and so are `items` of `MultiSelect` and `panels` of `Splitter`, which were marked required.
- e16ae6f: `SearchInput` shows one clear button. Chrome, Edge and Safari put their own beside it once something was typed.
- e16ae6f: Putting an element on the page, or taking one off, no longer has the browser work out the style of everything beside it. `Prose`, `StreamingText`, `Card variant="flat"`, `List` and the fallbacks of `Drawer` and `Dialog` say what they space, and what they lay out, by classes in place of selectors that match any element. The built stylesheets hold a selector for each element that a list names (`:where(h1, h2)`), so that a browser finds the rules of an element by its name instead of trying them on all: scrolling through a long list takes about a third less style work. And a page around an `AppShell` is not looked through for an `AppBar`, a `BottomNav` or a `Toaster` any more. In `Prose`, text right after a heading now stands apart from it even when it is in no paragraph.
- e16ae6f: A `Skeleton` is a tint of the text's color, so that it can be seen on a card and on a tinted page alike.
- e16ae6f: StreamingText: the lists in an answer have their dots and numbers.
- e16ae6f: In Svelte, a `DialogClose`, `DrawerClose` or `PopoverClose` given its button as a `child` snippet is named by what that button says, not "Close".
- e16ae6f: Under reduced motion a `Drawer`, a full-screen `Dialog` and the player of an `AppShell` go with the finger that drags them, as everything a hand moves does. Let go, they are at once where they end up.
- e16ae6f: A toast's timer stands still while the page is hidden (another tab, a locked phone), as it does under the pointer, so an Undo is still there when you come back. A toast now slides in from the edge its `Toaster` stands at: the nearer side, mirrored in right-to-left pages, or the top or bottom for the two centered positions. It used to come from the right everywhere. The two centered positions are centered in right-to-left pages as well.
- e16ae6f: While a modal dialog, drawer or command palette is open, toasts show above its backdrop: their buttons can be pressed and screen readers read them. They used to lie behind it, dimmed and out of reach, and pressing one closed the dialog. What components announce through the page's own live regions is read there too. **Breaking:** once on the page, a `Toaster` therefore shows at the end of the body, or in the modal on top, not where it is written. A theme, density or direction set on an element around it no longer reaches the toasts; set it on the root element, or on the `Toaster` itself. In Elements, what the toasts dispatch reaches `document`, no longer `<wui-toaster>`. A second `Toaster` inside a dialog, as a workaround, can go. Where the browser has no top layer, or `data-wui-overlay="fallback"` keeps overlays off it, nothing moves.
- e16ae6f: `TreeView` no longer walks the whole tree for each row it renders.
- e16ae6f: A strip of MediaViewer with `preload={0}` asks for a picture only once it is in view.
- e16ae6f: The rail of a MediaViewer is scrolled by a finger or the wheel through all pictures, and `framed` keeps as much room as its bars take.
- e16ae6f: An operation on a view written with a key it needs missing or one it does not have is refused with a complete example. The MCP `edit_design` says what an edit of a view changed, moves a node with `child`, and `describe_design` has an example of each operation. The Composer lists changes of `when`, `each`, `bind`, `on`, `loading`, `error` and `live`.
  
  A compiled view tests a condition again inside a function that reads the value it is about, as TypeScript asks.
- e16ae6f: In a view, a slot whose nodes are all absent (each on a condition, or a list with no items) is given nothing, so the component keeps no place for it.
- e16ae6f: Vue `Presence` ignores template comments next to its element. A comment in the slot no longer throws in development builds.
- e16ae6f: List `choices` and `packageVersion` among the host policy fields in the workflow catalog that the registry, CLI and MCP server return.

## 0.6.0 to 0.10.11

Private builds, never published: their changes are part of the next version.

## 0.5.4

### Patch Changes

- 4a9542b: Use the React prop declarations to distinguish optional callbacks from required controller options. Keep example imports in component descriptions and supply React examples for all 93 registry entries, including the 18 Preview AI components.
  
  Component filters now include Form and SearchInput under form, AI components under ai, and related providers and layout items in their respective groups. Component APIs and saved designs are unchanged.

## 0.5.3

### Patch Changes

- 1470306: Complete the summaries and documentation links for all 93 components. MCP search results and offline CLI component pages link directly to each component’s guide, including the 18 Preview AI components.
  
  Registry index entries and MCP search results now include an optional `docs` path. The existing `url` still points to the component’s JSON record. Older indexes without `docs` remain supported.

## 0.5.2

### Patch Changes

- 4ea8938: Show the selected runtime’s Preview AI imports in the agent kit. Limit Form documentation to its own section so the CLI and MCP omit keyboard and role guidance for neighboring controls.

## 0.5.1

### Patch Changes

- 5b35e18: Keep a view interactive when a focus callback reopens it during an exit. In Web Components, release an explicit motion target when it leaves the host and resume tracking it if it returns.

## 0.5.0

### Minor Changes

- df3ca2a: Review a selection of host edits with `reviewSelection` from `@wx-dev/ui/genui/exchange` (Preview). Composer and MCP now use the same ordered replay and report the net changes to each field. The exchange v1 file format and host save permissions are unchanged.

## 0.4.0

### Minor Changes

- 475ada4: Review a public projection with `read_design` and propose changes with `edit_design`. Composer shows permitted choices and lets people review individual edits. Upgrade projection readers before enabling `choices` in `@wx-dev/ui/genui/exchange` and bump the host catalog revision. Older readers reject this field. The host retains authority to save. Usage checks now avoid looking up unlisted application and icon names in the online registry.

## 0.3.0

### Minor Changes

- 0eccdf2: Preview interruptible motion for React, Vue, Svelte and Custom Elements. Use the new GenUI file exchange entry to share a restricted projection with Composer, review selected changes and apply them against the host's current revision. Look up the workflow catalog in the registry, CLI and MCP server.

## 0.2.0

The first version of this entry also listed features that were already in 0.1.0. They are now listed under 0.1.0. In `@wx-dev/ui` itself, 0.2.0 changes one stylesheet, the menu's. The other changes are in `@wx-dev/ui-cli` and `@wx-dev/ui-mcp`.

### Minor Changes

- `@wx-dev/ui-cli`: `weiui context --file` reviews one local UI file offline with matching packages. The report lists warning codes and unresolved locations separately and gives the file's SHA-256 digest.

### Patch Changes

- `@wx-dev/ui`: Keep menu edges and click targets aligned with the trigger throughout the opening and closing fade.
- `@wx-dev/ui-cli` and `@wx-dev/ui-mcp`: WUI008 no longer reports WeiUI's own utilities, such as `wui-text-2xl`, as Tailwind classes. When a JSX child component may render the Dialog or Drawer title, the usage check reports the name as unresolved. WUI005 stays for names that are missing for certain.
- `@wx-dev/ui-cli` and `@wx-dev/ui-mcp`: The MCP server and the generated agent skill report the UI package version. The package READMEs link to the release record and framework matrix.

## 0.1.0

### Minor Changes

- First release under the new name: WeiUI ships as the one package `@wx-dev/ui`, every runtime and layer a subpath of it (`/react`, `/react/headless`, `/react/ai`, `/react/editor`, `/react/chart`, `/react/data-table`, `/vue`, `/svelte`, `/elements`, `/core`, `/css`, `/tokens`, `/icons`, `/a11y`). React, Vue and Svelte, and the editor's, charts' and data table's libraries, are optional peers: install only what you use. The command-line tool is `@wx-dev/ui-cli` (command `weiui`) and the MCP server `@wx-dev/ui-mcp`, released with the same version. Public names follow one rule set; `npx @wx-dev/ui-cli migrate src --package-names` previews changes to legacy imports and API names. Review the report before adding `--write`. See [migration notes](../../MIGRATION.md) for manual changes to controlled values, focus, keyboard behavior and native markup. The CSS entry includes a declaration for side-effect imports with TypeScript 6. See [the supported versions](../../VERSIONING.md) for the runtime and integration peer ranges.
- Introduce WeiUI's framework-neutral semantic Core, native React/Vue/Svelte/Elements runtimes, neutral icon data, runtime-aware Composer/MCP/CLI tooling, and migration from `@weiui/headless` to `@wx-dev/ui/react/headless`.
- Set visual defaults for a component tree. React, Vue and Svelte accept `defaults` on WeiUIProvider. Elements bind declarative defaults with `connectDefaults(root)`. Explicit component props win.
- Cancel outside interactions in Select, Combobox, MultiSelect, AutoComplete and DatePicker. React, Vue and Svelte expose `onInteractOutside` on the popup parts of Select and Combobox and on the root of the other three. Elements dispatch the cancelable `interact-outside` event.
- Opt in to a two-column settings grid inside wide cards with `data-layout="settings"`, a bottom sheet on narrow dialogs with `data-narrow="sheet"`, or a title bar drag area on desktop app bars with `data-window-controls`.
- Translate the built-in conversation labels in Elements with `connectAiStrings` from `@wx-dev/ui/elements/ai` and a locale pack.
- Check part positions with `partPlacement` from `@wx-dev/ui/core/spec` and duplicate parts within a root with `partIdentity` from `@wx-dev/ui/core`. The usage checker reports conflicting static dialog and tab parts. Direct Elements imports load only the Core modules they use.
- Read the project runtime and component import availability as JSON with `weiui context` from `@wx-dev/ui-cli`.
