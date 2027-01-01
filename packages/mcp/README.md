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

1. Filter `list_components` by category, runtime or stability, or describe a task to `search_components`.
2. Use `get_component` for the API, parts and accessibility, `get_example` for code and `get_tokens` for CSS variables.
3. Pass `code` or `files` to `check_usage`. Look up codes with `get_diagnostic` and renames with `get_migration`.

## Edit a Composer design

Use a local JSON `file`. Over HTTP, send `document` and save the returned revision.

- `start_design` opens a blank design, template or link. `describe_design` lists components, fields and commands.
- Pass the revision from `read_design` to `edit_design` for an atomic batch.
- Use `export_design` for native code or JSON and `open_in_composer` for a review link.

`layout` takes 0–480 spacing units (4px by default) or 0%–100%. Clear a field or the layout with `null`. Exports use inline styles. `replace` retains ID, content, slot and position or lists compatible alternatives.

### Review a host projection

1. Send only the public `weiui-projection` as `projection` to `read_design`. Inspect IDs, editable paths, choices and movable children. Keep private data and handlers on the host.
2. Give `edit_design` the original projection and ordered `changes`. Use `set`, `unset`, `move` (child, parent, optional anchor), `insert` or `remove` as permitted. Omit `selected` for all changes or supply distinct zero-based indices. Replay follows source order.
3. Review the diff. Paste the structured result into Composer or return the `proposal` JSON. Only the host can recheck permissions and revision and save.

Review one target at a time. Omit `file`, `link`, `document` and `commands` in projection mode.

### Review and diagnose

Paste **Design → Copy for agent** as `link`. The server decodes the fragment locally. Use a file for large designs. Set `WEIUI_COMPOSER_URL` or `base` for a local Composer.

Missing or stale diagnostics return `null`. Copy the latest revision or reread the synced file. With `id` or `depth`, `diagnosticsTotal` still counts all findings.

Offline resources include `weiui://docs/index`, `weiui://docs/migration`, `weiui://docs/diagnostics`, `weiui://docs/tokens` and `weiui://docs/components/{name}`.

## Usage rules

`check_usage` and `npx @weiui/cli check-usage <file>` return a code, line and suggested fix for each finding.

If a JSX title comes from another component, check the open dialog's accessible name before adding a title. Nested dialogs each need their own.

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

The npm package includes an offline snapshot of the [registry](https://ui.wei-dev.com/registry/index.json) with component metadata, examples and workflow guidance.

## License

The [BSD with attribution license](https://github.com/xiaooye/weiui/blob/main/LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
