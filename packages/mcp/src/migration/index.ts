import { cliPackageName, packageName } from "../package-name.js";
import {
  importRenames,
  manualChanges,
  memberRenames,
  optionRenames,
  propRenames,
  valueRenames,
} from "./renames.js";

export type {
  ImportRename,
  ManualChange,
  MemberRename,
  OptionRename,
  PropRename,
  ValueRename,
} from "./renames.js";
export {
  importRenames,
  manualChanges,
  memberRenames,
  optionRenames,
  propRenames,
  valueRenames,
} from "./renames.js";

/** One old name and what replaces it, from any of the codemod's tables. */
export interface MigrationEntry {
  kind: "prop" | "value" | "option" | "member" | "import" | "manual";
  /** The component, hook, controller or object the old name belongs to. */
  where: string;
  /** The old name; for a value rename `prop="value"`. */
  old: string;
  /** What to write now. */
  now: string;
  /** Whether `weiui migrate --write` applies it; a manual one is only reported. */
  automatic: boolean;
}

/** Every entry of the codemod's tables, in table order. */
export function migrationEntries(): MigrationEntry[] {
  return [
    ...propRenames.map((e) => ({
      kind: "prop" as const,
      where: e.component,
      old: e.from,
      now: e.to,
      automatic: true,
    })),
    ...valueRenames.map((e) => ({
      kind: "value" as const,
      where: e.component,
      old: `${e.prop}="${e.from}"`,
      now: `${e.prop}="${e.to}"`,
      automatic: true,
    })),
    ...optionRenames.map((e) => ({
      kind: "option" as const,
      where: e.callee,
      old: e.from,
      now: e.to,
      automatic: true,
    })),
    ...memberRenames.map((e) => ({
      kind: "member" as const,
      where: e.object,
      old: `${e.object}.${e.from}`,
      now: `${e.object}.${e.to}`,
      automatic: true,
    })),
    ...importRenames.map((e) => ({
      kind: "import" as const,
      where: e.module,
      old: e.from,
      now: e.to,
      automatic: true,
    })),
    ...manualChanges.map((e) => ({
      kind: "manual" as const,
      where: e.target,
      old: e.prop,
      now: e.instead,
      automatic: false,
    })),
  ];
}

/**
 * The entries for an old name, any case, optionally limited to one component or function.
 * `Slider.onChange` is read as component and name.
 */
export function findMigration(old: string, where?: string): MigrationEntry[] {
  const dot = /^([A-Za-z]+)\.(.+)$/.exec(old.trim());
  const owner = (where ?? dot?.[1])?.toLowerCase();
  const name = (where === undefined ? (dot?.[2] ?? old) : old).trim().toLowerCase();
  return migrationEntries().filter(
    (entry) =>
      (owner === undefined || entry.where.toLowerCase() === owner) &&
      (entry.old.toLowerCase() === name || entry.old.toLowerCase().endsWith(`.${name}`)),
  );
}

/** One line per entry: `Slider: onChange -> onValueChange`. */
export function renderMigrationLine(entry: MigrationEntry): string {
  const tail = entry.automatic ? "" : " (by hand: the codemod only reports it)";
  return `${entry.where}: ${entry.old} -> ${entry.now}${tail}`;
}

/** The whole table as Markdown, for the bundled docs. */
export function renderMigrationDoc(): string {
  const rows = (kind: MigrationEntry["kind"][]) =>
    migrationEntries()
      .filter((entry) => kind.includes(entry.kind))
      .map((entry) => `| ${entry.where} | \`${entry.old}\` | ${entry.now} |`);
  const table = (heading: string, lines: string[]) =>
    lines.length === 0
      ? []
      : [`## ${heading}`, "", "| Where | Old | New |", "|---|---|---|", ...lines, ""];
  return [
    "# Migration: old names to new",
    "",
    `No aliases: the old names are gone. \`npx ${cliPackageName} migrate src\` lists the rewrites, \`--write\` applies them.`,
    "A value reports through `onValueChange`; state is `x` / `defaultX` / `onXChange`; intent is `color`.",
    "",
    ...table("Props (React)", rows(["prop", "value", "member"])),
    ...table("Options of hooks and controllers", rows(["option", "import"])),
    ...table("By hand (the codemod reports these)", rows(["manual"])),
    "## Package names",
    "",
    `\`npx ${cliPackageName} migrate src --write --package-names\` moves \`@weiui/<pkg>\` imports to \`${packageName}/<pkg>\`.`,
    "",
  ].join("\n");
}
