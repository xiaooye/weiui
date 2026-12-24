import { DIAGNOSTIC_CODES } from "@weiui/core";
import { cliPackageName } from "./package-name.js";
import { LINT_RULES } from "./rules.js";

/**
 * One list of every code an agent can meet: the usage rules of `check_usage` (`WUI001`…, found
 * in source) and the diagnostics components print in development (`WUI1xx`, `WUI2xx`). The
 * meanings come from the two tables themselves; only the fixes are written here, and a test
 * fails for a code that has none.
 */
export interface DiagnosticEntry {
  code: string;
  /** `usage-rule`: found by `check_usage`; `runtime`: printed by a component in development. */
  source: "usage-rule" | "runtime";
  meaning: string;
  fix: string;
}

export const DIAGNOSTIC_FIXES: Readonly<Record<string, string>> = {
  WUI001:
    "Use the name `get_component` / `list_components` gives; a part is `<Root><Part>` (DialogTitle), never a name guessed from another library.",
  WUI002:
    "Rename the prop to the nearest real one the finding names; `get_component` lists every option. WeiUI has no `onChange` of its own: a value reports through `onValueChange`.",
  WUI003:
    "Wrap the part in its required parent within the same component instance (`TabsTrigger` in `TabsList` in `Tabs`). Keep singleton parts unique and give repeated keyed parts of the same kind distinct values.",
  WUI004:
    'Give the control an `aria-label`, or visible text, or visually hidden text: `<Button aria-label="Delete row"><Trash aria-hidden="true" /></Button>`.',
  WUI005:
    "Add a `DialogTitle` (or `aria-label` / `aria-labelledby` on the content; a drawer takes the attribute).",
  WUI006:
    "Pass the handler that goes with the value (`onValueChange`, `onOpenChange`, `onCheckedChange`), or use `defaultValue` / `defaultOpen` / `defaultChecked` and let the component hold the state.",
  WUI007:
    "Use a `--wui-*` token (`var(--wui-color-foreground)`) and logical properties (`marginInlineStart`, `insetInlineEnd`): they follow the theme, dark mode and right-to-left.",
  WUI008:
    "Use component props (`size`, `variant`, `color`, `fullWidth`) or `wui-*` classes; do not put Tailwind utilities on a WeiUI component.",
  WUI009:
    'Import heavy components from their subpath: `import { DataTable } from "@weiui/react/data-table"`.',
  WUI010: "Give the actual form control a Field label, an associated label or an explicit name.",
  WUI011:
    "Include the visible label in the accessible name. Check aria-labelledby before aria-label.",
  WUI012: 'Supply alt text, an Avatar name or an explicit decorative alt="".',
  WUI013:
    "Set duration to 0 or provide a persistent equivalent for the notification and its actions.",
  WUI014: "Use natural focus order and keep the outline or provide a visible focus indicator.",
  WUI101:
    "Render the part inside its root (`DialogContent` inside `Dialog`). It throws; check also that only one copy of the package is installed.",
  WUI102:
    "Add a title part (`DialogTitle`), or `aria-label` / `aria-labelledby`; a command palette takes `label`.",
  WUI103:
    "Add `aria-label` (or visually hidden text) to the control or item. An icon alone has no name.",
  WUI104:
    "Use `Field` with `FieldLabel`, or `aria-label` / `aria-labelledby`, or wrap the control in a `<label>`. A placeholder is not a label.",
  WUI105:
    "Add the change handler, or switch to `defaultValue` / `defaultOpen` / `defaultChecked`. A `readOnly` or `disabled` component is exempt.",
  WUI106:
    "Decide once: owner-held (`value` + `onValueChange` always, never `undefined`) or self-held (`defaultValue`). Do not switch between them while mounted.",
  WUI107:
    "Give every tab, accordion item, option, radio, toggle and tree node its own `value` (a tree node its own `id`).",
  WUI108:
    "Make the tooltip trigger a button or link, or give it `tabIndex={0}`; a disabled button cannot receive focus.",
  WUI109: 'Describe the image with alt text or explicitly set alt="" for decoration.',
  WUI110:
    "Set duration to 0 for a persistent Toast or make the same content and actions available elsewhere.",
  WUI111: "Include visible wording in the accessible name of the control.",
  WUI112:
    "Supply the required native child inside the Elements wrapper, for example an ol around breadcrumb items.",
  WUI201: "Give the message list `label` (default `Conversation`) or `labelledBy`.",
  WUI202: "Give every message an id that is unique in its list.",
  WUI203:
    "Start a new stream (`reset`, or `setText` with the full text) instead of appending after the stream ended.",
  WUI204:
    "Map the part type to a component in your message renderer, or drop the part before rendering.",
  WUI205:
    'Leave `initialFocus` at its default: with `destructive`, Deny takes first focus and `"approve"` is ignored.',
  WUI206:
    "Give `allowImage` a check of the URL against an allow-list, never `() => true`; a custom renderer owns everything it outputs.",
  WUI207: "Add a source part with that `sourceId` to the message, or drop the citation marker.",
  WUI208:
    "Render the component inside an `AiProvider` (a `MessageList` renders one when none is above it).",
  WUI209: "Keep the used value between 0 and `max`, and `max` above 0.",
  WUI210: "Give every prompt trigger a single, distinct character (`char`).",
};

