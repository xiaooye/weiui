// IDs use the public component family and blueprint keys, independent of display labels.
import { designAxes } from "./atlas.mjs";
export function mappings(index, emit) {
  const forward = {},
    reverse = {};
  const docs = [
    "# WeiUI " + index.version,
    "",
    "Look up an import with its runtime, public path and exported symbol. A variant ID selects one axis. Apply the named property to its owner part. CSS-only state and slot names are not extra exports. See index.json for element attributes and native event names.",
    "",
  ];
  for (const c of index.components) {
    const variants = c.parts.flatMap((part) =>
      Object.entries(designAxes(part)).flatMap(([key, values]) =>
        values.map((value) => ({
          id: [c.id, part.name, key, encodeURIComponent(value)].join("/"),
          part: part.name,
          key,
          value,
        })),
      ),
    );
    const code = {};
    docs.push("## " + c.name, "", c.id + " · " + c.status, "");
    for (const [runtime, { path, symbols }] of Object.entries(c.imports)) {
      const symbol =
        runtime === "elements" ? symbols[0] : symbols.includes(c.name) ? c.name : symbols[0];
      const statement = "import { " + symbol + ' } from "' + path + '";';
      const usage =
        runtime === "elements"
          ? statement +
            "\n" +
            symbol +
            "();\n// <" +
            c.element.tagName +
            "></" +
            c.element.tagName +
            ">"
          : statement;
      code[runtime] = { path, symbols, usage };
      docs.push("**" + runtime + "**", "", "```js", usage, "```", "");
      for (const key of [...symbols, runtime === "elements" ? c.element.tagName : null].filter(
        Boolean,
      )) {
        const address = [runtime, path, key].join("#");
        if (reverse[address] && reverse[address] !== c.id)
          throw Error("Ambiguous import " + address);
        reverse[address] = c.id;
      }
    }
    if (variants.length)
      docs.push(
        ...variants.map(
          (v) => "- `" + v.id + "` → `" + v.part + "." + v.key + " = " + v.value + "`",
        ),
        "",
      );
    if (c.examples.length)
      docs.push("Local projects: " + c.examples.map((e) => "`examples/" + e + "`").join(", "), "");
    if (c.snippets[0]) docs.push("```tsx", c.snippets[0].code, "```", "");
    if (c.gaps.length) docs.push(...c.gaps.map((g) => "- " + g), "");
    forward[c.id] = {
      code,
      variants,
      parts: c.parts,
      tag: c.element?.tagName,
      examples: c.examples,
      limitations: c.gaps,
    };
  }
  emit("mapping.json", {
    version: index.version,
    fingerprint: index.fingerprint,
    forward,
    reverse,
  });
  emit("mapping.md", docs.join("\n"));
}
