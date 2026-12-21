import { readFileSync, realpathSync } from "node:fs";
import { dirname, posix, relative, resolve, sep } from "node:path";
import { decode, encode } from "@jridgewell/sourcemap-codec";

// Specifiers and package names change during assembly. Both passes preserve
// lines. A segment inside a replacement points at the start of the new token.
function columns(before, after) {
  const from = before.split(/\r?\n/);
  const to = after.split(/\r?\n/);
  const changes = new Map();
  for (let i = 0; i < from.length; i++) {
    const a = from[i];
    const b = to[i];
    if (a === b || b === undefined || b.length === a.length) continue;
    let start = 0;
    while (a[start] === b[start]) start++;
    let end = a.length;
    const delta = b.length - a.length;
    while (end > start && end + delta > start && a[end - 1] === b[end + delta - 1]) end--;
    changes.set(i, (col) => (col <= start ? col : col < end ? start : col + delta));
  }
  return changes;
}

/** Include only the original of a shipped module with a compiler-produced map.
 * Keep one source on disk for both the debugger and the TS language service.
 */
export function attachMaps(files, units, publicText) {
  const originals = new Map();
  for (const [published, file] of files) {
    const unit = published.split("/")[0];
    if (!["core", "react", "vue", "genui"].includes(unit) || !/\.(?:d\.ts|js)$/.test(published))
      continue;
    const map = JSON.parse(readFileSync(`${file.source}.map`, "utf8"));
    if (map.version !== 3 || map.sourceRoot || map.sources.length > 1)
      throw Error(`Unexpected compiler map for ${published}`);
    if (!map.sources.length) continue; // Empty runtime stub for an all-types module.
    const root = realpathSync(resolve(units.get(unit).dir, "src"));
    const source = realpathSync(resolve(dirname(file.source), map.sources[0]));
    const name = relative(root, source).split(sep).join("/");
    if (
      !/^[\w./-]+\.tsx?$/.test(name) ||
      /(^|\/)(?:\.{1,2}|__[^/]+__|tests?|fixtures)(?:\/|$)|\.(test|spec)\./i.test(name)
    )
      throw Error(`Non-distributable source for ${published}`);
    const dest = `sources/${unit}/${name}`;
    if (!originals.has(dest)) {
      const original = readFileSync(source, "utf8");
      const text = publicText(original);
      if (
        /(?:\b[A-Za-z]:[\\/]|file:\/\/\/|\/(?:Users|home)\/[^/\s]+\/|-----BEGIN [^\n]*PRIVATE KEY-----|\bnpm_[A-Za-z0-9]{30,}|\bgh[pousr]_[A-Za-z0-9]{30,})/.test(
          text,
        )
      )
        throw Error(`Unsafe source content in ${dest}`);
      files.set(dest, { text });
      originals.set(dest, columns(original, text));
    }
    const input = originals.get(dest);
    const output = columns(readFileSync(file.source, "utf8"), file.text);
    const lines = decode(map.mappings);
    for (const [line, segments] of lines.entries()) {
      for (const segment of segments) {
        if (output.has(line)) segment[0] = output.get(line)(segment[0]);
        if (segment.length > 1 && input.has(segment[2]))
          segment[3] = input.get(segment[2])(segment[3]);
      }
    }
    const basename = posix.basename(published);
    const content = {
      version: 3,
      file: basename,
      sources: [posix.relative(posix.dirname(published), dest)],
      names: map.names,
      mappings: encode(lines),
    };
    files.set(`${published}.map`, { text: JSON.stringify(content) });
    file.text = `${file.text.trimEnd()}\n//# sourceMappingURL=${basename}.map\n`;
  }
}
