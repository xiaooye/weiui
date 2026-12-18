import { twMerge } from "tailwind-merge";

/**
 * Joins class names and resolves conflicting Tailwind utilities (`cn("p-4", "p-8")` → `"p-8"`), as
 * shadcn's `cn` does: for an app's own Tailwind classes. The components use the plain `cn` of
 * `./cn` — their classes are WeiUI's own, so there is nothing to merge, and a button need not
 * bring tailwind-merge with it.
 */
export function cn(...inputs: (string | undefined | null | false)[]): string {
  return twMerge(inputs.filter(Boolean).join(" "));
}
