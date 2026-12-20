/**
 * Diagnostics: what a component says when it is used wrongly.
 *
 * A message tells the reader — often an AI agent with no browser — what is wrong and what to change:
 * `[WeiUI WUI1xx] what is wrong. How to fix it: … See <docs path>`. Codes are stable; the table below
 * is the one list of them, rendered later by the docs and the MCP server. In production every
 * warning is silent, and nothing here runs at import.
 */

declare const process: { env: { NODE_ENV?: string } } | undefined;

/** Every code with a one-line summary. A code is never reused for another mistake. */
export const DIAGNOSTIC_CODES = {
  WUI101: "A part is rendered outside its root component",
  WUI102: "A dialog, drawer, popover or command palette has no title and no aria-label",
  WUI103: "An icon-only control or item has no accessible name",
  WUI104: "A form control has no label",
  WUI105: "An owner-held value has no change handler",
  WUI106: "A component switches between owner-held and self-held state",
  WUI107: "Two items share the same value",
  WUI108: "A tooltip trigger cannot receive focus",
  WUI109: "An image has no alternative text or explicit decorative intent",
  WUI110: "An actionable or long toast disappears automatically",
  WUI111: "A control's accessible name omits its visible label",
  // The AI interface components (docs/design/ai-components.md §5.4).
  WUI201: "A message list has no accessible name",
  WUI202: "Two messages in one list share an id",
  WUI203: "Text was appended to a stream that is no longer streaming",
  WUI204: "A message part has a type no renderer handles",
  WUI205: "A destructive confirmation was asked to focus Approve first (ignored: Deny is focused)",
  WUI206: "Images or a custom renderer were allowed in model output without an allow-list",
  WUI207: "A citation marker names a source that is not in the message",
  WUI208: "An AI component announces with no announcer around it",
  WUI209: "A usage meter's value is outside 0…max, or max is not positive",
  WUI210: "A prompt trigger is not one character, or two triggers share one",
} as const;

export type DiagnosticCode = keyof typeof DIAGNOSTIC_CODES;

export interface DiagnosticsConfig {
  /** `true` silences every code; a list silences only those codes. `false` or `[]` turns them on. */
  silence?: boolean | readonly DiagnosticCode[];
}

/** The path, under the docs site, where a code is explained. */
export function diagnosticDocsPath(code: DiagnosticCode): string {
  return `/docs/diagnostics#${code.toLowerCase()}`;
}

/** Builds the sentence pair every message is made of: what is wrong, then the change to make. */
export function describeDiagnostic(what: string, fix: string): string {
  return `${what}. How to fix it: ${fix}.`;
}

/**
 * Whether the build is a production one. `process` does not exist in every runtime, and a bundler
 * replaces `process.env.NODE_ENV` only as that exact expression.
 */
export function isProduction(): boolean {
  try {
    return typeof process !== "undefined" && process.env.NODE_ENV === "production";
  } catch {
    return false;
  }
}

let silenced: boolean | ReadonlySet<DiagnosticCode> = false;
const seen = new Set<string>();

/** Silences one code, several, or all of them (`{ silence: true }`). Called once, at start-up. */
export function configureDiagnostics(config: DiagnosticsConfig): void {
  const silence = config.silence ?? false;
  silenced = Array.isArray(silence) ? new Set<DiagnosticCode>(silence) : (silence as boolean);
}

/** Whether a code would be reported now: false in production, and for a silenced code. */
export function diagnosticEnabled(code: DiagnosticCode): boolean {
  if (isProduction()) return false;
  return typeof silenced === "boolean" ? !silenced : !silenced.has(code);
}

/** Forgets which messages were reported, so each is reported again. For tests. */
export function resetDiagnostics(): void {
  seen.clear();
}

function format(code: DiagnosticCode, message: string): string {
  return `[WeiUI ${code}] ${message} See ${diagnosticDocsPath(code)}`;
}

/** Warns on the console, once per distinct message. Silent in production and for a silenced code. */
export function warnOnce(code: DiagnosticCode, message: string): void {
  if (!diagnosticEnabled(code)) return;
  const text = format(code, message);
  if (seen.has(text)) return;
  seen.add(text);
  console.warn(text);
}

/**
 * Throws when the condition is false: for a mistake the component cannot go on after. The message
 * is whole in development; in production it is the code alone, since the text is stripped.
 */
export function invariant(
  condition: unknown,
  code: DiagnosticCode,
  message: string,
): asserts condition {
  if (condition) return;
  throw new Error(isProduction() ? `[WeiUI ${code}]` : format(code, message));
}
