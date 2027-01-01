/** What an avatar shows of a person's name: their initials, and a color that is always theirs. */

/** The initials of `name`: of its first and last words, or the first two letters of its only one. */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  if (words.length <= 1) return first.slice(0, 2).toUpperCase();
  const last = words[words.length - 1] ?? "";
  return ((first[0] ?? "") + (last[0] ?? "")).toUpperCase();
}

export type NameColor = "primary" | "success" | "warning" | "destructive";

const NAME_COLORS: readonly NameColor[] = ["primary", "success", "warning", "destructive"];

/** A hue, 0 to 359, that `name` always has: of a cover drawn from a title. */
export function nameHueOf(name: unknown): number {
  let hash = 7;
  for (const character of typeof name === "string" ? name : "")
    hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(hash) % 360;
}

/** The color of `name`: the same name has the same color, on every page and every runtime. */
export function nameColorOf(name: string): NameColor {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length] ?? "primary";
}
