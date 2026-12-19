// The size budget file (`scripts/baselines/size.txt`, a `label<TAB>bytes` line per entry point) and
// the two ways `scripts/check-size.mjs --write` changes it. Pure, for `scripts/__tests__/size-budgets.test.mjs`.

/** Today's size as a budget: plus 5%, to the next hundred bytes. */
export const budgetFor = (bytes) => Math.ceil((bytes * 1.05) / 100) * 100;

/** The file's lines as `{ line, label, budget }`; a line that is not `label<TAB>bytes` has no label. */
export function parseLines(text) {
  return text
    .split("\n")
    .filter((line, index, all) => line !== "" || index < all.length - 1)
    .map((line) => {
      const [label, bytes] = line.split("\t");
      return Number.isFinite(Number(bytes)) && bytes !== undefined && label !== ""
        ? { line, label, budget: Number(bytes) }
        : { line };
    });
}

/**
 * `--write`: every budget set to today's size plus 5%, in the measured order.
 * `sizes` is a Map label → gzipped bytes.
 */
export function writeAll(sizes, old = "") {
  const before = new Map(parseLines(old).map(({ label, budget }) => [label, budget]));
  const lines = [];
  const changes = [];
  for (const [label, bytes] of sizes) {
    const to = budgetFor(bytes);
    lines.push(`${label}\t${to}`);
    if (before.get(label) !== to) changes.push({ label, from: before.get(label), to, bytes });
  }
  const removed = [...before.keys()].filter((label) => !sizes.has(label));
  return { text: `${lines.join("\n")}\n`, changes, removed };
}

/**
 * `--write --raise`: only the lines over their budget get a new one (the same rule: today's size
 * plus 5%); every other line stays as it is, in its place. An entry point without a line is added
 * (after the line of the entry measured just before it), one that is gone loses its line.
 * `changes`: `{ label, from, to, bytes }` (`from` undefined for an added one); `removed`: labels.
 */
export function raiseOver(sizes, old) {
  const lines = parseLines(old);
  const changes = [];
  const removed = [];
  const kept = [];
  for (const entry of lines) {
    if (entry.label === undefined) kept.push(entry.line);
    else if (!sizes.has(entry.label)) removed.push(entry.label);
    else {
      const bytes = sizes.get(entry.label);
      if (bytes > entry.budget) {
        const to = budgetFor(bytes);
        kept.push(`${entry.label}\t${to}`);
        changes.push({ label: entry.label, from: entry.budget, to, bytes });
      } else kept.push(entry.line);
    }
  }
  const present = new Set(lines.map(({ label }) => label));
  let previous;
  for (const [label, bytes] of sizes) {
    if (!present.has(label)) {
      const to = budgetFor(bytes);
      const added = `${label}\t${to}`;
      const after =
        previous === undefined ? -1 : kept.findIndex((line) => line.split("\t")[0] === previous);
      kept.splice(after + 1, 0, added);
      changes.push({ label, from: undefined, to, bytes });
    }
    previous = label;
  }
  return { text: kept.length === 0 ? "" : `${kept.join("\n")}\n`, changes, removed };
}

/** What a rewrite changed, one line each: `label: old → new B (measured N B)`. */
export function describeChanges({ changes, removed }) {
  return [
    ...changes.map(({ label, from, to, bytes }) =>
      from === undefined
        ? `${label}: added, ${to} B (measured ${bytes} B)`
        : `${label}: ${from} → ${to} B (measured ${bytes} B)`,
    ),
    ...removed.map((label) => `${label}: removed, the entry point is gone`),
  ];
}
