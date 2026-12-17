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

`createTheme` (`src/theme.ts`) builds the full light and dark token set from a brand color, with optional neutral tint, radius scale, density and fonts. Each foreground's lightness is solved against its surfaces, so every enforced pair meets its target: 7:1 for body text, 4.5:1 for accent fills and their text, 3:1 for control borders and focus rings. What it had to adjust is reported.

```bash
pnpm --filter @weiui/tokens theme --brand "#155dfc" --density compact --out theme.css --dtcg theme.dtcg.json
weiui tokens build --brand "#155dfc" --out theme.css
```

## Categories

- `color` — OKLCH, AAA-validated against background pairs
- `typography` — font families, sizes, weights, line heights
- `spacing` — 4px scale
- `radius`, `elevation`, `motion` — shape, shadow, duration tokens

## Scripts

- `pnpm build` — compile tokens to `dist/{tokens.css, tokens.json, index.js, index.d.ts}`
- `pnpm validate` — fail build if any token pair drops below WCAG AAA (7:1 normal, 4.5:1 large)

## Status

v0.0.1. Source lives in `src/primitives/` and `src/semantic.json`. Dark mode derived in `src/dark-mode.ts`.
