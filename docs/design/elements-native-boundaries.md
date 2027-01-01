# Elements native markup boundaries

Elements upgrade author-owned light DOM in place. The component blueprints, the generated reference in [Elements README](../../packages/elements/README.md), and the markup helper define the supported structure. The runtime leaves authored nodes at their original positions. It can create control internals when they hold no authored content.

## Required native roots and containers

| Host                           | Write inside it                                                                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `wui-heading`                  | `<h2>Heading</h2>` (use the appropriate `h1`–`h6`).                                                                              |
| `wui-text`                     | `<p>Text</p>` (also `span` or `div`).                                                                                            |
| `wui-button`                   | `<button type="button">Save</button>`.                                                                                           |
| `wui-link`                     | `<a href="/">Home</a>`.                                                                                                          |
| `wui-label`                    | `<label for="email">Email</label>`.                                                                                              |
| `wui-kbd`, `wui-code`          | `<kbd>Ctrl</kbd>`, `<code>expression</code>`; block code uses `<pre><code>expression</code></pre>` with `inline="false"`.        |
| `wui-form`, `wui-prompt-input` | `<form>…</form>` when providing its content.                                                                                     |
| `wui-command-palette`          | `<dialog>…</dialog>` when providing its content.                                                                                 |
| `wui-source-card`              | `<a href="…">…</a>` for a linking card; the action branch takes a button.                                                        |
| `wui-breadcrumb`               | `<ol><li data-part="item"><a href="/">Home</a></li><li data-part="item" data-active>Current</li></ol>`.                          |
| Interactive `wui-chip`         | `<button type="button">Choice</button>` with the click listener on the host.                                                     |
| `wui-input`, `wui-textarea`    | `<input id="email" name="email">`, `<textarea id="bio" name="bio"></textarea>` for authored native controls and form attributes. |

An authored breadcrumb list receives `wui-breadcrumb__list` and its items remain in it. If authored items are written directly in the host, the existing runtime can produce an empty list beside them. WUI112 identifies the missing `ol`; the items stay where the author wrote them. The generated reference currently uses `span[data-part="separator"]` with `aria-hidden="true"` directly in the list. The examples above omit optional separators and retain the native ordered-list and list-item structure.

WUI112 also identifies a missing Heading/Text root and a native root or forwarded wrapper that the active render cannot make around existing authored content. Empty interactive controls that a blueprint can create remain supported. The diagnostic is a development-time check after rendering; it does not assert complete HTML validity or diagnose every missing optional part.

## Native attributes, icons, motion and spacing

- Input's native `id`, `name`, `autocomplete`, `placeholder`, and other browser/form attributes belong on the real `input`. Native attributes survive upgrading; its blueprint also forwards supported host attributes and manages its value. Use the named slot markers (`slot="prefix"`, `slot="suffix"`, etc.) for authored addon content.
- Chip accepts an authored `<span slot="icon" aria-hidden="true">…</span>`. The runtime matches it and adds `wui-chip__icon`; in the clickable branch the icon and label belong inside its native button.
- Accordion without a generated inner wrapper uses the CSS panel inset and immediate collapsed block-size/visibility fallback. The grid-track height animation requires the single inner content row (`wui-accordion__content-inner`), available when the blueprint makes that row. The CSS transitions apply under `prefers-reduced-motion: no-preference`.
- Stack and Grid are host-root visual elements. `gap`, `row-gap` and `column-gap` are public props with CSS token-based spacing; `gap="2"` uses `--wui-spacing-2`. `padding-inline` and `padding-block` take one step, or two for the start and the end (`padding-inline="5 2.5"`); the element writes them as its own inline style, so they apply once it is defined. StackItem and GridItem are separate host-root layout elements for child sizing and placement.

Source pointers: [native matching and rendering](../../packages/elements/src/runtime/render.ts), [visual roots](../../packages/elements/src/runtime/visual.ts), [layout CSS](../../packages/css/src/utilities/layout.css), [Accordion CSS](../../packages/css/src/elements/accordion.css).
