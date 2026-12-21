# @weiui/mcp

Part of [WeiUI](https://github.com/xiaooye/weiui).
Model Context Protocol server for [WeiUI](https://ui.wei-dev.com). Lets AI agents
(Claude Desktop, Cursor, Codex, Windsurf, Copilot, etc.) introspect the
component library at runtime — discover components, read their props, grab
canonical examples, and lint draft code before shipping it.

## Quick start

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`
(macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "weiui": {
      "command": "npx",
      "args": ["-y", "@weiui/mcp"]
    }
  }
}
```

Restart Claude Desktop. The fourteen tools below appear in the tool picker.

### CLI smoke test

```bash
npx @weiui/mcp
```

Prints a ready line to stderr and waits on stdio. Kill with Ctrl-C.

## Tools

| Tool                | Call it when                                                                   |
| ------------------- | ------------------------------------------------------------------------------ |
| `list_components`   | You need the names; filter by `category`, `runtime` or `stability`.            |
| `search_components` | You know the need, not the name.                                               |
| `get_component`     | Before using a component: import, parts, options, accessibility, example.      |
| `get_example`       | You want a canonical code sample for a component.                              |
| `check_usage`       | After writing code: one `code` string or several `files`; findings with fixes. |
| `get_diagnostic`    | A `WUI` code appeared (usage rule or development diagnostic): meaning and fix. |
| `get_migration`     | An old name or prop no longer type-checks: the current one.                    |
| `get_tokens`        | You need a color, spacing, radius or shadow: the `--wui-*` variable.           |
| `start_design`      | You begin a Composer design: blank, from a template, or from a Composer link.  |
| `describe_design`   | Before editing a design: its components, fields, commands and layout lengths.  |
| `read_design`       | You need a design, or one node of it, and the revision an edit must name.      |
| `edit_design`       | You change a design: a batch of commands, all or nothing, with what changed.   |
| `export_design`     | The design is ready: React, Vue, Svelte, custom elements, or its JSON.         |
| `open_in_composer`  | A person should see the design: a link that opens it in the Composer.          |

A design is the JSON document the Composer saves. The `weiui-mcp` command reads and writes the
`.json` file you name; a server reached over HTTP reads no files, so pass the design as `document`
and it answers with the new one.

A node may carry a `layout`: its size, alignment, grid span or absolute placement. The `layout`
command of `edit_design` writes it as a patch (a key set to `null` is removed, `"layout": null`
removes it all). A length is written two ways only: a whole number of spacing units, 0–480 (one
unit is `--wui-spacing-1`, 4px by default), or a percentage, `"0%"`–`"100%"`; never px or CSS.
`export_design` writes it as each runtime's inline style.

The `replace` command turns a node into another component where it is (a Stack into a Grid, the
root into another container): its id, its children or text, its place and its slot stay, and the
changes report it as `replaced`. It is refused, with the components the node could become, when
its parent does not take the new one or the new one does not take what the node holds.

A design travels between you and the Composer as a link, `…/composer#design=…`: the design
itself is in the fragment, which a browser sends to no server. `open_in_composer` answers
`{ url, bytes, compressed, revision, note }` for a person to open (a design too large for a link is
refused with `reason: "too-large"` and the advice to import the file). The person hands a design
back with **Copy for agent** in the Composer's Design menu; pass that link as `link` to
`read_design`, `edit_design` or `export_design`, or to `start_design` with a `file` to save it. A
link is untrusted: its length and what it unpacks to are capped, and nothing is fetched.

Copy for agent's text also carries, on a line of its own, the accessibility diagnostics Core's
`inspect` found on the design as the Composer drew it, with the revision they are of. `read_design`
answers them as `diagnostics` (each with the fix from `get_diagnostic`'s table and a whole `docs`
address) only when that revision is the document's; otherwise `diagnostics` is `null` and `note`
says why. A design file may carry the same `{ revision, diagnostics }` as `diagnostics`; a broken
one is read as none, never as a broken design. Read with `id` or `depth`, only the problems of the
nodes answered are given, and `diagnosticsTotal` counts the design's. `edit_design` and
`start_design` write the diagnostics given only while the document keeps their revision (an edit
drops them): for the new revision's, `open_in_composer`, Copy for agent, then `read_design`; or,
where the person has the Composer sync the file's folder (its Design menu, Chromium and Firefox),
the Composer loads the edit and writes the new revision's diagnostics back into the file within
about a second, so `read_design` the file again. Files are written whole: a temporary file beside
the target, flushed, then renamed over it. Links
point at the published Composer; set `WEIUI_COMPOSER_URL` (or pass `base`) for a local docs server,
such as `http://localhost:3000/composer`.

Resources: `weiui://docs/index`, `weiui://docs/migration`, `weiui://docs/diagnostics`,
`weiui://docs/tokens` and `weiui://docs/components/{name}` serve the same files as `weiui docs`.

## Usage rules

`check_usage` (and `weiui check-usage <file>`) reports each finding with a stable
code, its line and the fix. The list is generated from the rules; `pnpm test` fails
when it is stale (`WEIUI_UPDATE=1 pnpm test` rewrites it).

<!-- wui-rules:start -->
| Code     | Checks                                                                           |
| -------- | -------------------------------------------------------------------------------- |
| `WUI001` | A JSX tag that is no WeiUI component or part, or a slip of one's name            |
| `WUI002` | A prop the component does not have, with the nearest real name                   |
| `WUI003` | A part outside its required parent or conflicting with an occupied part position |
| `WUI004` | An icon-only control without an accessible name                                  |
| `WUI005` | A dialog or alert dialog without an accessible name                              |
| `WUI006` | A controlled prop (value, open, checked…) without its on…Change handler          |
| `WUI007` | A raw color or a physical-direction property in an inline style                  |
| `WUI008` | Tailwind utility classes in className                                            |
| `WUI009` | A heavy component imported from the main @wx-dev/ui/react barrel                 |
| `WUI010` | A form control without an accessible name                                        |
| `WUI011` | A control's accessible name omits its visible text                               |
| `WUI012` | An image has no alternative text or explicit decorative intent                   |
| `WUI013` | An actionable or long toast disappears automatically                             |
| `WUI014` | Positive tabindex or a removed focus indicator without an alternative            |
<!-- wui-rules:end -->

## How it works

The parts, roles, state attributes, options, stability and runtimes of a component
come from `@weiui/core` (its registry and specification). Each tool reads the prose
and the example from JSON emitted by `apps/docs/scripts/build-registry.ts` and
served at `https://ui.wei-dev.com/registry/<Name>.json`. The published npm
package ships a snapshot under `./registry/` so offline use works without
any network call.

## License

The [BSD with attribution license](https://github.com/xiaooye/weiui/blob/main/LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
