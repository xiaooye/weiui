# @weiui/mcp

Connect a coding agent to the [WeiUI registry](https://ui.wei-dev.com/docs/ai-guide).
Find a component, check its usage and trace a runtime diagnostic to a fix.

## Connect

Use `https://ui.wei-dev.com/mcp` for Streamable HTTP or configure a local stdio server.
For Claude Desktop, add this entry to `claude_desktop_config.json` and restart the app.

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

## Find and check a component

1. Call `list_components` with optional `category`, `runtime` and `stability` filters, or describe the task to `search_components`.
2. Ask `get_component` for imports, props, parts and accessibility guidance. Request a runtime example with `get_example` and CSS variables with `get_tokens`.
3. Send `code` or `files` to `check_usage`. Look up a WUI code with `get_diagnostic` or a renamed API with `get_migration`.

## Edit a Composer design

Use a JSON `file` locally. Over HTTP, pass `document` and save the returned revision yourself.

- `start_design` creates a blank design or imports a template or link. `describe_design` lists components, fields and commands.
- `read_design` returns a document or node. Supply its revision to `edit_design` for an atomic batch of changes.
- `export_design` generates React, Vue, Svelte, custom elements or JSON. `open_in_composer` creates a review link.

The `layout` command patches sizing, alignment and placement. Set a field to `null` to remove it, or clear the whole layout with `"layout": null`. Lengths accept 0–480 whole spacing units (4px by default) or 0%–100%. Exports use inline styles. The `replace` command preserves ID, content, slot and position. Incompatible replacements return the valid alternatives.

### Review a host projection

Use a public `weiui-projection` object from the host. Keep the original design, session credentials, private content and command handlers in the host.

1. Pass the object as `projection` to `read_design`. Inspect the node IDs, editable paths, choices and movable children. A parent can allow reordering even when a child's fields are read-only.
2. Pass the same original `projection` and an ordered `changes` array to `edit_design`. Use `set` or `unset` for a field. A `move` names the child, its parent and optionally the ID it goes before. Only use `insert` and `remove` where explicitly permitted. Use `selected` to keep specific zero-based indices in their original order.
3. Review the returned diff. Give the user the `proposal` object as a JSON file for Composer or the host. Only the host can recheck the current revision and permissions and save the accepted edits.

Keep the projection separate from regular design arguments such as `file`, `link`, `document` and `commands`. Projection mode never reads or writes the host file.

### Review and diagnose

The URL fragment contains the design. If it exceeds the link limit, import the file instead. Paste **Design → Copy for agent** as `link` to read, edit, export or save the design. The server limits both encoded and decoded sizes and never fetches the link. For a local Composer, set `WEIUI_COMPOSER_URL` or pass `base`.

Only trust diagnostics for the current revision. After an edit, reopen the design and copy it again, or sync its folder in Chromium or Firefox and reread the file. Files are replaced atomically. Missing or stale diagnostics return `null`. With `id` or `depth`, results cover the returned nodes and `diagnosticsTotal` counts all findings.

Offline resources include `weiui://docs/index`, `weiui://docs/migration`, `weiui://docs/diagnostics`, `weiui://docs/tokens` and `weiui://docs/components/{name}`.

## Usage rules

`check_usage` and `weiui check-usage <file>` return a code, line and suggested fix for each finding.

In JSX, a child component can supply a dialog title outside the visible source tree. If the checker cannot resolve that component, it reports an analysis limitation. Inspect the open dialog's accessible name and title association before adding another title. A nested dialog's title belongs to that dialog alone.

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
