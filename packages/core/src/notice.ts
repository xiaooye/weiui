/** Shared reporting state for Core and standalone, controller-free visual elements.
 * Callers guard the development branch before formatting the message. */
import type { DiagnosticCode } from "./diagnostics";

export const reports = {
  silence: false as boolean | ReadonlySet<DiagnosticCode>,
  seen: new Set<string>(),
};

export function enabled(code: DiagnosticCode): boolean {
  return typeof reports.silence === "boolean" ? !reports.silence : !reports.silence.has(code);
}

export function diagnosticDocsPath(code: DiagnosticCode): string {
  return `/docs/diagnostics#${code.toLowerCase()}`;
}

export function format(code: DiagnosticCode, message: string): string {
  return `[WeiUI ${code}] ${message} See ${diagnosticDocsPath(code)}`;
}

export function report(code: DiagnosticCode, message: string): void {
  if (!enabled(code)) return;
  const text = format(code, message);
  if (reports.seen.has(text)) return;
  reports.seen.add(text);
  console.warn(text);
}
