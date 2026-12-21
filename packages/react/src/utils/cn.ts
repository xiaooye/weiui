/**
 * Joins the class names that are set. What the components use: their classes are WeiUI's own
 * (`wui-*`), so nothing needs merging. The public `cn`, which also resolves conflicting Tailwind
 * utilities, is `./merge`.
 */
export function cn(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(" ");
}
