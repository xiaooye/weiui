// The upgrading page writes out the codemod's table (packages/mcp/src/migration/renames.ts). Every
// rename in the table must be on the page, so the two cannot drift apart.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  manualChanges,
  memberRenames,
  optionRenames,
  propRenames,
  valueRenames,
} from "../../../../../packages/mcp/src/migration/renames";

const page = readFileSync(
  join(import.meta.dirname, "../../app/(en)/docs/migration/upgrading/page.mdx"),
  "utf8",
);
const rows = page
  .split("\n")
  .filter((line) => line.startsWith("|"))
  .map((line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim()),
  );
const bare = (cell: string) => cell.replace(/`/g, "");

describe("upgrading page", () => {
  it("has a row for every renamed prop", () => {
    for (const r of propRenames) {
      const found = rows.some(
        (row) =>
          bare(row[0] ?? "") === r.component &&
          bare(row[1] ?? "") === r.from &&
          bare(row[2] ?? "") === r.to,
      );
      expect(found, `${r.component} ${r.from} -> ${r.to}`).toBe(true);
    }
  });

  it("has a row for every renamed option, value, member and manual change", () => {
    for (const r of optionRenames) {
      const found = rows.some(
        (row) =>
          (row[0] ?? "").includes(`\`${r.callee}\``) &&
          bare(row[1] ?? "") === r.from &&
          bare(row[2] ?? "") === r.to,
      );
      expect(found, `${r.callee} ${r.from} -> ${r.to}`).toBe(true);
    }
    for (const r of valueRenames) expect(page).toContain(`\`"${r.from}"\` | \`"${r.to}"\``);
    for (const r of memberRenames)
      expect(page).toContain(`\`${r.object}.${r.from}(...)\` | \`${r.object}.${r.to}(...)\``);
    for (const m of manualChanges)
      expect(
        rows.some((row) => (row[0] ?? "").includes(`\`${m.target}\``)),
        m.target,
      ).toBe(true);
  });
});
