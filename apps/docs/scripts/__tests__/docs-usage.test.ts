import { beforeAll, describe, expect, it } from "vitest";
import { lintCode } from "../../../../packages/mcp/src/lint";
import { buildRegistryRecords } from "../build-registry";

/**
 * The docs examples are the usage the rules must accept: `doc-examples.test.tsx` type-checks and
 * renders them, so a rule that flags one is a false positive (or the example shows a bad habit).
 */
describe("check_usage on the docs examples", () => {
  // The records are built once (ts-morph over every component: the slow part), not inside the test.
  let records: ReturnType<typeof buildRegistryRecords> = [];
  beforeAll(() => {
    records = buildRegistryRecords();
  });

  it("finds nothing to flag in any example the registry serves", () => {
    const props = new Map(records.map((r) => [r.name, r.props.map((p) => p.name)]));
    const exports = records.flatMap((r) => [r.name, ...r.compound, ...(r.exports ?? [])]);
    const childrenIn = new Map(records.flatMap((r) => Object.entries(r.childrenIn ?? {})));
    const context = {
      exports,
      props: (n: string) => props.get(n),
      childrenIn: (tag: string) => childrenIn.get(tag),
    };
    const findings: string[] = [];
    for (const record of records)
      for (const example of record.examples)
        for (const w of lintCode(example.code, context))
          findings.push(`${record.name}/${example.label} ${w.code} line ${w.line}: ${w.message}`);
    expect(findings).toEqual([]);
  });
});
