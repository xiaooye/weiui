# Composer layout boundaries (LAY-06)

## Catalog and validation

- `PromptTrigger` is a preview registry component. It wraps `PromptInput` and consumes a list of trigger definitions with nested items and an optional filter function. The registry has popup and item parts, but no part for one trigger definition. GenUI's `notExposed` records this missing part explicitly. Composer excludes the component and reports the registry reason on document import at `nodes.<id>.component` (`unknown-component`).
- `StackItem` is represented by the child's `layout.width`, `layout.height` and `layout.align`. Independent flex grow, shrink and basis values and other native self-alignment values are outside the design schema.
- `GridItem` is represented by the child's `layout.width`, `layout.height`, `layout.align` and `layout.span` (1–12 columns or rows). Explicit grid lines, named areas and independent inline-axis self-alignment are outside the design schema.

The profiles are the source of the generated Composer exclusion table. Unknown registry components without an exclusion reason retain the ordinary validation hint. Invalid layouts, including a grid span outside a Grid, remain validation errors. Native runtime components retain their own APIs.

## One document, four exports

The following design was read by `readDocument`, serialized through `exportJson`, read back through `importJson`, and passed to `renderPlan` and each `exportCode` target. Version `1.1`.

```json
{
  "version": "1.1",
  "root": "root",
  "nodes": [
    {
      "id": "root",
      "component": "Stack",
      "props": { "direction": "row", "gap": 2 },
      "children": ["fill", "grid"]
    },
    {
      "id": "fill",
      "component": "Button",
      "children": "Fill",
      "layout": { "width": "fill", "align": "center" }
    },
    {
      "id": "grid",
      "component": "Grid",
      "props": { "columns": 3, "gap": 2 },
      "layout": { "width": "hug" },
      "children": ["cell"]
    },
    {
      "id": "cell",
      "component": "Text",
      "children": "Spanned",
      "layout": {
        "width": "fill",
        "height": "hug",
        "align": "end",
        "span": { "columns": 2, "rows": 3 }
      }
    }
  ]
}
```

The round trip retained node IDs, components, props and every layout value above. The plan uses GenUI's shared `layoutStyle`. Actual plan declarations and exported styles were:

| Node   | Result                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------- |
| `fill` | `flex: 1 1 0; min-inline-size: 0; align-self: center`                                                    |
| `grid` | `inline-size: fit-content; flex: none`                                                                   |
| `cell` | `justify-self: stretch; block-size: fit-content; align-self: end; grid-column: span 2; grid-row: span 3` |

React expresses these as camel-case style objects. Vue and Svelte use style attributes. Elements applies them to the actual `<button>` and `<p>` inside the `display: contents` hosts and to the Grid host itself. No `StackItem`, `GridItem` or `PromptTrigger` is emitted. This establishes the design and export mapping. Measured runtime layout is covered separately by LAY-01/LAY-02.

## Verification

- GenUI guarded `layout.test.ts` and `react-layout.test.tsx`: 2 files, 39 cases passed.
- Composer guarded `catalog.test.ts`, `node-layout.test.ts`, `layout.test.ts`, `issues.test.ts`, `export.test.ts` and `document.test.ts`: 6 files, 547 cases passed after catalog regeneration.
- Direct document inspection returned `unknown-component` with the profile-derived reason at `nodes.bad.component` for each of the three excluded names. The same design import and all four source exports succeeded. The inspection did not run a browser or consume the exported source in separate applications.
