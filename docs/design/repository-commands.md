# Commands that need the WeiUI source code

These commands run from a clone of this repository after `pnpm install` and `pnpm build`. The published packages do not include them, so the public documentation does not describe them.

## Export a starter page

This copies the English sign-in page and the locally built component package to a new directory.

```sh
node scripts/blocks/export.mjs --block login --framework vue --locale en --out ../login-vue
cd ../login-vue
pnpm install
pnpm dev
```

`--framework` takes `react`, `vue`, `svelte` or `elements`, and `--locale` takes `en` or `zh`. `--list` prints the catalog as JSON. The examples never send credentials or call a model.

| Page         | `--block`      | Connect an app in `main.js`                                                   |
| ------------ | -------------- | ----------------------------------------------------------------------------- |
| Sign in      | `login`        | Pass `submit(data, signal)` and `recover()` to `connect`                      |
| Settings     | `settings`     | Save with `submit` and guard navigation with `onDirtyChange`                  |
| Dashboard    | `dashboard`    | Return an array of `label` and `count` records from `load(period, signal)`    |
| Conversation | `conversation` | Return an async iterable of plain text chunks from `respond(message, signal)` |

## Generate theme files

```sh
pnpm --filter @weiui/tokens theme --brand "#155dfc" --density compact --out theme.css --dtcg theme.dtcg.json
```

This writes the stylesheet, `theme.dtcg.json` for light and `theme.dtcg.dark.json` for dark. Add `--p3` for Display P3 colors. The stylesheet then uses sRGB by default and switches to Display P3 on a display that supports it, unless forced colors are on. The DTCG files keep the sRGB value in `$value` and the wide-gamut value in `$extensions["com.wei-dev.weiui"].displayP3`.

## Measure contrast

```sh
pnpm --filter @weiui/tokens validate
```

This measures every color pair on the built stylesheet and fails if one is below its target.
