/** The spacing scale's steps, as `@weiui/tokens` names them (`--wui-spacing-<step>`). */
export const SPACING_STEPS = [
  0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 16, 20, 24,
] as const;

/** A step of the spacing scale. */
export type SpacingStep = (typeof SPACING_STEPS)[number];

/** The padding along one axis: one step for both of its sides, or one for its start and one for its end. */
export type SpacingInset = SpacingStep | readonly [start: SpacingStep, end: SpacingStep];

/**
 * A `padding-inline` or `padding-block` from steps of the spacing scale (`5`, or `[5, 2.5]` for its
 * start and its end); anything that is not one or two of its steps stays unset.
 */
export function spacingInset(
  value: number | readonly number[] | null | undefined,
): string | undefined {
  const steps = [value ?? []].flat();
  if (steps.length === 0 || steps.length > 2) return undefined;
  if (!steps.every((step) => (SPACING_STEPS as readonly number[]).includes(step))) return undefined;
  return steps.map((step) => `var(--wui-spacing-${String(step).replace(".", "\\.")})`).join(" ");
}
