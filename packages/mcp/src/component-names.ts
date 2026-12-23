import { componentRegistry } from "@weiui/core/registry";
import { runtimeModule } from "./package-name.js";

// Diagnostics need the naming rules without the documentation renderer.
/** The only facts Core cannot give: heavy components and the AI components are imported from a subpath, not the barrel. */
export const IMPORT_SUBPATHS: Readonly<Record<string, string>> = {
  Editor: runtimeModule("react", "editor"),
  DataTable: runtimeModule("react", "data-table"),
  BarChart: runtimeModule("react", "chart"),
  LineChart: runtimeModule("react", "chart"),
  AreaChart: runtimeModule("react", "chart"),
  PieChart: runtimeModule("react", "chart"),
  DonutChart: runtimeModule("react", "chart"),
  RadarChart: runtimeModule("react", "chart"),
  // The AI interface components are not in the main barrel: the `react/ai` subpath holds them.
  MessageList: runtimeModule("react", "ai"),
  Message: runtimeModule("react", "ai"),
  StreamingText: runtimeModule("react", "ai"),
  CodeBlock: runtimeModule("react", "ai"),
  PromptInput: runtimeModule("react", "ai"),
  PromptAttachments: runtimeModule("react", "ai"),
  PromptTrigger: runtimeModule("react", "ai"),
  PromptSuggestions: runtimeModule("react", "ai"),
  ToolCall: runtimeModule("react", "ai"),
  Reasoning: runtimeModule("react", "ai"),
  Citations: runtimeModule("react", "ai"),
  Confirmation: runtimeModule("react", "ai"),
  TaskList: runtimeModule("react", "ai"),
  UsageMeter: runtimeModule("react", "ai"),
  MessageFeedback: runtimeModule("react", "ai"),
  SourceCard: runtimeModule("react", "ai"),
  ResponseError: runtimeModule("react", "ai"),
  WorkingStatus: runtimeModule("react", "ai"),
};

/** `previousTrigger` and `progress-bar` as a component name takes them: `PreviousTrigger`. */
export function pascal(part: string): string {
  return part
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

/** The JSX name a part of `component` has: `DialogTitle`; the root part is the component itself. */
export function partTag(component: string, part: string): string {
  return part === "root" ? component : `${component}${pascal(part)}`;
}

/** Every component name Core's registry knows. */
export function componentNames(): string[] {
  return componentRegistry.map((entry) => entry.name);
}

/** Edit distance where swapping two neighbouring letters counts once. */
export function distance(a: string, b: string): number {
  const rows: number[][] = [];
  for (let row = 0; row <= a.length; row++) {
    rows[row] = [row];
    for (let column = 1; column <= b.length; column++) {
      if (row === 0) {
        (rows[0] as number[])[column] = column;
        continue;
      }
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      let best = Math.min(
        (rows[row - 1]?.[column] ?? 0) + 1,
        (rows[row]?.[column - 1] ?? 0) + 1,
        (rows[row - 1]?.[column - 1] ?? 0) + cost,
      );
      if (row > 1 && column > 1 && a[row - 1] === b[column - 2] && a[row - 2] === b[column - 1])
        best = Math.min(best, (rows[row - 2]?.[column - 2] ?? 0) + 1);
      (rows[row] as number[])[column] = best;
    }
  }
  return rows[a.length]?.[b.length] ?? 0;
}

/**
 * The candidate closest to `wanted`, if one is close enough to be a slip of the pen: the same
 * word in another case, or a few letters off for its length.
 */
export function nearest(wanted: string, candidates: Iterable<string>): string | undefined {
  const lower = wanted.toLowerCase();
  let best: string | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  const allowed = wanted.length >= 12 ? 3 : wanted.length >= 8 ? 2 : wanted.length >= 5 ? 1 : 0;
  for (const candidate of candidates) {
    if (candidate === wanted) continue;
    const found = candidate.toLowerCase() === lower ? 0 : distance(lower, candidate.toLowerCase());
    if (found <= allowed && found < bestDistance) {
      best = candidate;
      bestDistance = found;
    }
  }
  return best;
}
