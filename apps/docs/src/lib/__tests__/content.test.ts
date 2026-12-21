// Claims the documentation must not make again: things that were true once, or never were.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "../../app/(en)/docs");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return pages(full);
    return name === "page.mdx" ? [full] : [];
  });
}

const all = pages(root).map((file) => ({ file, text: readFileSync(file, "utf8") }));

function offenders(pattern: RegExp): string[] {
  return all.filter((p) => pattern.test(p.text)).map((p) => p.file.slice(root.length));
}

describe("documentation content", () => {
  it("does not mention the removed Solid runtime", () => {
    expect(offenders(/solid-js|SolidJS|@weiui\/solid|Solid (runtime|adapter|component)/i)).toEqual(
      [],
    );
  });

  it("does not say the tokens follow prefers-color-scheme by themselves", () => {
    expect(offenders(/prefers-color-scheme media query fallback|data-theme="dark"/)).toEqual([]);
  });

  it("does not describe `add` as copying source, or documents that do not exist", () => {
    expect(offenders(/copy-paste-to-own|@weiui\/cli\/api|cli audit/)).toEqual([]);
  });

  it("does not use the old component count", () => {
    expect(offenders(/\b66 components\b/)).toEqual([]);
  });

  it('has no stub: no TODO, FIXME, lorem text, "coming soon" or WIP marker', () => {
    expect(offenders(/\b(TODO|FIXME|TBD)\b|lorem ipsum|coming soon|\bWIP\b/i)).toEqual([]);
  });

  it("has no empty section: every heading is followed by something before the next heading", () => {
    const empty: string[] = [];
    for (const { file, text } of all) {
      const lines = text.replace(/\r\n/g, "\n").split("\n");
      let fence = false;
      for (const [index, line] of lines.entries()) {
        if (/^```/.test(line)) fence = !fence;
        const heading = fence ? null : /^(#{2,4}) /.exec(line);
        if (!heading) continue;
        const next = lines.slice(index + 1).find((each) => each.trim() !== "");
        const nextHeading = next === undefined ? null : /^(#{1,4}) /.exec(next);
        if (
          next === undefined ||
          (nextHeading && (nextHeading[1]?.length ?? 9) <= (heading[1]?.length ?? 0))
        )
          empty.push(`${file.slice(root.length)}:${index + 1} ${line}`);
      }
    }
    expect(empty).toEqual([]);
  });
});