/** Every code with its meaning and fix: usage rules first, then the runtime diagnostics. */
export function diagnosticEntries(): DiagnosticEntry[] {
  const entries: DiagnosticEntry[] = [];
  for (const rule of LINT_RULES)
    entries.push({
      code: rule.code,
      source: "usage-rule",
      meaning: rule.title,
      fix: DIAGNOSTIC_FIXES[rule.code] ?? "",
    });
  for (const [code, meaning] of Object.entries(DIAGNOSTIC_CODES))
    entries.push({ code, source: "runtime", meaning, fix: DIAGNOSTIC_FIXES[code] ?? "" });
  return entries;
}

/** The entry for a code (`wui102` too), or `undefined`. */
export function findDiagnostic(code: string): DiagnosticEntry | undefined {
  const wanted = code.trim().toUpperCase();
  return diagnosticEntries().find((entry) => entry.code === wanted);
}

/** The stable layout the `get_diagnostic` tool answers in. */
export function renderDiagnostic(entry: DiagnosticEntry): string {
  const where =
    entry.source === "usage-rule"
      ? "found by check_usage in source"
      : "printed by the component in development (silent in production)";
  return [
    `${entry.code} (${where})`,
    `meaning: ${entry.meaning}`,
    `fix: ${entry.fix}`,
    ...(entry.source === "runtime" ? [`docs: /docs/diagnostics#${entry.code.toLowerCase()}`] : []),
  ].join("\n");
}

/** The whole table as Markdown, for the bundled docs. */
export function renderDiagnosticsDoc(): string {
  const row = (entry: DiagnosticEntry) => `| ${entry.code} | ${entry.meaning} | ${entry.fix} |`;
  const section = (source: DiagnosticEntry["source"], heading: string, note: string) => [
    `## ${heading}`,
    "",
    note,
    "",
    "| Code | Meaning | Fix |",
    "|---|---|---|",
    ...diagnosticEntries()
      .filter((entry) => entry.source === source)
      .map(row),
    "",
  ];
  return [
    "# Diagnostics",
    "",
    "A code is stable and never reused for another mistake.",
    "",
    ...section(
      "usage-rule",
      "Usage rules (WUI0xx)",
      `Found in source: \`npx ${cliPackageName} check-usage <file>\` or the MCP tool \`check_usage\`.`,
    ),
    ...section(
      "runtime",
      "Development diagnostics (WUI1xx, WUI2xx)",
      "A component prints `[WeiUI WUI1xx] what is wrong. How to fix it: …` once in development; silent in production (WUI101 still throws).",
    ),
  ].join("\n");
}
