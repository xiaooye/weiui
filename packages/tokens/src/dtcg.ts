/**
 * Tokens as a Design Tokens Community Group (DTCG) format file: nested groups, `$value`, `$type`.
 *
 * Typed values follow the object forms of the DTCG format (color `{ colorSpace, components }`,
 * dimension and duration `{ value, unit }`, cubicBezier `[x1, y1, x2, y2]`, fontFamily as a list).
 * A value with no DTCG type this file is sure of — CSS shadows, `none`, relative colors, `em`
 * lengths — keeps its CSS text as `$value`, carries no `$type`, and is flagged in `$extensions`.
 * DTCG names may not contain `.`, so a `.` in a token name (`spacing.0.5`) becomes `_` (`0_5`).
 */
import { parseColor } from "./color";
import type { FlatToken } from "./types";

export const DTCG_EXTENSION = "com.wei-dev.weiui";

type DtcgGroup = { [key: string]: DtcgGroup | DtcgToken | string };

interface DtcgToken {
  $value: unknown;
  $type?: string;
  $description?: string;
  $extensions?: Record<string, unknown>;
}

/** Nests flat tokens into a DTCG document. */
export function toDtcg(tokens: FlatToken[], description?: string): DtcgGroup {
  const root: DtcgGroup = {};
  if (description) root.$description = description;
  for (const { path, token } of tokens) {
    let group = root;
    for (const segment of path.slice(0, -1)) {
      const name = dtcgName(segment);
      group[name] ??= {};
      group = group[name] as DtcgGroup;
    }
    const out: DtcgToken = { ...toDtcgValue(token.$value, token.$type) };
    if (token.$description) out.$description = token.$description;
    group[dtcgName(path[path.length - 1] as string)] = out;
  }
  return root;
}

function dtcgName(segment: string): string {
  return segment.replace(/\./g, "_");
}

const css = (value: string | number): DtcgToken => ({
  $value: value,
  $extensions: { [DTCG_EXTENSION]: { css: true } },
});

function toDtcgValue(value: string | number, declared: string | undefined): DtcgToken {
  if (typeof value === "number") {
    return { $type: declared === "fontWeight" ? "fontWeight" : "number", $value: value };
  }
  const type = declared ?? (parseColor(value) ? "color" : undefined);
  switch (type) {
    case "color": {
      const color = parseColor(value);
      if (!color) return css(value);
      const $value: Record<string, unknown> = {
        colorSpace: "oklch",
        components: [round(color.l), round(color.c), round(color.h)],
      };
      if (color.alpha < 1) $value.alpha = round(color.alpha);
      return { $type: "color", $value };
    }
    case "dimension": {
      const match = /^(-?\d*\.?\d+)(px|rem)$/.exec(value);
      return match
        ? { $type: "dimension", $value: { value: Number(match[1]), unit: match[2] } }
        : css(value);
    }
    case "duration": {
      const match = /^(\d*\.?\d+)(ms|s)$/.exec(value);
      return match
        ? { $type: "duration", $value: { value: Number(match[1]), unit: match[2] } }
        : css(value);
    }
    case "cubicBezier": {
      const match = /^cubic-bezier\(([^)]*)\)$/.exec(value);
      const points = match?.[1]?.split(",").map((n) => Number(n.trim()));
      return points?.length === 4 && points.every(Number.isFinite)
        ? { $type: "cubicBezier", $value: points }
        : css(value);
    }
    case "fontFamily":
      return {
        $type: "fontFamily",
        $value: value.split(",").map((f) => f.trim().replace(/^(['"])(.*)\1$/, "$2")),
      };
    default:
      return css(value);
  }
}

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}
