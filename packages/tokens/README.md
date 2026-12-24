# @weiui/tokens

Design tokens in W3C Design Tokens Community Group format, compiled to CSS custom properties, TypeScript declarations, and flat JSON.

## Install

```bash
pnpm add @weiui/tokens
```

## Usage

### CSS

```css
@import "@weiui/tokens/tokens.css";
```

Applies all tokens as CSS custom properties on `:root` (light) and `.dark` (dark mode). The generated CSS also registers WeiUI's canonical cascade order, including the `wui-theme` slot used by branded consumers:

```css
@layer wui-reset, wui-tokens, wui-theme, wui-base, wui-elements, wui-utilities;
```

A product theme should override semantic `--wui-*` properties in `@layer wui-theme` rather than modify the generated token bundle.

### TypeScript

```ts
import { tokens } from "@weiui/tokens";

tokens.color.primary; // "oklch(...)"
tokens.spacing["4"];
tokens.typography.fontSize.lg;
```

### Raw JSON

```ts
import tokensJson from "@weiui/tokens/tokens.json";
```

### DTCG JSON

`@weiui/tokens/tokens.dtcg.json` (light) and `@weiui/tokens/tokens.dtcg.dark.json` (dark) hold the same tokens in Design Tokens Community Group format. Values with no DTCG type (CSS shadows, relative colors, `em` lengths) keep their CSS text and are flagged in `$extensions`; a `.` in a name becomes `_` (`spacing.0_5`).

### Generated themes

`createTheme` builds the full light and dark token set from a brand color, with optional neutral tint, radius scale, density and fonts. Each foreground's lightness is solved against its surfaces, so every enforced pair meets its target: 7:1 for body text — the foregrounds and each accent's text step (`color.primary-text`, `-destructive-text`, `-success-text`, `-warning-text`) on every surface and on the accent's 20% tint — 4.5:1 for accent fills and their on-colors, 3:1 for the control boundary (`color.border-control`) and the focus ring. `color.border` is decorative (cards, dividers). What it had to adjust is reported.

The shipped tokens are `createTheme(DEFAULT_THEME_INPUT)`: `src/primitives/` and `src/semantic.json` are the template it starts from (names, order, ramps, semantic mapping), and the build writes its output, so the two cannot drift apart.

```ts
import { createTheme, themeToCss } from "@weiui/tokens";

const theme = createTheme({ brand: "#155dfc", density: "compact" });
const css = themeToCss(theme); // :root and .dark in @layer wui-theme
```

Generate the theme in a build step, not as the app starts. A third argument, `themeToCss(theme, undefined, "parent")`, applies it to `data-wui-theme="parent"` instead of the page.

```bash
pnpm --filter @weiui/tokens theme --brand "#155dfc" --density compact --out theme.css --dtcg theme.dtcg.json
weiui tokens build --brand "#155dfc" --out theme.css
```

## Categories

- `color` — OKLCH, AAA-validated against background pairs; `tokens.css` also declares `color-scheme` on `:root` (light) and `.dark` (dark)
- `typography` — font families, sizes (in `rem`, so the browser's text size setting scales them; 16px = `1rem`), weights, unitless line heights
- `spacing` — 4px scale
- `size` — `size.target` (44px, the smallest hit area of a control) and `size.target-compact` (24px, the opt-in compact density)
- `radius`, `elevation`, `motion` — shape, shadow, duration tokens

## Scripts

- `pnpm build` — write `createTheme(DEFAULT_THEME_INPUT)` to `dist/{tokens.css, tokens.json, tokens.dtcg*.json, index.js, index.d.ts}` and compile the generator to `dist/theme/`
- `pnpm validate` — measure every pair the generator enforces, in both schemes, on `dist/tokens.css`, and fail on any below its target (7:1 text, 4.5:1 accent fills, 3:1 control boundaries and focus rings)

## Status

v0.0.1. The template lives in `src/primitives/` and `src/semantic.json`; the light and dark values that ship are solved by `src/theme.ts`.
