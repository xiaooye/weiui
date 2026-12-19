import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RENAME_RETRY_MS, tempPathOf, type WriteSystem, writeAtomic } from "../tools/write-file.js";

const failing = (code: string, times = Infinity): WriteSystem & { calls: number } => {
  const system = {
    calls: 0,
    rename(from: string, to: string) {
      system.calls += 1;
      if (system.calls <= times)
        throw Object.assign(new Error(`${code}: rename ${from} -> ${to}`), { code });
      // A real rename once the holder lets go.
      writeFileSync(to, readFileSync(from));
      rmSync(from);
    },
  };
  return system;
};

describe("writeAtomic", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "weiui-write-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("writes a new file whole, and replaces one that exists, leaving nothing beside it", async () => {
    const path = join(dir, "page.json");
    const text = `${JSON.stringify({ nodes: "x".repeat(200_000), name: "摘要" })}\n`;
    expect(await writeAtomic(path, text)).toEqual({ ok: true });
    expect(readFileSync(path, "utf8")).toBe(text);
    expect(await writeAtomic(path, "second\n")).toEqual({ ok: true });
    expect(readFileSync(path, "utf8")).toBe("second\n");
    expect(readdirSync(dir)).toEqual(["page.json"]);
  });

  it("names its temporary file beside the target, for this process, never twice the same", () => {
    const path = join(dir, "page.json");
    const one = tempPathOf(path);
    expect(one.startsWith(join(dir, `.page.json.${process.pid}.`))).toBe(true);
    expect(one.endsWith(".tmp")).toBe(true);
    expect(tempPathOf(path)).not.toBe(one);
  });

  it("refuses a target whose folder does not exist, making nothing", async () => {
    const path = join(dir, "missing", "page.json");
    const result = await writeAtomic(path, "{}");
    expect(result).toMatchObject({ ok: false, code: "ENOENT" });
    expect(existsSync(join(dir, "missing"))).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  });

  it("tries a rename refused for a moment again, and then writes", async () => {
    const path = join(dir, "page.json");
    writeFileSync(path, "old");
    for (const code of ["EPERM", "EBUSY"]) {
      const system = failing(code, 2);
      expect(await writeAtomic(path, `new ${code}`, system)).toEqual({ ok: true });
      expect(system.calls).toBe(3);
      expect(readFileSync(path, "utf8")).toBe(`new ${code}`);
    }
    expect(readdirSync(dir)).toEqual(["page.json"]);
  });

  it("gives up within its limit, leaving the target as it was and no temporary file", async () => {
    const path = join(dir, "page.json");
    writeFileSync(path, "old");
    const system = failing("EBUSY");
    const start = Date.now();
    const result = await writeAtomic(path, "new", system);
    const took = Date.now() - start;
    expect(result).toMatchObject({ ok: false, code: "EBUSY" });
    expect(system.calls).toBeGreaterThan(1);
    expect(took).toBeGreaterThanOrEqual(RENAME_RETRY_MS - 50);
    expect(took).toBeLessThan(RENAME_RETRY_MS + 1000);
    expect(readFileSync(path, "utf8")).toBe("old");
    expect(readdirSync(dir)).toEqual(["page.json"]);
  });

  it("does not try again an error that will not pass", async () => {
    const path = join(dir, "page.json");
    writeFileSync(path, "old");
    const system = failing("EXDEV");
    expect(await writeAtomic(path, "new", system)).toMatchObject({ ok: false, code: "EXDEV" });
    expect(system.calls).toBe(1);
    expect(readFileSync(path, "utf8")).toBe("old");
    expect(readdirSync(dir)).toEqual(["page.json"]);
  });
});
