/**
 * Usage rules for TSX snippets that use WeiUI components, each with a stable code (`WUI001`…).
 * The rules and the engine live in `rules.ts`; what they know of components, parts and props
 * comes from `@weiui/core` (registry and specification), not from lists kept here.
 */
export type { LintContext, LintRule, LintWarning } from "./rules.js";
export { LINT_RULES, lintCode } from "./rules.js";
