import { nearest } from "../component-facts.js";
import { diagnosticEntries, findDiagnostic, renderDiagnostic } from "../diagnostics-table.js";

export interface GetDiagnosticInput {
  /** A code: `WUI102`, any case. */
  code: string;
}

/** What a WUI code means and how to fix it; an unknown code lists the near ones. */
export function getDiagnostic(input: GetDiagnosticInput): string {
  const entry = findDiagnostic(input.code);
  if (entry) return renderDiagnostic(entry);
  const codes = diagnosticEntries().map((each) => each.code);
  const close = nearest(input.code.trim().toUpperCase(), codes);
  throw new Error(
    `Unknown code: ${input.code}.${close ? ` Did you mean ${close}?` : ""} Codes: ${codes.join(", ")}.`,
  );
}
