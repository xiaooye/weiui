import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const {
  values: { dir, id, from },
} = parseArgs({
  options: { dir: { type: "string" }, id: { type: "string" }, from: { type: "string" } },
});
if (!dir || !!id === !!from)
  throw Error("Pass --dir and either --id or --from runtime#path#symbol");
const { version, fingerprint, forward, reverse } = JSON.parse(
  readFileSync(join(dir, "mapping.json"), "utf8"),
);
const target = from ? reverse[from] : id;
const component = typeof target === "string" ? target.split("/").slice(0, 2).join("/") : "";
const match = forward[component];
const variant = match?.variants.find((v) => v.id === target);
if (!match || (!variant && component !== target))
  throw Error("No public mapping for " + (id ?? from));
console.log(
  JSON.stringify(
    {
      version,
      fingerprint,
      component,
      variant,
      ...match,
      variants: variant ? undefined : match.variants,
    },
    null,
    2,
  ),
);
